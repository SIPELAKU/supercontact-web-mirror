import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shortDistance } from "./shortDistance";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("shortDistance", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T05:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const ago = (ms: number) => new Date(Date.now() - ms);

  it.each([
    [10_000, "now", "baru saja"],
    [MINUTE, "1 m", "1 menit"],
    [5 * MINUTE, "5 m", "5 menit"],
    [HOUR, "1 h", "1 jam"],
    [3 * HOUR, "3 h", "3 jam"],
    [DAY, "1 d", "1 hari"],
    [14 * DAY, "14 d", "14 hari"],
    [31 * DAY, "1 month", "1 bulan"],
    [90 * DAY, "3 months", "3 bulan"],
  ])("writes %d ms ago as %s / %s", (ms, en, id) => {
    expect(shortDistance(ago(ms), "en")).toBe(en);
    expect(shortDistance(ago(ms), "id")).toBe(id);
  });
});
