import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HIDDEN_FEATURES, isFeatureHidden } from "@/lib/config/featureFlags";
import { settingsNav } from "@/lib/config/settingsNav";
import { sidebarNav } from "@/lib/config/sidebarNav";
import { DICTIONARIES, LANGUAGE_STORAGE_KEY } from "@/lib/constants/i18n";
import {
  appLanguage,
  dateLocale,
  formatText,
  lookup,
  navLabel,
  parseLanguage,
  pluralText,
  readStoredLanguage,
  siteLanguage,
  valueLabel,
  writeStoredLanguage,
  type TextKey,
} from "./language";

function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

const blockedStore = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
};

describe("isFeatureHidden", () => {
  it("true hides; a missing or false entry shows", () => {
    expect(isFeatureHidden("languageSwitch", { languageSwitch: true })).toBe(true);
    expect(isFeatureHidden("languageSwitch", {})).toBe(false);
    expect(isFeatureHidden("languageSwitch", { languageSwitch: false })).toBe(false);
  });

  it("the language switch is hidden for now", () => {
    expect(HIDDEN_FEATURES.languageSwitch).toBe(true);
    expect(isFeatureHidden("languageSwitch")).toBe(true);
  });
});

// The root layout, and so every public page, loads these files. A value import
// of the dictionaries in one of them adds both languages to every page.
describe("the dictionaries stay out of the public pages", () => {
  it.each([
    "lib/context/LanguageContext.tsx",
    "lib/utils/language.ts",
    "lib/utils/errorHandler.ts",
    "lib/utils/contactDuplicate.ts",
    "app/error.tsx",
    "app/not-found.tsx",
    "components/ui/app-alert.tsx",
    "components/layout/ThemeSwitch.tsx",
    "components/bandingkan/ComparisonClient.tsx",
    "lib/constants/i18n/shared.ts",
  ])("%s", (file) => {
    const source = readFileSync(file, "utf8");
    expect(source).not.toMatch(/import (?!type )[^;]*from ["']@\/lib\/(constants\/i18n(\/en|\/id)?|hooks\/useT)["']/);
  });
});

describe("language choice", () => {
  it("only en and id are accepted", () => {
    expect(parseLanguage("en")).toBe("en");
    expect(parseLanguage("id")).toBe("id");
    for (const value of ["EN", "fr", "", null, undefined, 1]) expect(parseLanguage(value)).toBeNull();
  });

  it("saved and read back under the shared key", () => {
    const store = memoryStore();
    writeStoredLanguage(store, "id");
    expect(store.data[LANGUAGE_STORAGE_KEY]).toBe("id");
    expect(readStoredLanguage(store)).toBe("id");
  });

  it("nothing saved, a strange value, no storage, or blocked storage", () => {
    expect(readStoredLanguage(memoryStore())).toBeNull();
    expect(readStoredLanguage(memoryStore({ [LANGUAGE_STORAGE_KEY]: "jp" }))).toBeNull();
    expect(readStoredLanguage(null)).toBeNull();
    expect(readStoredLanguage(blockedStore)).toBeNull();
    expect(() => writeStoredLanguage(blockedStore, "en")).not.toThrow();
  });

  it("the site is Indonesian until someone picks", () => {
    expect(siteLanguage(null)).toBe("id");
    expect(siteLanguage("en")).toBe("en");
  });

  it("the app is Indonesian until someone picks, once the switch shows", () => {
    expect(appLanguage(null, false)).toBe("id");
    expect(appLanguage("id", false)).toBe("id");
    expect(appLanguage("en", false)).toBe("en");
  });

  it("the app stays English (today's text) while the switch is hidden, whatever was picked", () => {
    expect(appLanguage(null, true)).toBe("en");
    expect(appLanguage("id", true)).toBe("en");
    expect(appLanguage("en", true)).toBe("en");
  });
});

describe("lookup (texts for <T k> in server components)", () => {
  it("finds a text by its dotted key in each language", () => {
    expect(lookup(DICTIONARIES.en, "topbar.notifications")).toBe("Notifications");
    expect(lookup(DICTIONARIES.id, "topbar.notifications")).toBe("Notifikasi");
    expect(lookup(DICTIONARIES.id, "profileMenu.logout")).toBe("Keluar");
  });

  it("returns the key itself for a key that is not there", () => {
    // TextKey rules this out at compile time; the cast stands in for stale data.
    expect(lookup(DICTIONARIES.en, "topbar.missing" as TextKey)).toBe("topbar.missing");
    expect(lookup(DICTIONARIES.en, "topbar" as TextKey)).toBe("topbar");
    expect(lookup(DICTIONARIES.en, "toString.x" as TextKey)).toBe("toString.x");
  });

  it("keys are type-checked", () => {
    // @ts-expect-error a typo is a compile error
    lookup(DICTIONARIES.en, "topbar.notifikations");
    // @ts-expect-error a group is not a text
    lookup(DICTIONARIES.en, "topbar");
    // @ts-expect-error menu names go through navLabel()
    lookup(DICTIONARIES.en, "navLabels.Contacts");
    expect(true).toBe(true);
  });
});

describe("dateLocale", () => {
  it("writes dates in the chosen language", () => {
    const day = new Date(2026, 11, 7);
    const long = { day: "numeric", month: "long", year: "numeric" } as const;
    expect(day.toLocaleDateString(dateLocale("id"), long)).toBe("7 Desember 2026");
    expect(day.toLocaleDateString(dateLocale("en"), long)).toBe("December 7, 2026");
  });
});

describe("formatText", () => {
  it("fills placeholders and leaves unknown ones", () => {
    expect(formatText("Notifications, {count} unread", { count: 3 })).toBe("Notifications, 3 unread");
    expect(formatText("{a} and {b}", { a: "x" })).toBe("x and {b}");
    expect(formatText("{count}{count}", { count: 0 })).toBe("00");
    expect(formatText("no placeholders", { count: 1 })).toBe("no placeholders");
  });
});

describe("menu names", () => {
  const names = new Set<string>();
  for (const section of sidebarNav) {
    names.add(section.title);
    for (const item of section.items) {
      names.add(item.name);
      for (const child of item.children ?? []) names.add(child.name);
    }
  }
  // Prospecting only shows with the data-intel preview, so it may be absent here.
  names.add("Prospecting");
  for (const section of settingsNav) {
    names.add(section.title);
    for (const child of section.children ?? []) names.add(child.title);
  }

  it("every Sidebar and Settings name has an Indonesian label", () => {
    const missing = [...names].filter((name) => !(name in DICTIONARIES.id.navLabels));
    expect(missing).toEqual([]);
  });

  it("no English label is left over from a removed menu entry", () => {
    const unused = Object.keys(DICTIONARIES.en.navLabels).filter((name) => !names.has(name));
    expect(unused).toEqual([]);
  });

  it("no Indonesian label is left over from a removed menu entry", () => {
    const unused = Object.keys(DICTIONARIES.id.navLabels).filter((name) => !names.has(name));
    expect(unused).toEqual([]);
  });

  it("English names stay; Indonesian menu names get English; Indonesian translates", () => {
    expect(navLabel(DICTIONARIES.en, "Contacts")).toBe("Contacts");
    expect(navLabel(DICTIONARIES.en, "Tahapan Penjualan")).toBe("Sales Stages");
    expect(navLabel(DICTIONARIES.id, "Contacts")).toBe("Kontak");
    expect(navLabel(DICTIONARIES.id, "Not In The List")).toBe("Not In The List");
    expect(navLabel(DICTIONARIES.id, "toString")).toBe("toString");
  });
});

describe("dictionaries", () => {
  function keys(value: unknown, prefix = ""): string[] {
    if (typeof value !== "object" || value === null) return [prefix];
    return Object.entries(value).flatMap(([key, inner]) => keys(inner, prefix ? `${prefix}.${key}` : key));
  }

  it("Indonesian has the same keys as English and no empty text", () => {
    const { navLabels: _en, ...en } = DICTIONARIES.en;
    const { navLabels: _id, ...id } = DICTIONARIES.id;
    expect(keys(id).sort()).toEqual(keys(en).sort());
    for (const dictionary of [en, id]) {
      for (const path of keys(dictionary)) {
        const text = path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], dictionary);
        expect(typeof text === "string" && text.trim().length > 0, path).toBe(true);
      }
    }
  });

  it("placeholders match between the two languages", () => {
    const placeholders = (text: unknown) => (String(text).match(/\{\w+\}/g) ?? []).sort();
    const at = (dictionary: unknown, path: string) =>
      path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], dictionary);
    const { navLabels: _en, ...en } = DICTIONARIES.en;
    for (const path of keys(en)) {
      expect(placeholders(at(DICTIONARIES.id, path)), path).toEqual(placeholders(at(DICTIONARIES.en, path)));
    }
  });
});

