import { describe, expect, it } from "vitest";
import type {
  AssistantAction,
  AssistantAnswers,
  AssistantChatReply,
  AssistantEditForm,
  AssistantQuestions,
  AssistantSessionTurn,
} from "@/lib/api/assistant";
import {
  ACTION_LIFETIME_MS,
  addReply,
  addUserMessage,
  applyDecision,
  applyFormCancel,
  applyFormSubmit,
  buildHistory,
  canVote,
  closeNote,
  cardStatus,
  countNewReplies,
  isAppLink,
  localExpiry,
  pageSuggestions,
  replyFollowUps,
  patchCard,
  patchEditForm,
  questionBoxStatus,
  refuseAnswers,
  removeForRetry,
  restoreMessages,
  retryMessage,
  setUserState,
  setVote,
  showStoredChat,
  skipQuestions,
  type AssistantMessage,
  type AssistantReplyMessage,
  type UserMessage,
} from "./assistantChat";
import { editFormStatus, typeValue } from "./assistantForm";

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

  it("the sentence says whether the command ran", () => {
    const outcomeOf = (outcome?: "done" | "failed" | null) => {
      const decided = applyDecision(withCard(), "r1", { answer: "x", outcome, action: action() }, "r2");
      return (decided.at(-1) as AssistantReplyMessage).outcome;
    };
    expect(outcomeOf("done")).toBe("done");
    expect(outcomeOf("failed")).toBe("failed");
    // Cancelled, and an API that does not send it yet.
    expect(outcomeOf(null)).toBeNull();
    expect(outcomeOf()).toBeNull();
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

describe("edit forms", () => {
  const form = (over: Partial<AssistantEditForm> = {}): AssistantEditForm => ({
    id: "f1",
    entity: "contact",
    status: "pending",
    title: "Ubah kontak",
    records: [
      { id: "c1", label: "afif", description: "afif@ex.com", url: "/contact/detail/c1", values: { name: "afif", company: null } },
    ],
    fields: [
      { key: "name", label: "Nama", required: true, max_length: 255, input: "text" },
      { key: "company", label: "Perusahaan", required: false, max_length: 255, input: "text" },
    ],
    expires_at: "2026-12-17T03:10:00Z",
    ...over,
  });
  const formIn = (list: AssistantMessage[], id: string) =>
    (list.find((message) => message.id === id) as AssistantReplyMessage).editForm!;
  const withForm = () => exchange([], 1, "update kontak afif", { answer: "Oke kak, ini datanya.", form: form() });
  const submitted = (): AssistantChatReply => ({
    answer: "Oke kak, ini yang mau aku ubah di kontak afif. Udah pas?",
    action: action({ id: "card-1", tool: "update_contact", target: { id: "c1", name: "afif", url: "/contact/detail/c1" } }),
    form: form({ status: "done" }),
    user_text: "Ubah kontak afif: Perusahaan",
    replaced_action_ids: [],
    log_id: "log-9",
  });

  it("comes with its reply, open, filled with the record", () => {
    const state = formIn(withForm(), "r1");
    expect(state).toMatchObject({ recordId: "c1", values: { name: "afif", company: "" } });
    expect(editFormStatus(state, NOW)).toBe("open");
    // Never earlier than its lifetime from now, like a card.
    expect(state.expiresAt).toBe(NOW + ACTION_LIFETIME_MS);
  });

  it("a message typed instead closes it, as the server does", () => {
    const list = addUserMessage(withForm(), "u2", { text: "cari Budi", suggestion: null });
    expect(editFormStatus(formIn(list, "r1"), NOW)).toBe("replaced");
  });

  it("answers to a question box leave it open", () => {
    const answers: AssistantAnswers = { questions_id: "qs", items: [] };
    const list = addUserMessage(withForm(), "u2", { text: "", suggestion: null, answers });
    expect(editFormStatus(formIn(list, "r1"), NOW)).toBe("open");
  });

  it("is replaced when the server says so, not before", () => {
    let list = exchange(withForm(), 2, "ok", { replaced_action_ids: ["other"] });
    expect(formIn(list, "r1").replaced).toBeFalsy();
    list = addReply(list, "missing", reply({ replaced_action_ids: ["f1"] }), "r3", NOW);
    expect(editFormStatus(formIn(list, "r1"), NOW)).toBe("replaced");
  });

  it("does not turn a sent form into a replaced one", () => {
    let list = applyFormSubmit(withForm(), "r1", submitted(), "u2", "r2", NOW);
    list = addUserMessage(list, "u3", { text: "makasih", suggestion: null });
    list = addReply(list, "u3", reply({ replaced_action_ids: ["f1"] }), "r3", NOW);
    expect(editFormStatus(formIn(list, "r1"), NOW)).toBe("done");
  });

  describe("sent", () => {
    const sent = () =>
      applyFormSubmit(
        patchEditForm(withForm(), "r1", (state) => ({ ...typeValue(state, "company", "PT Maju"), busy: "submit" })),
        "r1",
        submitted(),
        "u2",
        "r2",
        NOW,
      );

    it("the form is done and says what was sent", () => {
      const state = formIn(sent(), "r1");
      expect(editFormStatus(state, NOW)).toBe("done");
      expect(state).toMatchObject({ busy: null, sentText: "Ubah kontak afif: Perusahaan" });
    });

    it("what the user said, then the reply with its card", () => {
      const list = sent();
      expect(list.map((message) => message.id)).toEqual(["u1", "r1", "u2", "r2"]);
      expect(list[2]).toMatchObject({ role: "user", text: "Ubah kontak afif: Perusahaan", state: "answered" });
      const answer = list[3] as AssistantReplyMessage;
      expect(cardStatus(answer.card!, NOW)).toBe("pending");
      // The form in that reply is the one just sent: no second form.
      expect(answer.editForm).toBeNull();
      expect(answer.logId).toBe("log-9");
    });

    it("the history gets the sentences, not the boxes", () => {
      expect(buildHistory(sent())).toEqual([
        { role: "user", content: "update kontak afif" },
        { role: "assistant", content: "Oke kak, ini datanya." },
        { role: "user", content: "Ubah kontak afif: Perusahaan" },
        { role: "assistant", content: "Oke kak, ini yang mau aku ubah di kontak afif. Udah pas?" },
      ]);
    });

    it("retires the cards the server replaced", () => {
      let list = exchange([], 1, "buatin Budi", { action: action({ id: "old" }) });
      list = exchange(list, 2, "update kontak afif", { form: form() });
      list = applyFormSubmit(list, "r2", { ...submitted(), replaced_action_ids: ["old"] }, "u3", "r3", NOW);
      expect(cardStatus(card(list, "r1"), NOW)).toBe("replaced");
    });

    it("a message typed while it was on its way did not get there first", () => {
      const list = applyFormSubmit(
        addUserMessage(withForm(), "u2", { text: "halo", suggestion: null }),
        "r1",
        submitted(),
        "u3",
        "r3",
        NOW,
      );
      expect(editFormStatus(formIn(list, "r1"), NOW)).toBe("done");
    });

    it("without a sentence from the server: no empty bubble", () => {
      const list = applyFormSubmit(withForm(), "r1", { ...submitted(), user_text: null }, "u2", "r2", NOW);
      expect(list.map((message) => message.id)).toEqual(["u1", "r1", "r2"]);
      expect(formIn(list, "r1").sentText).toBeNull();
    });
  });

  it("cancelled: shows that, and the sentence follows", () => {
    const list = applyFormCancel(
      withForm(),
      "r1",
      { answer: "Oke kak, nggak jadi diubah.", form: form({ status: "cancelled" }) },
      "r2",
    );
    expect(editFormStatus(formIn(list, "r1"), NOW)).toBe("cancelled");
    expect(list.at(-1)).toMatchObject({ role: "assistant", text: "Oke kak, nggak jadi diubah.", editForm: null });
  });

  it("sent, but a new chat was started meanwhile: nothing appears", () => {
    expect(applyFormSubmit([], "r1", submitted(), "u2", "r2", NOW)).toEqual([]);
  });

  it("cancelled after a new chat: nothing happens", () => {
    expect(applyFormCancel([], "r1", { answer: "x", form: form() }, "r2")).toEqual([]);
  });
});

describe("restoreMessages", () => {
  const EXPIRES = Date.parse("2026-12-17T03:10:00Z");
  const turn = (over: Partial<AssistantSessionTurn> = {}): AssistantSessionTurn => ({
    user_text: "cari Budi",
    from_answers: false,
    reply: reply(),
    helpful: null,
    question_answers: null,
    superseded: false,
    decision: null,
    ...over,
  });
  const restore = (...turns: AssistantSessionTurn[]) => {
    let id = 0;
    return restoreMessages(turns, () => `s${++id}`);
  };
  const replies = (list: AssistantMessage[]) =>
    list.filter((message): message is AssistantReplyMessage => message.role === "assistant");
  const questions: AssistantQuestions = {
    id: "q",
    items: [{ id: "q1", header: "Kontak", question: "Budi yang mana?", multi_select: false, options: [], other_label: "Lainnya" }],
    expires_at: "2026-12-17T03:10:00Z",
  };
  const form = (over: Partial<AssistantEditForm> = {}): AssistantEditForm => ({
    id: "f1",
    entity: "contact",
    status: "pending",
    title: "Ubah kontak",
    records: [{ id: "c1", label: "afif", description: null, url: null, values: { name: "afif" } }],
    fields: [{ key: "name", label: "Nama", required: true, max_length: 255, input: "text" }],
    expires_at: "2026-12-17T03:10:00Z",
    ...over,
  });

  it("no stored chat, no messages", () => {
    expect(restore()).toEqual([]);
  });

  it("brings back both sides, in order, each with its own id", () => {
    const contact = { id: "c1", name: "Budi", url: "/contact/detail/c1" };
    const list = restore(
      turn({ reply: reply({ answer: "Ketemu kak.", contacts: [contact], log_id: "log-1" }), helpful: true }),
      turn({ user_text: "makasih", reply: reply({ answer: "Sama-sama kak." }) }),
    );
    expect(list.map((message) => message.text)).toEqual(["cari Budi", "Ketemu kak.", "makasih", "Sama-sama kak."]);
    expect(list[0]).toMatchObject({ role: "user", state: "answered" });
    expect(list[1]).toMatchObject({ contacts: [contact], logId: "log-1", vote: true, followUps: [] });
    expect(new Set(list.map((message) => message.id)).size).toBe(list.length);
  });

  it("the AI still knows what was said before the reload", () => {
    expect(buildHistory(restore(turn()))).toEqual([
      { role: "user", content: "cari Budi" },
      { role: "assistant", content: "Oke kak." },
    ]);
  });

  it("keeps 👍 / 👎 apart from no vote", () => {
    const votes = replies(restore(turn({ helpful: true }), turn({ helpful: false }), turn())).map(({ vote }) => vote);
    expect(votes).toEqual([true, false, null]);
  });

  it("a card has only the time the server gives it, not ten minutes from now", () => {
    const [reopened] = replies(restore(turn({ reply: reply({ action: action() }) })));
    expect(cardStatus(reopened.card!, EXPIRES - 1)).toBe("pending");
    expect(cardStatus(reopened.card!, EXPIRES)).toBe("expired");
  });

  it("a card without a readable time is expired, not open for ever", () => {
    const [reopened] = replies(restore(turn({ reply: reply({ action: action({ expires_at: "" }) }) })));
    expect(cardStatus(reopened.card!, NOW)).toBe("expired");
  });

  it("the sentence after Ya or Batal follows its card, before the next message", () => {
    const list = restore(
      turn({
        reply: reply({ answer: "Udah pas?", action: action({ status: "done" }) }),
        decision: { answer: "Beres kak!", outcome: "done" },
      }),
      turn({
        reply: reply({ answer: "Hapus?", action: action({ status: "cancelled" }) }),
        decision: { answer: "Oke, nggak jadi.", outcome: null },
      }),
    );
    expect(list.map((message) => message.text)).toEqual([
      "cari Budi",
      "Udah pas?",
      "Beres kak!",
      "cari Budi",
      "Hapus?",
      "Oke, nggak jadi.",
    ]);
    const [asked, done, , cancelled] = replies(list);
    expect(cardStatus(asked.card!, EXPIRES + 1)).toBe("done");
    expect(done).toMatchObject({ outcome: "done", card: null });
    expect(cancelled.outcome).toBeNull();
  });

  it("a card, box or form a later message closed is not open again", () => {
    const [withCard, withBox, withForm] = replies(
      restore(
        turn({ reply: reply({ action: action({ status: "cancelled" }) }), superseded: true }),
        turn({ reply: reply({ questions }), superseded: true }),
        turn({ reply: reply({ form: form({ status: "cancelled" }) }), superseded: true }),
      ),
    );
    expect(cardStatus(withCard.card!, NOW)).toBe("replaced");
    expect(questionBoxStatus(withBox.questionBox!, NOW)).toBe("skipped");
    expect(editFormStatus(withForm.editForm!, NOW)).toBe("replaced");
  });

  it("an answered question box shows its answers, and they have no bubble", () => {
    const picked = [{ question_id: "q1", option_ids: ["o1"], other_text: null }];
    const list = restore(
      turn({ reply: reply({ questions }), question_answers: picked }),
      turn({ user_text: "Budi yang mana? → Budi Santoso", from_answers: true }),
    );
    const [asked] = replies(list);
    expect(asked.questionBox!.answers).toEqual(picked);
    expect(questionBoxStatus(asked.questionBox!, EXPIRES + 1)).toBe("answered");
    // The list hides a user message that has `answers`; the history keeps its text.
    expect((list[2] as UserMessage).answers).toBeDefined();
    expect(buildHistory(list)[2]).toEqual({ role: "user", content: "Budi yang mana? → Budi Santoso" });
  });

  it("an open question box or form can still be answered", () => {
    const [withBox, withForm] = replies(
      restore(turn({ reply: reply({ questions }) }), turn({ reply: reply({ form: form() }) })),
    );
    expect(questionBoxStatus(withBox.questionBox!, NOW)).toBe("open");
    expect(editFormStatus(withForm.editForm!, NOW)).toBe("open");
    expect(withForm.editForm!.values).toEqual({ name: "afif" });
  });

  it("each sent form says what was sent with it, not with another one", () => {
    const sent = (text: string) => turn({ user_text: text, reply: reply({ user_text: text, action: action() }) });
    const list = restore(
      turn({ reply: reply({ form: form({ id: "f1", status: "done" }) }) }),
      sent("Ubah kontak afif: Nama"),
      turn({ reply: reply({ form: form({ id: "f2", status: "done" }) }) }),
      sent("Ubah kontak Budi: Email"),
    );
    const texts = replies(list).flatMap(({ editForm }) => (editForm ? [editForm.sentText] : []));
    expect(texts).toEqual(["Ubah kontak afif: Nama", "Ubah kontak Budi: Email"]);
  });

  it("answers to a question box are not taken for a sent form", () => {
    const list = restore(
      turn({ reply: reply({ form: form({ status: "done" }) }) }),
      turn({ user_text: "Budi", from_answers: true, reply: reply({ user_text: "Budi" }) }),
    );
    expect(replies(list)[0].editForm!.sentText).toBeUndefined();
  });

  it("fields the API left out change nothing", () => {
    const [question, answer] = restore({ user_text: "halo", reply: reply() });
    expect(question).toMatchObject({ role: "user", text: "halo", answers: undefined });
    expect(answer).toMatchObject({ vote: null, card: null, questionBox: null, editForm: null });
  });

  it("restored replies are not new; one that comes after them is", () => {
    const list = restore(turn(), turn({ decision: { answer: "Beres kak!", outcome: "done" } }));
    expect(countNewReplies(list)).toBe(0);
    expect(countNewReplies(exchange(list, 9, "halo"))).toBe(1);
    expect(countNewReplies([])).toBe(0);
  });

  it("a restored card can be answered like any other", () => {
    const list = restore(turn({ reply: reply({ action: action() }) }));
    const [asked] = replies(list);
    const after = applyDecision(list, asked.id, { answer: "Beres kak!", outcome: "done", action: action({ status: "done" }) }, "n1");
    expect(cardStatus(card(after, asked.id), NOW)).toBe("done");
    expect(countNewReplies(after)).toBe(1);
  });

  it("a vote cannot be changed, only given again when it was not saved", () => {
    const list = restore(turn({ reply: reply({ log_id: "log-1" }) }));
    const [answer] = replies(list);
    expect(canVote(answer)).toBe(true);
    for (const vote of [true, false]) {
      expect(canVote(replies(setVote(list, answer.id, vote))[0])).toBe(false);
    }
    expect(canVote(replies(setVote(setVote(list, answer.id, true), answer.id, null))[0])).toBe(true);
    expect(canVote(replies(restore(turn({ helpful: false, reply: reply({ log_id: "log-1" }) })))[0])).toBe(false);
    expect(canVote(undefined)).toBe(false);
  });

  it("only a 👎 given just now asks what was wrong", () => {
    const list = restore(turn({ reply: reply({ log_id: "log-1" }) }));
    const [answer] = replies(list);
    const down = setVote(list, answer.id, false);
    expect(replies(down)[0].noteOpen).toBe(true);
    expect(replies(setVote(list, answer.id, true))[0].noteOpen).toBe(false);
    // The vote was not saved: nothing to add a note to.
    expect(replies(setVote(down, answer.id, null))[0].noteOpen).toBe(false);
    // Sent or skipped: the 👎 stays.
    expect(replies(closeNote(down, answer.id))[0]).toMatchObject({ vote: false, noteOpen: false });
    const reloaded = restore(turn({ helpful: false, reply: reply({ log_id: "log-1" }) }));
    expect(replies(reloaded)[0].noteOpen).toBeFalsy();
  });

  it("a restored reply can be voted on", () => {
    const list = restore(turn({ reply: reply({ log_id: "log-1" }) }));
    const [answer] = replies(list);
    expect(replies(setVote(list, answer.id, false))[0].vote).toBe(false);
  });
});

describe("pageSuggestions", () => {
  const page = ["Cara tambah kontak?", "Cara import?", "Cara hapus?", "Cara cari?", "Cara gabung?"].map((question, index) => ({
    id: `q${index}`,
    question,
    article_id: "g1",
  }));
  const after = (over: Partial<AssistantChatReply> = {}, text = "halo") =>
    addReply([user("u1", text, "sending")], "u1", reply(over), "r1", NOW);
  const questions = (messages: AssistantMessage[]) =>
    pageSuggestions(messages, page).map((suggestion) => suggestion.question);

  it("all of them while the chat is empty", () => {
    expect(pageSuggestions([], page)).toEqual(page);
  });

  it("the first four under a reply without its own, also after a reload", () => {
    const first = ["Cara tambah kontak?", "Cara import?", "Cara hapus?", "Cara cari?"];
    expect(questions(after())).toEqual(first);
    expect(questions(restoreMessages([{ user_text: "halo", reply: reply() }], () => "s1"))).toEqual(first);
  });

  it("leaves out what was already asked", () => {
    expect(questions(after({}, " cara IMPORT? "))).toEqual([
      "Cara tambah kontak?",
      "Cara hapus?",
      "Cara cari?",
      "Cara gabung?",
    ]);
  });

  it("asked ones come back when nothing else is left, never an empty place", () => {
    const asked = page.slice(0, 3).reduce<AssistantMessage[]>(
      (list, { question }, index) =>
        addReply([...list, user(`u${index}`, question, "sending")], `u${index}`, reply(), `r${index}`, NOW),
      [],
    );
    expect(questions(asked)).toEqual(["Cara cari?", "Cara gabung?", "Cara tambah kontak?", "Cara import?"]);
    expect(pageSuggestions(asked, page.slice(0, 3))).toEqual(page.slice(0, 3));
  });

  it("five at most while the chat is empty", () => {
    const many = Array.from({ length: 10 }, (_, index) => ({ ...page[0], id: `m${index}` }));
    expect(pageSuggestions([], many)).toHaveLength(5);
  });

  it("none when the reply has its own, or the AI is down", () => {
    expect(questions(after({ follow_up_questions: [page[0]] }))).toEqual([]);
    expect(questions(after({ error_code: "AI_UNAVAILABLE" }))).toEqual([]);
  });

  it("another page's questions take the place of the reply's own", () => {
    const own = reply({ follow_up_questions: [page[3]] });
    const asked = addReply([user("u1", "halo", "sending")], "u1", own, "r1", NOW, "/contact");
    expect(pageSuggestions(asked, page, "/contact")).toEqual([]);
    expect(pageSuggestions(asked, page, "/sales/product")).toEqual(page.slice(0, 4));
  });

  it("none while a card is there, or the last message is the user's", () => {
    expect(questions(after({ action: action() }))).toEqual([]);
    expect(questions([user("u1", "halo", "failed")])).toEqual([]);
  });

  it("a page without questions shows none", () => {
    expect(pageSuggestions(after(), [])).toEqual([]);
  });
});

describe("replyFollowUps", () => {
  const own = (id: string) => [{ id, question: `Pertanyaan ${id}?`, article_id: "g1" }];
  const chat = exchange(exchange([], 1, "satu", { follow_up_questions: own("a") }), 2, "dua", {
    follow_up_questions: own("b"),
  });
  const shown = (messages: AssistantMessage[], page = own("page").slice(1)) =>
    messages.flatMap((message) => (message.role === "assistant" ? replyFollowUps(messages, message, page) : []));

  it("only the last reply shows its own", () => {
    expect(shown(chat)).toEqual(own("b"));
  });

  it("none once the user sends something, also when it fails", () => {
    expect(shown([...chat, user("u3", "tiga", "sending")])).toEqual([]);
    expect(shown([...chat, user("u3", "tiga", "failed")])).toEqual([]);
  });

  it("the page's questions take their place", () => {
    expect(shown(chat, own("page"))).toEqual([]);
  });

  it("a last reply without its own does not bring old ones back", () => {
    expect(shown(exchange(chat, 3, "tiga"))).toEqual([]);
  });
});

describe("showStoredChat", () => {
  const turns: AssistantSessionTurn[] = [{ user_text: "lama", reply: reply() }];
  const texts = (messages: AssistantMessage[]) => messages.map((message) => message.text);
  const ids = () => {
    let id = 0;
    return () => `s${++id}`;
  };

  it("takes the place of the chat that was left", () => {
    const shown = showStoredChat([user("u1", "sebelumnya")], turns, new Set(["u1"]), ids());
    expect(texts(shown)).toEqual(["lama", "Oke kak."]);
  });

  it("a message sent while it was loading stays, at the end", () => {
    const list = [user("u1", "sebelumnya"), user("u2", "lanjut", "sending")];
    const shown = showStoredChat(list, turns, new Set(["u1"]), ids());
    expect(texts(shown)).toEqual(["lama", "Oke kak.", "lanjut"]);
    expect(shown[2]).toBe(list[1]);
  });

  it("does not count as new replies", () => {
    expect(countNewReplies(showStoredChat([], turns, new Set(), ids()))).toBe(0);
  });
});
