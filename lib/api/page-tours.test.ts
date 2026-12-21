import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchPageTours, sendPageTourEvent } from "./page-tours";

const API_ROOT = "https://api.example.test/api/v1";
const TOUR = { tour_key: "sales.products", version: 1, status: "seen", shown_count: 1, last_shown_at: "2026-12-21T03:15:00Z" };
const reply = (body: unknown, status = 200) =>
  ({ ok: status < 300, status, json: async () => body }) as unknown as Response;

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_ROOT);
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("page guides API", () => {
  it("reads every guide of the user", async () => {
    fetchMock.mockResolvedValue(reply({ success: true, data: { tours: [TOUR] }, error: null }));
    expect(await fetchPageTours("token")).toEqual([TOUR]);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_ROOT}/user-profile/page-tours`);
    expect(options.headers.Authorization).toBe("Bearer token");
  });

  // An empty list opens the guide for the user, so these must not look like one.
  it.each([
    ["no API yet", { detail: "Not Found" }, 404],
    ["server error", { success: false, error: { message: "boom" } }, 500],
    ["no list", { success: true, data: null }, 200],
  ])("fails instead of returning nothing (%s)", async (_, body, status) => {
    fetchMock.mockResolvedValue(reply(body, status));
    await expect(fetchPageTours("token")).rejects.toThrow();
  });

  it("sends an event and returns what the server has", async () => {
    fetchMock.mockResolvedValue(reply({ success: true, data: { ...TOUR, status: "dismissed" }, error: null }));
    const status = await sendPageTourEvent("token", "sales.products", { event: "dismissed", version: 1 });
    expect(status.status).toBe("dismissed");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_ROOT}/user-profile/page-tours/sales.products/events`);
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ event: "dismissed", version: 1 });
  });
});
