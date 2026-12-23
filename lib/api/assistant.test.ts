import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteAssistantChat,
  getAssistantChats,
  getAssistantSession,
  openAssistantChat,
  renameAssistantChat,
  sendAssistantFeedback,
  startNewAssistantSession,
} from "./assistant";

const fetchMock = vi.fn();
const answer = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const signal = () => new AbortController().signal;

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getAssistantSession", () => {
  it("asks for the user's own chat with their token", async () => {
    const turns = [{ user_text: "halo", reply: { answer: "Halo kak!" } }];
    answer({ success: true, data: { session_id: "s1", turns } });
    await expect(getAssistantSession("tok", signal())).resolves.toEqual({ session_id: "s1", turns });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/assistant\/session$/);
    expect(init.method).toBeUndefined();
    expect(init.headers.Authorization).toBe("Bearer tok");
  });

  it("no chat yet is an empty list", async () => {
    const none = { session_id: null, turns: [] };
    answer({ success: true, data: none });
    await expect(getAssistantSession("tok", signal())).resolves.toEqual(none);
    answer({ success: true, data: {} });
    await expect(getAssistantSession("tok", signal())).resolves.toEqual(none);
  });

  it("a refusal keeps its status, so the caller can tell them apart", async () => {
    for (const status of [401, 404, 500]) {
      answer({ success: false, error: { message: "x" } }, status);
      await expect(getAssistantSession("tok", signal())).rejects.toMatchObject({ name: "AssistantApiError", status });
    }
  });
});

describe("sendAssistantFeedback", () => {
  it("sends the vote, and a note only when there is one", async () => {
    const sent = () => JSON.parse(fetchMock.mock.calls[fetchMock.mock.calls.length - 1][1].body);
    answer({ success: true, data: {} });
    await sendAssistantFeedback("tok", "log-1", false);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/assistant\/chat\/log-1\/feedback$/);
    expect(sent()).toEqual({ helpful: false });
    answer({ success: true, data: {} });
    await sendAssistantFeedback("tok", "log-1", false, "Kurang jelas");
    expect(sent()).toEqual({ helpful: false, note: "Kurang jelas" });
  });

  it("a refusal reaches the caller", async () => {
    answer({ success: false, error: { message: "x" } }, 404);
    await expect(sendAssistantFeedback("tok", "log-1", false, "x")).rejects.toMatchObject({ status: 404 });
  });
});

describe("startNewAssistantSession", () => {
  it("posts, without sending which chat", async () => {
    answer({ success: true, data: { session_id: null, turns: [] } });
    await expect(startNewAssistantSession("tok")).resolves.toBeUndefined();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/assistant\/session\/new$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBeUndefined();
  });

  it("rejects when the server did not end it", async () => {
    answer({ success: false }, 500);
    await expect(startNewAssistantSession("tok")).rejects.toMatchObject({ status: 500 });
  });
});

describe("the list of chats", () => {
  const page = { sessions: [], total: 0, page: 2, limit: 20, total_pages: 0 };

  it("asks for a page, with the search only when there is one", async () => {
    answer({ success: true, data: page });
    await expect(getAssistantChats("tok", { search: "budi & co", page: 2 }, signal())).resolves.toEqual(page);
    const url = new URL(fetchMock.mock.calls[0][0], "http://x");
    expect(url.pathname).toMatch(/\/assistant\/sessions$/);
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: "2", limit: "20", search: "budi & co" });

    answer({ success: true, data: page });
    await getAssistantChats("tok", { search: "", page: 1 }, signal());
    expect(fetchMock.mock.calls[1][0]).not.toContain("search");
  });

  it("opens one and brings its messages", async () => {
    const turns = [{ user_text: "halo", reply: { answer: "Halo kak!" } }];
    answer({ success: true, data: { session_id: "s1", turns } });
    await expect(openAssistantChat("tok", "s1", signal())).resolves.toEqual({ session_id: "s1", turns });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/assistant\/sessions\/s1\/open$/);
    expect(init.method).toBe("POST");
  });

  it("renames and deletes one", async () => {
    answer({ success: true, data: { id: "s1" } });
    await renameAssistantChat("tok", "s1", "Urusan Budi");
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/assistant\/sessions\/s1$/);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH", body: '{"title":"Urusan Budi"}' });

    answer({ success: true, data: null });
    await expect(deleteAssistantChat("tok", "s1")).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/assistant\/sessions\/s1$/);
    expect(fetchMock.mock.calls[1][1].method).toBe("DELETE");
  });

  it("a refusal keeps its status", async () => {
    answer({ success: false, error: { message: "Chat not found" } }, 404);
    await expect(openAssistantChat("tok", "s1", signal())).rejects.toMatchObject({ status: 404 });
    answer({ success: false }, 422);
    await expect(renameAssistantChat("tok", "s1", "")).rejects.toMatchObject({ status: 422 });
    answer({ success: false }, 500);
    await expect(deleteAssistantChat("tok", "s1")).rejects.toMatchObject({ status: 500 });
  });
});
