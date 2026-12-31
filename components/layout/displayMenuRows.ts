import type { Language } from "@/lib/constants/i18n/settings";

/** What the Topbar's theme-and-language menu holds. */
export interface DisplayMenuRows {
  theme: boolean;
  language: boolean;
}

/**
 * The rows of the menu: the Light/Dark switch unless its flag hides it or the
 * page has no dark colours yet, the ID/EN choice unless its flag hides it.
 * With neither, the menu's button is not shown at all.
 */
export function displayMenuRows(state: { themeHidden: boolean; languageHidden: boolean; darkReadyPage: boolean }): DisplayMenuRows {
  return {
    theme: !state.themeHidden && state.darkReadyPage,
    language: !state.languageHidden,
  };
}

/** Which text names the button: both rows, or the only one there is. */
export function displayMenuLabelKey(rows: DisplayMenuRows): "displayMenu" | "theme" | "language" {
  if (rows.theme && rows.language) return "displayMenu";
  return rows.theme ? "theme" : "language";
}

/** The language buttons, left to right: the app's own language first. */
export const DISPLAY_MENU_LANGUAGES: readonly Language[] = ["id", "en"];