describe("pluralText", () => {
  const rows = { one: "{count} row", other: "{count} rows" };

  it("picks the form by the count and groups the digits by locale", () => {
    expect(pluralText(rows, 1)).toBe("1 row");
    expect(pluralText(rows, 2_000, "en-US")).toBe("2,000 rows");
    expect(pluralText({ one: "{count} baris", other: "{count} baris" }, 2_000, "id-ID")).toBe("2.000 baris");
    expect(pluralText({ one: "Import {count} {label}", other: "Import {count} {labels}" }, 3, "en-US", {
      label: "Contact",
      labels: "Contacts",
    })).toBe("Import 3 Contacts");
  });
});

describe("valueLabel", () => {
  it("labels an API value and falls back to the value itself", () => {
    expect(valueLabel(DICTIONARIES.id.tickets.statuses, "In Progress")).toBe("Dikerjakan");
    expect(valueLabel(DICTIONARIES.en.tickets.statuses, "On-hold")).toBe("On-hold");
    expect(valueLabel(DICTIONARIES.id.tickets.statuses, "Escalated")).toBe("Escalated");
    expect(valueLabel(DICTIONARIES.id.tickets.statuses, "toString")).toBe("toString");
    expect(valueLabel(DICTIONARIES.id.tickets.statuses, null)).toBe("");
  });
});
