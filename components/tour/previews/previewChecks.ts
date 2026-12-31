import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { LanguageProvider } from "@/lib/context/LanguageContext";

/** The guides in `t.tour` that have steps, such as "products". */
type GuideName =
  | "products"
  | "leads"
  | "pipeline"
  | "quotations"
  | "quotationApprovals"
  | "smartCapture"
  | "contacts"
  | "waRecipients"
  | "waTemplates"
  | "waGroups"
  | "waBroadcasts"
  | "emailOverview"
  | "emailSubscribers"
  | "emailCampaigns"
  | "emailMailingLists"
  | "omnichannel"
  | "companies"
  | "dashboard"
  | "analytics"
  | "notes";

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
export function checkNoRecordData(
  previews: Partial<Record<string, React.ComponentType>>,
  ids: string[],
  /** The app's words that are not in the dictionaries: values the API sends and the page shows as they are, such as a status. */
  apiWords: readonly string[] = [],
) {
  it.each(ids)("show no data of a record (%s)", (id) => {
    const texts = render(previews[id]!)
      .split(/<[^>]*>/)
      .map((text) => text.replace(/&[#\w]+;/g, (entity) => ENTITIES[entity] ?? entity).trim())
      .filter(Boolean);
    expect(texts).not.toEqual([]);
    expect(texts.filter((text) => !isAppText(text) && !apiWords.includes(text))).toEqual([]);
  });
}

/** The code from `start` up to the next `end`, for a test that reads a page's source. */
export const between = (code: string, start: string, end: string) => {
  const from = code.indexOf(start);
  expect(from, start).toBeGreaterThan(-1);
  return code.slice(from, code.indexOf(end, from));
};

/** How a picture draws an AppButton of a bulk bar (BulkPreview), from its variantStyle and color. */
export const bulkButtonLook = (variant: string, given: string | undefined) => {
  // AppButton's colour is "primary" when none is given: the same button.
  const color = given === "primary" ? undefined : given;
  if (variant === "outline" && !color) return { look: "outline" };
  if (variant === "primary" && color === "success") return { look: "success" };
  if (variant === "primary" && !color) return {};
  if (variant === "danger" && (!color || color === "danger")) return { danger: true };
  if (variant === "soft" && color === "danger") return { danger: true, look: "soft" };
  return { unknown: `${variant} ${given}` };
};

/**
 * The buttons of a table's `renderBulkActions`, up to `end`, as `{ id, look }`:
 * the id is the last `text.bulk.x` of each, except the one shown while it works.
 */
export const bulkButtonsIn = (code: string, end: string) =>
  between(code, "renderBulkActions", end)
    .split("<AppButton")
    .slice(1)
    .map((button) => {
      const labels = Array.from(button.matchAll(/text\.bulk\.(\w+)/g), (m) => m[1]);
      return {
        // The duplicate button says "Menduplikat..." while it works.
        id: labels.filter((label) => label !== "duplicating").pop(),
        ...bulkButtonLook(button.match(/variantStyle="(\w+)"/)![1], button.match(/color="(\w+)"/)?.[1]),
      };
    });
