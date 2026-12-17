import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchWithTimeout } from "./api-client";

// A server that never answers: only an abort ends the request.
const hangingFetch = (_: unknown, init: RequestInit) =>
  new Promise((_resolve, reject) => {
    const fail = () => reject(new DOMException("Aborted", "AbortError"));
    if (init.signal?.aborted) fail();
    init.signal?.addEventListener("abort", fail);
  });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn(hangingFetch));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("fetchWithTimeout", () => {
  it("running out of time is 'Request timeout'", async () => {
    const result = expect(fetchWithTimeout("/x", { timeout: 1000 })).rejects.toThrow("Request timeout");
    await vi.advanceTimersByTimeAsync(1000);
    await result;
  });

  it("the caller's own abort cancels the request and is not a timeout", async () => {
    const stop = new AbortController();
    const result = expect(fetchWithTimeout("/x", { signal: stop.signal })).rejects.toMatchObject({ name: "AbortError" });
    stop.abort();
    await result;
  });

  it("with a signal it still times out", async () => {
    const result = expect(
      fetchWithTimeout("/x", { timeout: 1000, signal: new AbortController().signal }),
    ).rejects.toThrow("Request timeout");
    await vi.advanceTimersByTimeAsync(1000);
    await result;
  });

  it("a signal that was already aborted never waits", async () => {
    const stop = new AbortController();
    stop.abort();
    await expect(fetchWithTimeout("/x", { signal: stop.signal })).rejects.toMatchObject({ name: "AbortError" });
  });
});
