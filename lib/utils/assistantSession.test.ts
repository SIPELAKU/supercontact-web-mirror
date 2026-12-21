import { describe, expect, it, vi } from "vitest";
import type { AssistantSession, AssistantSessionTurn } from "@/lib/api/assistant";
import { createSessionSync } from "./assistantSession";

const TURNS: AssistantSessionTurn[] = [{ user_text: "halo", reply: { answer: "Halo kak!" } }];
const STORED: AssistantSession = { session_id: "s1", turns: TURNS };
const OLD_TURNS: AssistantSessionTurn[] = [{ user_text: "lama", reply: { answer: "Oke kak." } }];

/** A promise finished from the outside, like an answer still on its way. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup() {
  const load = vi.fn<[AbortSignal], Promise<AssistantSession>>().mockResolvedValue(STORED);
  const show = vi.fn<[AssistantSessionTurn[]], void>();
  const end = vi.fn<[], Promise<void>>().mockResolvedValue();
  const open = vi
    .fn<[string, AbortSignal], Promise<AssistantSession>>()
    .mockImplementation(async (id) => ({ session_id: id, turns: OLD_TURNS }));
  const changed = vi.fn<[string | null], void>();
  return { load, show, end, open, changed, session: createSessionSync({ load, show, end, open, changed }) };
}

describe("restore", () => {
  it("shows the stored chat", async () => {
    const { session, show } = setup();
    session.restore();
    await session.beforeSend();
    expect(show).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenCalledWith(TURNS);
  });

  it("shows it once, however often the page asks", async () => {
    const { session, load, show } = setup();
    session.restore();
    await session.beforeSend();
    session.restore();
    await session.beforeSend();
    expect(load).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenCalledTimes(1);
  });

  it("cancelled and asked again: only the second answer is shown", async () => {
    const { session, load, show } = setup();
    const first = deferred<AssistantSession>();
    load.mockReturnValueOnce(first.promise);
    const cancel = session.restore();
    cancel();
    expect(load.mock.calls[0][0].aborted).toBe(true);
    session.restore();
    first.resolve(STORED);
    await session.beforeSend();
    await flush();
    expect(show).toHaveBeenCalledTimes(1);
  });

  it("a failed load leaves an empty chat, and messages still go out", async () => {
    const { session, load, show, end } = setup();
    load.mockRejectedValue(new Error("Request timeout"));
    session.restore();
    await expect(session.beforeSend()).resolves.toBeNull();
    expect(show).not.toHaveBeenCalled();
    expect(end).not.toHaveBeenCalled();
  });

  it("a message waits for the chat it follows", async () => {
    const { session, load } = setup();
    const answer = deferred<AssistantSession>();
    load.mockReturnValueOnce(answer.promise);
    session.restore();
    const sent = vi.fn();
    const sending = session.beforeSend().then(sent);
    await flush();
    expect(sent).not.toHaveBeenCalled();
    answer.resolve(STORED);
    await sending;
    expect(sent).toHaveBeenCalled();
  });
});

describe("startNew", () => {
  it("ends the stored chat; the next message waits for that and does not end it again", async () => {
    const { session, end } = setup();
    const answer = deferred<void>();
    end.mockReturnValueOnce(answer.promise);
    void session.startNew();
    const sent = vi.fn();
    const sending = session.beforeSend().then(sent);
    await flush();
    expect(sent).not.toHaveBeenCalled();
    answer.resolve();
    await sending;
    await session.beforeSend();
    expect(end).toHaveBeenCalledTimes(1);
  });

  it("the old chat, still being loaded, does not appear in the new one", async () => {
    const { session, load, show } = setup();
    const answer = deferred<AssistantSession>();
    load.mockReturnValueOnce(answer.promise);
    session.restore();
    void session.startNew();
    answer.resolve(STORED);
    await session.beforeSend();
    session.restore();
    await session.beforeSend();
    expect(show).not.toHaveBeenCalled();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("did not reach the server: tried again before the next message", async () => {
    const { session, end } = setup();
    end.mockRejectedValueOnce(new Error("offline"));
    await session.startNew();
    await session.beforeSend();
    expect(end).toHaveBeenCalledTimes(2);
    await session.beforeSend();
    expect(end).toHaveBeenCalledTimes(2);
  });

  it("still failing: the message goes out anyway", async () => {
    const { session, end } = setup();
    end.mockRejectedValue(new Error("offline"));
    await session.startNew();
    await expect(session.beforeSend()).resolves.toBeNull();
  });

  it("clicked twice: one after the other, and the message waits for both", async () => {
    const { session, end } = setup();
    const first = deferred<void>();
    end.mockReturnValueOnce(first.promise);
    void session.startNew();
    void session.startNew();
    const sent = vi.fn();
    const sending = session.beforeSend().then(sent);
    await flush();
    expect(end).toHaveBeenCalledTimes(1);
    expect(sent).not.toHaveBeenCalled();
    first.resolve();
    await sending;
    expect(end).toHaveBeenCalledTimes(2);
  });
});

describe("which chat a message goes to", () => {
  it("the stored one, and a new one after Mulai chat baru", async () => {
    const { session, changed } = setup();
    expect(session.current()).toBeNull();
    session.restore();
    await expect(session.beforeSend()).resolves.toBe("s1");
    expect(session.current()).toBe("s1");
    void session.startNew();
    expect(session.current()).toBeNull();
    await expect(session.beforeSend()).resolves.toBeNull();
    expect(changed.mock.calls).toEqual([["s1"], [null]]);
  });

  it("a new chat gets its id with the first reply", async () => {
    const { session, changed } = setup();
    session.replied("s9");
    session.replied("s9");
    await expect(session.beforeSend()).resolves.toBe("s9");
    expect(changed.mock.calls).toEqual([["s9"]]);
  });

  it("an API that sends no id changes nothing", async () => {
    const { session, changed } = setup();
    session.replied(undefined);
    session.replied(null);
    await expect(session.beforeSend()).resolves.toBeNull();
    expect(changed).not.toHaveBeenCalled();
  });
});

describe("open", () => {
  it("shows the older chat, and messages go there", async () => {
    const { session, show, end } = setup();
    session.restore();
    await session.beforeSend();
    await expect(session.open("s2")).resolves.toBe(true);
    expect(show).toHaveBeenLastCalledWith(OLD_TURNS);
    await expect(session.beforeSend()).resolves.toBe("s2");
    expect(end).not.toHaveBeenCalled();
  });

  it("a message waits for it", async () => {
    const { session, open } = setup();
    const answer = deferred<AssistantSession>();
    open.mockReturnValueOnce(answer.promise);
    void session.open("s2");
    const sent = vi.fn();
    const sending = session.beforeSend().then(sent);
    await flush();
    expect(sent).not.toHaveBeenCalled();
    answer.resolve({ session_id: "s2", turns: OLD_TURNS });
    await sending;
    expect(sent).toHaveBeenCalledWith("s2");
  });

  it("two picked quickly: only the last one is shown", async () => {
    const { session, open, show } = setup();
    const slow = deferred<AssistantSession>();
    open.mockReturnValueOnce(slow.promise);
    const first = session.open("s2");
    await flush();
    const second = session.open("s3");
    expect(open.mock.calls[0][1].aborted).toBe(true);
    slow.resolve({ session_id: "s2", turns: TURNS });
    await expect(first).resolves.toBe(false);
    await expect(second).resolves.toBe(true);
    expect(show).toHaveBeenCalledTimes(1);
    expect(session.current()).toBe("s3");
  });

  it("the stored chat, still being loaded, does not come over it", async () => {
    const { session, load, show } = setup();
    const answer = deferred<AssistantSession>();
    load.mockReturnValueOnce(answer.promise);
    session.restore();
    const opening = session.open("s2");
    answer.resolve(STORED);
    await opening;
    session.restore();
    expect(load).toHaveBeenCalledTimes(1);
    expect(show.mock.calls).toEqual([[OLD_TURNS]]);
  });

  it("Mulai chat baru meanwhile wins", async () => {
    const { session, open, show, end } = setup();
    const answer = deferred<AssistantSession>();
    open.mockReturnValueOnce(answer.promise);
    const opening = session.open("s2");
    await flush();
    void session.startNew();
    answer.resolve({ session_id: "s2", turns: OLD_TURNS });
    await expect(opening).resolves.toBe(false);
    await expect(session.beforeSend()).resolves.toBeNull();
    expect(show).not.toHaveBeenCalled();
    expect(end).toHaveBeenCalledTimes(1);
  });

  it("failed: the chat on screen stays, and messages still go there", async () => {
    const { session, open, show, end } = setup();
    session.restore();
    await session.beforeSend();
    open.mockRejectedValueOnce(new Error("offline"));
    await expect(session.open("s2")).rejects.toThrow("offline");
    expect(show).toHaveBeenCalledTimes(1);
    await expect(session.beforeSend()).resolves.toBe("s1");
    expect(end).not.toHaveBeenCalled();
  });

  it("failed from a new chat: the next message does not land in the older one", async () => {
    const { session, open, end } = setup();
    open.mockRejectedValueOnce(new Error("Request timeout"));
    await expect(session.open("s2")).rejects.toThrow();
    await expect(session.beforeSend()).resolves.toBeNull();
    expect(end).toHaveBeenCalledTimes(1);
  });

  it("after a new chat that could not be ended: opening ends it, no second try", async () => {
    const { session, end } = setup();
    end.mockRejectedValueOnce(new Error("offline"));
    await session.startNew();
    await session.open("s2");
    await expect(session.beforeSend()).resolves.toBe("s2");
    expect(end).toHaveBeenCalledTimes(1);
  });
});
