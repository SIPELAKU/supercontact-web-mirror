import { describe, expect, it } from "vitest";
import type { AssistantAction, AssistantAnswers, AssistantChatReply, AssistantQuestions } from "@/lib/api/assistant";
import {
  ACTION_LIFETIME_MS,
  addReply,
  addUserMessage,
  applyDecision,
  buildHistory,
  cardStatus,
  isAppLink,
  localExpiry,
  patchCard,
  questionBoxStatus,
  refuseAnswers,
  removeForRetry,
  retryMessage,
  setUserState,
  skipQuestions,
  type AssistantMessage,
  type AssistantReplyMessage,
  type UserMessage,
} from "./assistantChat";

const NOW = Date.parse("2026-12-17T03:00:00Z");

const action = (over: Partial<AssistantAction> = {}): AssistantAction => ({
  id: "a1",
  tool: "create_contact",
  status: "pending",
  title: "Kontak baru",
  fields: [],
  options: [],
  expires_at: "2026-12-17T03:10:00Z",
  ...over,
});

const user = (id: string, text: string, state: UserMessage["state"] = "answered"): UserMessage => ({
  id,
  role: "user",
  text,
  state,
  suggestion: null,
});

const reply = (over: Partial<AssistantChatReply> = {}): AssistantChatReply => ({ answer: "Oke kak.", ...over });

/** The user asks, the assistant answers. */
const exchange = (list: AssistantMessage[], n: number, text: string, answer: Partial<AssistantChatReply> = {}) =>
  addReply([...list, user(`u${n}`, text, "sending")], `u${n}`, reply(answer), `r${n}`, NOW);

const card = (list: AssistantMessage[], id: string) =>
  (list.find((message) => message.id === id) as AssistantReplyMessage).card!;

describe("buildHistory", () => {
  it("sends both sides of the conversation, in order", () => {
    const list = exchange([], 1, "nomor Budi?", { answer: "0812 kak." });
    expect(buildHistory(list)).toEqual([
      { role: "user", content: "nomor Budi?" },
      { role: "assistant", content: "0812 kak." },
    ]);
  });

  it("leaves out messages that were stopped, failed or still on their way", () => {
    const list = [user("u1", "a", "stopped"), user("u2", "b", "failed"), user("u3", "c", "sending")];
    expect(buildHistory(list)).toEqual([]);
  });

  it("leaves out a question the AI was down for, and its reply", () => {
    const list = exchange([], 1, "cari Budi", { answer: "AI sedang gangguan", error_code: "AI_UNAVAILABLE" });
    expect(buildHistory(list)).toEqual([]);
  });

  it("keeps the sentence after a confirmed card, so the AI knows it is done", () => {
    let list = exchange([], 1, "buatin Budi", { action: action() });
    list = applyDecision(list, "r1", { answer: "Sudah dibuat kak!", action: action({ status: "done" }) }, "r2");
    expect(buildHistory(list).at(-1)).toEqual({ role: "assistant", content: "Sudah dibuat kak!" });
  });

  it("keeps the API's limits: 10 messages of 2000 characters", () => {
    let list: AssistantMessage[] = [];
    for (let n = 1; n <= 8; n++) list = exchange(list, n, `q${n}`, { answer: "x".repeat(3000) });
    const history = buildHistory(list);
    expect(history).toHaveLength(10);
    expect(history[0].content).toBe("q4");
    expect(Math.max(...history.map((item) => item.content.length))).toBe(2000);
  });
});

describe("addReply", () => {
  it("fills what the API left out", () => {
    const [, answer] = exchange([], 1, "halo") as [UserMessage, AssistantReplyMessage];
    expect(answer).toMatchObject({ contacts: [], followUps: [], card: null, logId: null, vote: null });
  });

  it("marks only the cards the server replaced", () => {
    let list = exchange([], 1, "buatin Budi", { action: action({ id: "old" }) });
    list = exchange(list, 2, "cari Sari");
    list = exchange(list, 3, "emailnya ganti", { action: action({ id: "new" }), replaced_action_ids: ["old"] });
    expect(cardStatus(card(list, "r1"), NOW)).toBe("replaced");
    expect(cardStatus(card(list, "r3"), NOW)).toBe("pending");
  });
});

