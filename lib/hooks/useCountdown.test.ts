import { describe, expect, it } from "vitest";
import { id } from "@/lib/constants/i18n/id";
import { formatDuration } from "./useCountdown";

const HOUR = 60 * 60 * 1000;

describe("formatDuration", () => {
  it("keeps the two largest units", () => {
    expect(formatDuration(2 * 24 * HOUR + 3 * HOUR + 5 * 60 * 1000)).toBe("2d 3h");
    expect(formatDuration(5 * 60 * 1000)).toBe("5m");
    expect(formatDuration(-40 * 1000)).toBe("40s");
  });

  it("writes the units in Indonesian", () => {
    expect(formatDuration(HOUR + 2 * 60 * 1000, id.tickets.sla.units)).toBe("1 j 2 mnt");
    expect(formatDuration(3 * 24 * HOUR, id.tickets.sla.units)).toBe("3 hr");
  });
});
