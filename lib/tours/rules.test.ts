import { describe, expect, it } from "vitest";
import type { PageTourEvent, PageTourStatus } from "@/lib/api/page-tours";
import { afterEvent, finalStatus, shouldAutoShow } from "./rules";

const NOW = Date.parse("2026-12-21T03:00:00Z");
const HOUR = 60 * 60 * 1000;
const status = (changes: Partial<PageTourStatus> = {}): PageTourStatus => ({
  tour_key: "sales.products",
  version: 2,
  status: "seen",
  shown_count: 1,
  last_shown_at: new Date(NOW - 48 * HOUR).toISOString(),
  ...changes,
});
const hoursAgo = (hours: number) => ({ last_shown_at: new Date(NOW - hours * HOUR).toISOString() });

describe("shouldAutoShow", () => {
  it("opens for who has never seen it", () => {
    expect(shouldAutoShow(undefined, 1, NOW)).toBe(true);
  });

  it("does not open again once finished or refused", () => {
    expect(shouldAutoShow(status({ status: "completed" }), 2, NOW)).toBe(false);
    expect(shouldAutoShow(status({ status: "dismissed" }), 2, NOW)).toBe(false);
  });

  it("waits a day after it was closed", () => {
    expect(shouldAutoShow(status(hoursAgo(23)), 2, NOW)).toBe(false);
    expect(shouldAutoShow(status(hoursAgo(24)), 2, NOW)).toBe(true);
  });

  it("stops after three times, however long ago", () => {
    expect(shouldAutoShow(status({ shown_count: 2 }), 2, NOW)).toBe(true);
    expect(shouldAutoShow(status({ shown_count: 3, ...hoursAgo(9999) }), 2, NOW)).toBe(false);
  });

  it("opens a newer version for everyone except who refused it", () => {
    expect(shouldAutoShow(status({ status: "completed" }), 3, NOW)).toBe(true);
    expect(shouldAutoShow(status({ shown_count: 3, ...hoursAgo(1) }), 3, NOW)).toBe(true);
    expect(shouldAutoShow(status({ status: "dismissed" }), 3, NOW)).toBe(false);
  });

  it("does not open a version older than the user has seen", () => {
    expect(shouldAutoShow(status(), 1, NOW)).toBe(false);
  });
});

it("finalStatus tells why a guide will not open again", () => {
  expect(finalStatus(status({ shown_count: 2 }))).toBeNull();
  expect(finalStatus(status({ shown_count: 3 }))).toBe("limit");
  expect(finalStatus(status({ status: "completed" }))).toBe("completed");
  expect(finalStatus(status({ status: "dismissed", shown_count: 3 }))).toBe("dismissed");
});

// The table the API follows (TASK_2026_12_21_BE.md, section 4).
describe("afterEvent", () => {
  const run = (current: PageTourStatus | undefined, event: PageTourEvent, version = 2) => {
    const next = afterEvent(current, event, { key: "sales.products", version }, NOW);
    return [next.status, next.version, next.shown_count, next.last_shown_at === new Date(NOW).toISOString()];
  };
  const completed = status({ status: "completed", shown_count: 2 });
  const dismissed = status({ status: "dismissed", shown_count: 2 });

  it.each([
    ["shown, first time", undefined, "shown", 2, ["seen", 2, 1, true]],
    ["completed, first time", undefined, "completed", 2, ["completed", 2, 1, true]],
    ["dismissed, first time", undefined, "dismissed", 2, ["dismissed", 2, 1, true]],
    ["shown again", status(), "shown", 2, ["seen", 2, 2, true]],
    ["shown, newer", status({ shown_count: 3 }), "shown", 3, ["seen", 3, 1, true]],
    ["shown, older", status(), "shown", 1, ["seen", 2, 1, false]],
    ["completed", status(), "completed", 2, ["completed", 2, 1, false]],
    ["completed, older", status(), "completed", 1, ["seen", 2, 1, false]],
    ["dismissed", status(), "dismissed", 2, ["dismissed", 2, 1, false]],
    ["dismissed, older", status(), "dismissed", 1, ["dismissed", 2, 1, false]],
    ["completed -> shown", completed, "shown", 2, ["completed", 2, 2, false]],
    ["completed -> shown, newer", completed, "shown", 3, ["seen", 3, 1, true]],
    ["completed -> completed, newer", completed, "completed", 3, ["completed", 3, 2, false]],
    ["completed -> dismissed", completed, "dismissed", 2, ["dismissed", 2, 2, false]],
    ["dismissed -> shown, newer", dismissed, "shown", 3, ["dismissed", 2, 2, false]],
    ["dismissed -> completed", dismissed, "completed", 3, ["dismissed", 2, 2, false]],
  ] as const)("%s", (_, current, event, version, expected) => {
    expect(run(current, event, version)).toEqual(expected);
  });
});