describe("removeForRetry", () => {
  it("removes the message and the 'AI is down' reply under it", () => {
    const list = exchange(exchange([], 1, "a"), 2, "b", { error_code: "AI_UNAVAILABLE" });
    expect(removeForRetry(list, "u2").map((message) => message.id)).toEqual(["u1", "r1"]);
  });

  it("removes only the message when nothing came back", () => {
    const list = setUserState([...exchange([], 1, "a"), user("u2", "b", "sending")], "u2", "failed", "timeout");
    expect(removeForRetry(list, "u2").map((message) => message.id)).toEqual(["u1", "r1"]);
  });
});

describe("cards", () => {
  const withCard = (over: Partial<AssistantAction> = {}) => exchange([], 1, "buatin Budi", { action: action(over) });

  it("waits until it expires, then shows as expired without asking the server", () => {
    for (const status of ["pending", "duplicate"] as const) {
      const waiting = card(withCard({ status }), "r1");
      expect(cardStatus(waiting, waiting.expiresAt - 1)).toBe(status);
      expect(cardStatus(waiting, waiting.expiresAt)).toBe("expired");
    }
  });

  it("a finished card stays finished after its expiry time", () => {
    for (const status of ["done", "cancelled", "failed"] as const) {
      const finished = card(withCard({ status }), "r1");
      expect(cardStatus(finished, finished.expiresAt + 1)).toBe(status);
    }
  });

  it("a device clock that runs an hour fast does not expire a new card", () => {
    const fastNow = NOW + 60 * 60 * 1000;
    expect(localExpiry("2026-12-17T03:10:00Z", fastNow)).toBe(fastNow + ACTION_LIFETIME_MS);
    expect(localExpiry("", NOW)).toBe(NOW + ACTION_LIFETIME_MS);
  });

  it("the answer updates the card in place and adds its sentence below", () => {
    const busy = patchCard(withCard(), "r1", { busy: "confirm" });
    const list = applyDecision(busy, "r1", { answer: "Sudah dibuat kak!", action: action({ status: "done" }) }, "r2");
    expect(card(list, "r1")).toMatchObject({ busy: null, action: { status: "done" } });
    expect(list.at(-1)).toMatchObject({ id: "r2", role: "assistant", text: "Sudah dibuat kak!" });
  });

  it("an answer that comes after 'Mulai chat baru' adds nothing", () => {
    expect(applyDecision([], "r1", { answer: "Sudah dibuat kak!", action: action({ status: "done" }) }, "r2")).toEqual([]);
  });

  describe("what was picked", () => {
    const yes = { id: "confirm", label: "Ya, buat kontak", kind: "confirm" } as const;
    const no = { id: "cancel", label: "Batal", kind: "cancel" } as const;
    const decide = (picked: string, over: Partial<AssistantAction>) =>
      card(
        applyDecision(
          patchCard(withCard({ options: [yes, no] }), "r1", { busy: picked }),
          "r1",
          { answer: "Oke kak.", action: action(over) },
          "r2",
        ),
        "r1",
      ).decided;

    it("stays on the finished card, with the options it was made from", () => {
      for (const status of ["done", "failed", "expired"] as const) {
        expect(decide("confirm", { status })).toEqual({ options: [yes, no], picked: "confirm" });
      }
      expect(decide("cancel", { status: "cancelled" })).toEqual({ options: [yes, no], picked: "cancel" });
    });

    it("is not shown while the card still asks: the contact already exists", () => {
      expect(decide("confirm", { status: "duplicate", options: [no] })).toBeNull();
    });

    it("is not shown when the server had already done the opposite", () => {
      expect(decide("cancel", { status: "done" })).toBeNull();
      expect(decide("confirm", { status: "cancelled" })).toBeNull();
    });
  });

  it("an action the server does not know is no longer valid", () => {
    expect(cardStatus(card(patchCard(withCard(), "r1", { gone: true }), "r1"), NOW)).toBe("gone");
  });
});

