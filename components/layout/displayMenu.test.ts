import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/constants/i18n/en";
import { id } from "@/lib/constants/i18n/id";
import { LANGUAGE_OPTIONS } from "@/lib/constants/i18n/settings";
import { DISPLAY_MENU_LANGUAGES, displayMenuLabelKey, displayMenuRows } from "./displayMenuRows";

const TOPBAR = readFileSync("components/layout/Topbar.tsx", "utf8");
const MENU = readFileSync("components/layout/DisplayMenu.tsx", "utf8");

describe("the Topbar's theme-and-language menu: what it holds", () => {
  it("both rows when both switches show on a page with dark colours", () => {
    expect(displayMenuRows({ themeHidden: false, languageHidden: false, darkReadyPage: true })).toEqual({ theme: true, language: true });
  });

  it("no theme row when its flag hides it, or the page has no dark colours yet", () => {
    expect(displayMenuRows({ themeHidden: true, languageHidden: false, darkReadyPage: true })).toEqual({ theme: false, language: true });
    expect(displayMenuRows({ themeHidden: false, languageHidden: false, darkReadyPage: false })).toEqual({ theme: false, language: true });
  });

  it("no language row when its flag hides it", () => {
    expect(displayMenuRows({ themeHidden: false, languageHidden: true, darkReadyPage: true })).toEqual({ theme: true, language: false });
  });

  it("nothing at all when both are hidden: the button is not drawn", () => {
    expect(displayMenuRows({ themeHidden: true, languageHidden: true, darkReadyPage: true })).toEqual({ theme: false, language: false });
    expect(MENU).toContain("if (!rows.theme && !rows.language) return null;");
  });

  it("the button is named after what it holds", () => {
    expect(displayMenuLabelKey({ theme: true, language: true })).toBe("displayMenu");
    expect(displayMenuLabelKey({ theme: true, language: false })).toBe("theme");
    expect(displayMenuLabelKey({ theme: false, language: true })).toBe("language");
    expect(MENU).toContain("const label = t.topbar[displayMenuLabelKey(rows)];");
    expect(MENU).toContain("aria-label={label}");
  });

  it("reads the same flags and page check as the switches it replaces", () => {
    expect(MENU).toContain('themeHidden: isFeatureHidden("themeSwitch")');
    expect(MENU).toContain('languageHidden: isFeatureHidden("languageSwitch")');
    expect(MENU).toContain("darkReadyPage: isDarkReadyPath(pathname)");
  });
});

describe("the Topbar's theme-and-language menu: how it works", () => {
  it("sits in the Topbar left of the assistant, instead of the two separate buttons", () => {
    expect(TOPBAR).toContain("<DisplayMenu />");
    expect(TOPBAR).not.toMatch(/ThemeSwitch|LanguageSwitch/);
    expect(TOPBAR.indexOf("<DisplayMenu />")).toBeLessThan(TOPBAR.indexOf("<AssistantTopbarButton />"));
    expect(TOPBAR.indexOf("<AssistantTopbarButton />")).toBeLessThan(TOPBAR.indexOf("<Bell"));
  });

  it("the old ID/EN button is gone, and nothing still imports it", () => {
    expect(existsSync("components/layout/LanguageSwitch.tsx")).toBe(false);
  });

  it("a round ⌄ button like the other Topbar buttons, turned up while open", () => {
    expect(MENU).toContain("cn(TOPBAR_ICON_BUTTON,");
    expect(MENU).toContain('<ChevronDown className={cn("h-5 w-5 transition-transform", open && "rotate-180")} />');
    expect(MENU).toContain("aria-expanded={open}");
    expect(MENU).toContain('aria-haspopup="dialog"');
  });

  it("the panel opens downward, under the button's right edge", () => {
    expect(MENU).toContain('anchorOrigin={{ horizontal: "right", vertical: "bottom" }}');
    expect(MENU).toContain('transformOrigin={{ horizontal: "right", vertical: "top" }}');
    expect(MENU).toContain('maxWidth: "calc(100vw - 2rem)"');
  });

  it("Dark mode: a switch that shows and flips the current theme, the whole row clickable", () => {
    expect(MENU).toContain('const dark = mode === "dark";');
    expect(MENU).toContain('<Switch checked={dark} onChange={() => setTheme(dark ? "light" : "dark")} />');
    expect(MENU).toMatch(/<label className="[^"]*cursor-pointer[^"]*">\s*<Moon[^>]*\/>\s*<span[^>]*>\{t\.topbar\.darkMode\}<\/span>\s*<Switch/);
  });

  it("Language: ID | EN buttons, the current one pressed; pressing it again keeps it", () => {
    expect(MENU).toContain("exclusive");
    expect(MENU).toContain("value={language}");
    expect(MENU).toContain("onChange={(_, value) => value && setLanguage(value)}");
    expect(MENU).toContain("aria-labelledby={languageLabelId}");
    expect(MENU).toContain("lang={option.value}");
    expect(MENU).toContain("aria-label={option.label}");
    expect(MENU).toContain("{option.short}");
  });

  it("the language buttons are Indonesian then English, and cover every language", () => {
    expect(DISPLAY_MENU_LANGUAGES).toEqual(["id", "en"]);
    expect([...DISPLAY_MENU_LANGUAGES].sort()).toEqual(LANGUAGE_OPTIONS.map((option) => option.value).sort());
    expect(DISPLAY_MENU_LANGUAGES.map((value) => LANGUAGE_OPTIONS.find((option) => option.value === value)?.short)).toEqual(["ID", "EN"]);
  });

  it("texts in both languages", () => {
    expect([id.topbar.displayMenu, id.topbar.theme, id.topbar.darkMode, id.topbar.language]).toEqual(["Tema dan bahasa", "Tema", "Mode gelap", "Bahasa"]);
    expect([en.topbar.displayMenu, en.topbar.theme, en.topbar.darkMode, en.topbar.language]).toEqual(["Theme and language", "Theme", "Dark mode", "Language"]);
  });
});
