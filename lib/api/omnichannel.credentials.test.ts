import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { updateAccountCredentials } from "./omnichannel";

const reply = (body: unknown, status = 200) =>
  ({ ok: status < 300, status, json: async () => body }) as unknown as Response;

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue(reply({ success: true, data: { id: "acc-1" } }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("replacing the token of a connected account", () => {
  it("puts the new token on the same account", async () => {
    const account = await updateAccountCredentials("token", "acc-1", { twilio_auth_token: "new" });
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url).endsWith("/omnichannels/accounts/acc-1/credentials")).toBe(true);
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body)).toEqual({ twilio_auth_token: "new" });
    expect(options.headers.Authorization).toBe("Bearer token");
    expect(account.id).toBe("acc-1");
  });

  it.each([400, 403, 404, 422, 500])("passes the API's own message on a %i", async (status) => {
    const refused = { success: false, error: { code: "TWILIO_AUTH_FAILED", message: "Twilio rejected it" } };
    fetchMock.mockResolvedValue(reply(refused, status));
    await expect(updateAccountCredentials("token", "acc-1", {})).rejects.toEqual(refused);
  });

  it("treats a 401 as an expired login", async () => {
    fetchMock.mockResolvedValue(reply({}, 401));
    await expect(updateAccountCredentials("token", "acc-1", {})).rejects.toThrow("UNAUTHORIZED");
  });
});