describe("question boxes", () => {
  const questions = (id = "q"): AssistantQuestions => ({
    id,
    items: [{ id: "q1", header: "Kontak", question: "Budi yang mana?", multi_select: false, options: [], other_label: "Lainnya" }],
    expires_at: "2026-12-17T03:10:00Z",
  });
  const answers: AssistantAnswers = {
    questions_id: "q",
    items: [{ question_id: "q1", option_ids: ["o1"], other_text: null }],
  };
  const asked = () => exchange([], 1, "ganti email Budi", { answer: "Ada 2 Budi kak.", questions: questions() });
  const box = (list: AssistantMessage[], id = "r1") =>
    (list.find((message) => message.id === id) as AssistantReplyMessage).questionBox!;
  const status = (list: AssistantMessage[], now = NOW) => questionBoxStatus(box(list), now);
  const answered = () => addUserMessage(asked(), "u2", { text: "", suggestion: null, answers });

  it("open until it is answered, skipped or expired", () => {
    const list = asked();
    expect(status(list)).toBe("open");
    expect(status(list, box(list).expiresAt)).toBe("expired");
    expect(status(skipQuestions(list, "r1"))).toBe("skipped");
    expect(status(answered())).toBe("answered");
    expect(status(answered(), box(list).expiresAt + 1)).toBe("answered");
  });

  it("no questions, no box", () => {
    expect(box(exchange([], 1, "halo", { questions: { ...questions(), items: [] } }))).toBeNull();
  });

  it("any other message leaves an open box behind, not an answered one", () => {
    const other = { text: "cari Sari", suggestion: null };
    expect(status(addUserMessage(asked(), "u2", other))).toBe("skipped");
    expect(status(addUserMessage(answered(), "u3", other))).toBe("answered");
  });

  it("a newer card or question replaces an open box", () => {
    expect(status(exchange(asked(), 2, "x", { replaced_action_ids: ["q"] }))).toBe("skipped");
  });

  it("the history has the answers as the server worded them", () => {
    const list = addReply(answered(), "u2", reply({ answer: "Siap kak.", user_text: "Budi yang mana? → Budi Santoso" }), "r2", NOW);
    expect(buildHistory(list).slice(1)).toEqual([
      { role: "assistant", content: "Ada 2 Budi kak." },
      { role: "user", content: "Budi yang mana? → Budi Santoso" },
      { role: "assistant", content: "Siap kak." },
    ]);
  });

  it("'Coba lagi' sends the answers again only when the server never took them", () => {
    const sent = (list: AssistantMessage[]) => retryMessage(list.find(({ id }) => id === "u2") as UserMessage);
    expect(sent(setUserState(answered(), "u2", "failed")).answers).toEqual(answers);

    const down = reply({ error_code: "AI_UNAVAILABLE", user_text: "Budi yang mana? → Budi Santoso" });
    expect(sent(addReply(answered(), "u2", down, "r2", NOW))).toEqual({
      text: "Budi yang mana? → Budi Santoso",
      suggestion: null,
    });
  });

  it("never sends an empty message in the history", () => {
    const list = addReply(answered(), "u2", reply(), "r2", NOW);
    expect(buildHistory(list).every((item) => item.content !== "")).toBe(true);
  });

  it("refused answers: the box is no longer valid, the message is gone", () => {
    const list = refuseAnswers(answered(), "u2");
    expect(status(list)).toBe("gone");
    expect(list.map((message) => message.id)).toEqual(["u1", "r1"]);
  });
});

describe("isAppLink", () => {
  it("only pages of this app", () => {
    expect(isAppLink("/contact/detail/1")).toBe(true);
    for (const url of ["//evil.test", "/\\evil.test", "https://evil.test", "javascript:alert(1)", "contact", "", null, undefined]) {
      expect(isAppLink(url)).toBe(false);
    }
  });
});
