import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshEmail } from "./omnichannel";

const reply = (body: unknown, status = 200) =>
  ({ ok: status < 300, status, json: async () => body }) as unknown as Response;

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue(reply({ success: true, data: {} }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// POST /omnichannels/emails/refresh reads full_sync as a query parameter and
// has no body (app/api/v1/endpoints/omnichannels.py, full_sync: bool = Query).
describe("refreshing the emails of /omnichannel", () => {
  it.each([
    ["Full Sync", true, "/omnichannels/emails/refresh?full_sync=true"],
    ["Refresh", false, "/omnichannels/emails/refresh?full_sync=false"],
  ])("puts the choice in the address (%s)", async (_, fullSync, path) => {
    await refreshEmail("token", fullSync);
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url).endsWith(path)).toBe(true);
    expect(options.method).toBe("POST");
    expect(options.body).toBeUndefined();
    expect(options.headers.Authorization).toBe("Bearer token");
  });

  it("still fails as before, so the page shows the API's message", async () => {
    const denied = { success: false, message: "You don't have permission to access this resource" };
    fetchMock.mockResolvedValue(reply(denied, 403));
    await expect(refreshEmail("token", true)).rejects.toEqual(denied);
    fetchMock.mockResolvedValue(reply({}, 401));
    await expect(refreshEmail("token", false)).rejects.toThrow("UNAUTHORIZED");
  });
});
