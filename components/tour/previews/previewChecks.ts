import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { LanguageProvider } from "@/lib/context/LanguageContext";

/** The guides in `t.tour` that have steps, such as "products". */
type GuideName = "products" | "leads";

/**
 * The checks every page's pictures need, for a test file to call inside its
 * `describe`: a caption above each picture, in both languages, and nothing in
 * a picture that can be clicked or reached with Tab.
 */
export function checkPreviews(guide: GuideName, previews: Partial<Record<string, React.ComponentType>>) {
  it.each(["id", "en"] as const)("each have a caption (%s)", (language) => {
    const steps = Object.entries(DICTIONARIES[language].tour[guide]);
    const captioned = steps.filter(([, step]) => "preview" in step).map(([id]) => id);
    expect(captioned.sort()).toEqual(Object.keys(previews).sort());
  });

  it.each(Object.entries(previews))("have nothing to click or focus (%s)", (_, Preview) => {
    const html = renderToStaticMarkup(React.createElement(LanguageProvider, null, React.createElement(Preview!)));
    expect(html.length).toBeGreaterThan(200);
    expect(html).not.toMatch(/<(button|input|select|a)\b|tabindex/i);
  });
}
