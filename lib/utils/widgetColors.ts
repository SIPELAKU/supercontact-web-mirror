// lib/utils/widgetColors.ts
//
// Colours of the web widget's gradient. Shared by the widget bundle (relative
// import, so no `@/` imports here) and Settings > Web Widget.
//
// The widget runs a gradient from `brand_color` to a second colour: by default
// one it derives itself; when the tenant sets `brand_gradient_color`, that one.
// White text and icons sit on top of it (header, launcher, visitor messages,
// send button), so a light second colour is darkened just enough to keep them
// readable.

const HEX = /^#[0-9a-f]{6}$/i;

/** "#RRGGBB" exactly, the only form the BE stores. */
export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

function channels(hex: string): [number, number, number] {
  const v = hex.slice(1);
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number];
}

function toHex([r, g, b]: [number, number, number]): string {
  const c = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/** WCAG relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((x) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast of white text on this colour (1 to 21). */
export function contrastWithWhite(hex: string): number {
  return 1.05 / (luminance(hex) + 0.05);
}

/** Large text and icons (WCAG AA for large text / UI parts). */
export const MIN_WHITE_CONTRAST = 3;

/**
 * The gradient's end colour as the widget paints it: the chosen colour, or,
 * when white text would be hard to read on it, the same hue darkened in small
 * steps until it reaches MIN_WHITE_CONTRAST.
 */
export function readableGradientEnd(hex: string): string {
  const base = channels(hex);
  for (let step = 0; step <= 20; step++) {
    const k = 1 - step * 0.05;
    const candidate = toHex([base[0] * k, base[1] * k, base[2] * k]);
    if (contrastWithWhite(candidate) >= MIN_WHITE_CONTRAST) return candidate;
  }
  return "#000000";
}
