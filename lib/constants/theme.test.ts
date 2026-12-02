import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { DARK_TOKENS, darkChip, darkTint, pastelChipSx, pastelTileSx, themed } from "./theme";

describe("dark colour tokens", () => {
  it("app/globals.css defines every --dk-* token with the same colour, inside .dark only", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "app", "globals.css"), "utf8");
    const darkBlock = css.match(/^\.dark \{([\s\S]*?)^\}/m)?.[1] ?? "";
    const inDark = Object.fromEntries([...darkBlock.matchAll(/--dk-([a-z-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
    expect(inDark).toEqual(DARK_TOKENS);

    // Defined anywhere else (such as :root), light mode would change too.
    const definitions = [...css.matchAll(/--dk-[a-z-]+:/g)].length;
    expect(definitions).toBe(Object.keys(DARK_TOKENS).length);
  });

  it("themed() keeps the light colour as the fallback", () => {
    expect(themed("field", "#FAFAF6")).toBe("var(--dk-field, #FAFAF6)");
    expect(themed("text", "white")).toBe("var(--dk-text, white)");
  });

  it("darkTint() mixes the colour into transparent", () => {
    expect(darkTint("#666cff")).toBe("color-mix(in srgb, #666cff 18%, transparent)");
    expect(darkTint("#EF4444", 40)).toBe("color-mix(in srgb, #EF4444 40%, transparent)");
  });
});

describe("pastelChipSx", () => {
  it("keeps the pastel in light mode and adds the dark tile for dark mode", () => {
    const sx = pastelChipSx({ backgroundColor: "#E8E4FF", color: "#6A5BF7" });
    expect(sx.backgroundColor).toBe("#E8E4FF");
    expect(sx.color).toBe("#6A5BF7");
    expect(sx[".dark &"]).toEqual(darkChip("#6A5BF7"));
  });
});

describe("pastelTileSx", () => {
  it("keeps the pastel in light mode and uses the dark surface with its hue in dark mode", () => {
    expect(pastelTileSx("#ECFDF5")).toEqual({
      bgcolor: "#ECFDF5",
      ".dark &": { bgcolor: "color-mix(in srgb, #ECFDF5 12%, var(--dk-surface))" },
    });
  });
});
