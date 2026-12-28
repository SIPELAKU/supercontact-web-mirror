import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchOmnichannelContacts } from "./omnichannel";

const reply = (body: unknown, status = 200) =>
  ({ ok: status < 300, status, json: async () => body }) as unknown as Response;

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue(reply({ success: true, data: { contacts: [], total: 0, page: 1, limit: 50 } }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const askedFor = () => new URL(String(fetchMock.mock.calls[0][0]), "http://localhost").searchParams;

// GET /omnichannels/inbox/contacts (API 1.195.0): `cursor` is the previous
// answer's next_cursor; the first contacts are asked without one.
describe("asking for the Omnichannel contacts", () => {
  it("asks the first 50 without a cursor", async () => {
    await fetchOmnichannelContacts("token", undefined, undefined, undefined, undefined, undefined, undefined, { limit: 50 });
    const params = askedFor();
    expect(params.get("limit")).toBe("50");
    expect(params.has("cursor")).toBe(false);
  });

  it("asks the next ones with the cursor and the same filters", async () => {
    await fetchOmnichannelContacts("token", "Budi", "sms", 7, undefined, undefined, undefined, {
      limit: 50,
      cursor: "eyJmIjoiYWJjIn0",
    });
    const params = askedFor();
    expect(params.get("cursor")).toBe("eyJmIjoiYWJjIn0");
    expect(params.get("q")).toBe("Budi");
    expect(params.get("channel_type")).toBe("sms");
    expect(params.get("active_within_days")).toBe("7");
  });

  it("never sends an empty cursor, which the API refuses", async () => {
    await fetchOmnichannelContacts("token", undefined, undefined, undefined, undefined, undefined, undefined, {
      limit: 50,
      cursor: "",
    });
    expect(askedFor().has("cursor")).toBe(false);
  });

  it("asks as before when no paging is given", async () => {
    await fetchOmnichannelContacts("token", "Budi");
    const params = askedFor();
    expect(params.has("limit")).toBe(false);
    expect(params.has("cursor")).toBe(false);
    expect(params.get("q")).toBe("Budi");
  });

  it("hands over next_cursor, and fails with the API's own error for a refused cursor", async () => {
    fetchMock.mockResolvedValue(
      reply({ success: true, data: { contacts: [], total: 120, page: 1, limit: 50, next_cursor: "next" } }),
    );
    await expect(fetchOmnichannelContacts("token")).resolves.toMatchObject({ next_cursor: "next" });

    const refused = { success: false, data: null, error: { code: "VALIDATION_ERROR", details: { field: "cursor" } } };
    fetchMock.mockResolvedValue(reply(refused, 400));
    await expect(fetchOmnichannelContacts("token", undefined, undefined, undefined, undefined, undefined, undefined, { cursor: "x" })).rejects.toEqual(refused);
  });
});
