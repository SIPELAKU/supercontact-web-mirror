import { beforeEach, describe, expect, it } from "vitest";
import type { PageTourStatus } from "@/lib/api/page-tours";
import { copyFromServer, isFinal, readChoice, saveChoice } from "./savedChoice";

const KEY = "sales.products";
let saved: Map<string, string>;
let store: Pick<Storage, "getItem" | "setItem">;

beforeEach(() => {
  saved = new Map();
  store = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => void saved.set(key, value) };
});

const server = (changes: Partial<PageTourStatus> = {}): PageTourStatus => ({
  tour_key: KEY,
  version: 1,
  status: "seen",
  shown_count: 1,
  last_shown_at: "2026-12-21T03:00:00Z",
  ...changes,
});

describe("the choice kept in the browser", () => {
  it("is per user and per page", () => {
    saveChoice(store, "rina", KEY, { status: "dismissed", version: 1, sent: true });
    saveChoice(store, "rina", "sales.pipeline", { status: "completed", version: 2, sent: false });
    expect(readChoice(store, "rina", KEY)).toEqual({ status: "dismissed", version: 1, sent: true });
    expect(readChoice(store, "rina", "sales.pipeline")).toEqual({ status: "completed", version: 2, sent: false });
    expect(readChoice(store, "budi", KEY)).toBeNull();
  });

  it("is ignored when unreadable, and a blocked storage does no harm", () => {
    for (const broken of ["{", "null", "[]", '{"sales.products":{"status":"seen","version":1}}', '{"sales.products":7}']) {
      saved.set("smartsales.page-tours.rina", broken);
      expect(readChoice(store, "rina", KEY), broken).toBeNull();
    }
    const fail = () => {
      throw new Error("blocked");
    };
    const blocked = { getItem: fail, setItem: fail };
    expect(readChoice(blocked, "rina", KEY)).toBeNull();
    expect(() => saveChoice(blocked, "rina", KEY, { status: "completed", version: 1, sent: true })).not.toThrow();
    expect(readChoice(null, "rina", KEY)).toBeNull();
  });

  it("holds for a newer guide only when it was refused", () => {
    expect(isFinal(null, 1)).toBe(false);
    expect(isFinal({ status: "completed", version: 1, sent: true }, 1)).toBe(true);
    expect(isFinal({ status: "completed", version: 1, sent: true }, 2)).toBe(false);
    expect(isFinal({ status: "limit", version: 1, sent: true }, 2)).toBe(false);
    expect(isFinal({ status: "dismissed", version: 1, sent: true }, 2)).toBe(true);
  });
});

describe("copyFromServer", () => {
  it("keeps only final statuses, and no count or time", () => {
    copyFromServer(store, "rina", server({ shown_count: 2 }));
    expect(saved.size).toBe(0);
    copyFromServer(store, "rina", server({ shown_count: 3 }));
    expect(readChoice(store, "rina", KEY)).toEqual({ status: "limit", version: 1, sent: true });
    copyFromServer(store, "rina", server({ status: "completed", shown_count: 3 }));
    expect(JSON.parse(saved.get("smartsales.page-tours.rina")!)).toEqual({
      [KEY]: { status: "completed", version: 1, sent: true },
    });
  });

  it("marks a choice as sent once the server has it", () => {
    saveChoice(store, "rina", KEY, { status: "dismissed", version: 1, sent: false });
    copyFromServer(store, "rina", server({ status: "dismissed" }), "dismissed");
    expect(readChoice(store, "rina", KEY)).toEqual({ status: "dismissed", version: 1, sent: true });
  });

  it("does not lose a choice the server has not received", () => {
    saveChoice(store, "rina", KEY, { status: "dismissed", version: 1, sent: false });
    // The third "shown" answered after the user refused the guide, then a load.
    copyFromServer(store, "rina", server({ shown_count: 3 }), "shown");
    copyFromServer(store, "rina", server({ status: "completed" }));
    expect(readChoice(store, "rina", KEY)).toEqual({ status: "dismissed", version: 1, sent: false });
  });

  it("follows the server when another device refused the guide first", () => {
    saveChoice(store, "rina", KEY, { status: "completed", version: 1, sent: false });
    copyFromServer(store, "rina", server({ status: "dismissed" }), "completed");
    expect(readChoice(store, "rina", KEY)).toEqual({ status: "dismissed", version: 1, sent: true });
  });

  it("does not send a choice for an old version for ever", () => {
    saveChoice(store, "rina", KEY, { status: "completed", version: 1, sent: false });
    copyFromServer(store, "rina", server({ version: 2 }), "completed");
    expect(readChoice(store, "rina", KEY)).toEqual({ status: "completed", version: 1, sent: true });
  });
});
