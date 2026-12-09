import { describe, expect, it } from "vitest";
import { format } from "date-fns";
import { dateFnsLocale } from "./dateFnsLocale";

describe("dateFnsLocale (date picker and calendar)", () => {
  const day = new Date(2026, 11, 7);

  it("writes the picked date in the chosen language", () => {
    expect(format(day, "dd MMM yyyy", { locale: dateFnsLocale("id") })).toBe("07 Des 2026");
    expect(format(day, "dd MMM yyyy", { locale: dateFnsLocale("en") })).toBe("07 Dec 2026");
  });

  it("English is what the app showed before (date-fns default)", () => {
    expect(format(day, "dd MMM yyyy", { locale: dateFnsLocale("en") })).toBe(format(day, "dd MMM yyyy"));
  });

  it("calendar month and weekday names", () => {
    expect(format(day, "LLLL", { locale: dateFnsLocale("id") })).toBe("Desember");
    expect(format(day, "EEEEEE", { locale: dateFnsLocale("id") })).toBe("Sen"); // 7 Dec 2026 is a Monday
    expect(format(day, "LLLL", { locale: dateFnsLocale("en") })).toBe("December");
  });
});
