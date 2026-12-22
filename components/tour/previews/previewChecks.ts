import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { LanguageProvider } from "@/lib/context/LanguageContext";

/** The guides in `t.tour` that have steps, such as "products". */
type GuideName = "products" | "leads" | "pipeline" | "quotations" | "quotationApprovals" | "smartCapture" | "contacts";

const render = (Preview: React.ComponentType) =>
  renderToStaticMarkup(React.createElement(LanguageProvider, null, React.createElement(Preview)));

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
    const html = render(Preview!);
    expect(html.length).toBeGreaterThan(200);
    expect(html).not.toMatch(/<(button|input|select|a)\b|tabindex/i);
  });
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&#x27;": "'", "&quot;": '"', "&lt;": "<", "&gt;": ">" };

/** Every text in the dictionaries, and the parts around a {placeholder} that a picture shows as a bar. */
const APP_WORDS = new Set<string>();
JSON.stringify(DICTIONARIES, (_, value) => {
  if (typeof value === "string") [value, ...value.split(/\{\w+\}/)].forEach((text) => APP_WORDS.add(text.trim()));
  return value;
});

/** A small number is a count ("3 variants"), not data. */
const isAppText = (text: string) => APP_WORDS.has(text) || APP_WORDS.has(text.replace(/^\d{1,2}(?= )/, "{count}"));

/**
 * For the pictures of the user's own records: they may show the app's words
 * (labels, statuses, buttons) but no name, phone number or price, not even an
 * invented one. Users took those for real data.
 */
export function checkNoRecordData(previews: Partial<Record<string, React.ComponentType>>, ids: string[]) {
  it.each(ids)("show no data of a record (%s)", (id) => {
    const texts = render(previews[id]!)
      .split(/<[^>]*>/)
      .map((text) => text.replace(/&[#\w]+;/g, (entity) => ENTITIES[entity] ?? entity).trim())
      .filter(Boolean);
    expect(texts).not.toEqual([]);
    expect(texts.filter((text) => !isAppText(text))).toEqual([]);
  });
}
