import { describe, expect, it } from "vitest";
import { MIN_WHITE_CONTRAST, contrastWithWhite, isHexColor, readableGradientEnd } from "./widgetColors";

describe("isHexColor", () => {
  it("takes #RRGGBB in either case, like the BE", () => {
    expect(isHexColor("#5BC557")).toBe(true);
    expect(isHexColor("#5bc557")).toBe(true);
  });

  it("refuses anything else", () => {
    for (const v of ["red", "#5BC", "#5BC557FF", "5BC557", "linear-gradient(red, blue)", "", null, undefined]) {
      expect(isHexColor(v)).toBe(false);
    }
  });
});

describe("readableGradientEnd", () => {
  it("keeps a colour white text already reads well on", () => {
    expect(readableGradientEnd("#1F7A43")).toBe("#1F7A43");
    expect(readableGradientEnd("#5479ee")).toBe("#5479EE");
  });

  it("darkens a light colour (the logo green) just enough", () => {
    const end = readableGradientEnd("#5BC557");
    expect(contrastWithWhite("#5BC557")).toBeLessThan(MIN_WHITE_CONTRAST);
    expect(contrastWithWhite(end)).toBeGreaterThanOrEqual(MIN_WHITE_CONTRAST);
    // Still the same green, only darker.
    expect(end).not.toBe("#5BC557");
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(end.slice(i, i + 2), 16));
    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
  });

  it("handles white and yellow", () => {
    expect(contrastWithWhite(readableGradientEnd("#FFFFFF"))).toBeGreaterThanOrEqual(MIN_WHITE_CONTRAST);
    expect(contrastWithWhite(readableGradientEnd("#FFE600"))).toBeGreaterThanOrEqual(MIN_WHITE_CONTRAST);
  });
});
