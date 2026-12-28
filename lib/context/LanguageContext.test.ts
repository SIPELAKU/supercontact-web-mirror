import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// LanguageProvider without a DOM: its hooks are replaced by a small copy that
// keeps React's order. One frame = the provider renders, then the page below
// it renders and reads `strings` (as the login page does), then the effects
// of that render run in the order they are written. A state change from an
// effect or a click means another frame.
//
// The bug this pins (2026-12-22): with "en" saved, an effect of the first
// frame put `strings` back to Indonesian after the saved choice was applied,
// so the login page said "Selamat datang kembali" until a keystroke made it
// render again and read "Welcome back".
//
// And the one after it (2026-12-28): every page sits in a Suspense boundary
// (app/loading.tsx), which React hydrates AFTER the provider's effect applied
// the saved choice. The effect wrote "en" into `strings`, so the login page
// hydrated in English over its Indonesian server HTML: "Text content does not
// match server-rendered HTML".

const hooks = vi.hoisted(() => {
  type Cleanup = void | (() => void);
  type Effect = { deps: unknown[]; run?: () => Cleanup; cleanup?: Cleanup };
  let states: unknown[] = [];
  let callbacks: { fn: unknown; deps: unknown[] }[] = [];
  let effects: Effect[] = [];
  let cursor = { state: 0, callback: 0, effect: 0 };
  let changed = false;
  let context: unknown = undefined;
  const sameDeps = (a: unknown[], b: unknown[]) =>
    a.length === b.length && a.every((value, i) => Object.is(value, b[i]));

  return {
    reset() {
      states = [];
      callbacks = [];
      effects = [];
      changed = false;
    },
    beginRender() {
      cursor = { state: 0, callback: 0, effect: 0 };
      changed = false;
    },
    get changed() {
      return changed;
    },
    /** What useContext answers: the value the rendering part sees. */
    setContext(value: unknown) {
      context = value;
    },
    useContext() {
      return context;
    },
    useState<T>(initial: T) {
      const i = cursor.state++;
      if (!(i in states)) states[i] = initial;
      const set = (next: T) => {
        if (Object.is(states[i], next)) return;
        states[i] = next;
        changed = true;
      };
      return [states[i] as T, set] as const;
    },
    useCallback<T>(fn: T, deps: unknown[]): T {
      const i = cursor.callback++;
      const prev = callbacks[i];
      if (prev && sameDeps(prev.deps, deps)) return prev.fn as T;
      callbacks[i] = { fn, deps };
      return fn;
    },
    useEffect(run: () => Cleanup, deps: unknown[]) {
      const i = cursor.effect++;
      const prev = effects[i];
      if (prev && sameDeps(prev.deps, deps)) return;
      effects[i] = { deps, run, cleanup: prev?.cleanup };
    },
    runEffects() {
      for (const effect of effects) {
        if (!effect.run) continue;
        if (typeof effect.cleanup === "function") effect.cleanup();
        effect.cleanup = effect.run();
        effect.run = undefined;
      }
    },
  };
});

const flags = vi.hoisted(() => ({ switchHidden: false }));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  const patched = {
    ...actual,
    useState: hooks.useState,
    useCallback: hooks.useCallback,
    useEffect: hooks.useEffect,
    useContext: hooks.useContext,
  };
  return { ...patched, default: patched };
});
vi.mock("@/lib/config/featureFlags", () => ({
  isFeatureHidden: () => flags.switchHidden,
}));
vi.mock("@/lib/utils/errorHandler", () => ({ setErrorLanguage: () => {} }));

import { LanguageProvider, useLanguage } from "./LanguageContext";
import { strings } from "@/lib/utils/strings";
import { LANGUAGE_STORAGE_KEY, type Language } from "@/lib/constants/i18n/settings";

type ContextValue = { language: Language; setLanguage: (lang: Language) => void };
type Frame = { language: Language; title: string };

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

let storage = memoryStorage();
let storageListeners: ((event: { key: string; newValue: string | null }) => void)[] = [];
const html = { lang: "" };

function mount() {
  hooks.reset();
  const frames: Frame[] = [];
  let value!: ContextValue;

  const frame = () => {
    hooks.beginRender();
    const element = LanguageProvider({ children: null }) as unknown as { props: { value: ContextValue } };
    value = element.props.value;
    // The page below the provider renders after it, reading `strings`.
    frames.push({ language: value.language, title: strings.auth_login_title });
    hooks.runEffects();
  };
  const settle = () => {
    for (let i = 0; hooks.changed && i < 10; i++) frame();
  };

  frame();
  settle();
  return {
    frames,
    get value() {
      return value;
    },
    get last() {
      return frames[frames.length - 1];
    },
    act(fn: () => void) {
      fn();
      settle();
    },
  };
}

beforeEach(() => {
  flags.switchHidden = false;
  storage = memoryStorage();
  storageListeners = [];
  html.lang = "";
  strings.setLanguage("id");
  vi.stubGlobal("window", {
    localStorage: storage,
    addEventListener: (_: string, listener: (typeof storageListeners)[number]) => storageListeners.push(listener),
    removeEventListener: (_: string, listener: (typeof storageListeners)[number]) => {
      storageListeners = storageListeners.filter((l) => l !== listener);
    },
  });
  vi.stubGlobal("document", { documentElement: html });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LanguageProvider and the public pages' `strings`", () => {
  it("shows a saved English choice once it is read, without waiting for a keystroke", () => {
    storage.data[LANGUAGE_STORAGE_KEY] = "en";
    const page = mount();

    expect(page.last).toEqual({ language: "en", title: "Welcome back" });
    expect(html.lang).toBe("en");
  });

  it("never lets the page read a different language than the provider holds", () => {
    storage.data[LANGUAGE_STORAGE_KEY] = "en";
    const page = mount();
    page.act(() => page.value.setLanguage("id"));
    page.act(() => page.value.setLanguage("en"));

    for (const frame of page.frames) {
      expect(frame.title).toBe(frame.language === "en" ? "Welcome back" : "Selamat datang kembali");
    }
  });

  it("starts in Indonesian when nothing is saved", () => {
    const page = mount();

    expect(page.frames).toEqual([{ language: "id", title: "Selamat datang kembali" }]);
    expect(html.lang).toBe("id");
  });

  it("switches and saves the choice made with the ID/EN button", () => {
    const page = mount();
    page.act(() => page.value.setLanguage("en"));

    expect(page.last).toEqual({ language: "en", title: "Welcome back" });
    expect(storage.data[LANGUAGE_STORAGE_KEY]).toBe("en");
    expect(html.lang).toBe("en");
  });

  it("follows a choice made in another tab", () => {
    const page = mount();
    page.act(() => storageListeners.forEach((listener) => listener({ key: LANGUAGE_STORAGE_KEY, newValue: "en" })));

    expect(page.last).toEqual({ language: "en", title: "Welcome back" });
  });

  it("does not write the saved choice into `strings` from the effect", () => {
    storage.data[LANGUAGE_STORAGE_KEY] = "en";
    hooks.reset();
    hooks.beginRender();
    LanguageProvider({ children: null });
    hooks.runEffects();

    // Only the next render may change it: a part React has not hydrated yet
    // must not see English before its own render.
    expect(strings.auth_login_title).toBe("Selamat datang kembali");
    expect(hooks.changed).toBe(true);
  });

  it("lets a page part hydrated after the saved choice draw the language of its server HTML", () => {
    storage.data[LANGUAGE_STORAGE_KEY] = "en";
    hooks.reset();
    hooks.beginRender();
    const serverValue = (LanguageProvider({ children: null }) as unknown as { props: { value: ContextValue } }).props.value;
    hooks.runEffects();
    // The provider renders again in English (a render React may interrupt to
    // hydrate the boundary first), which sets `strings` to English.
    hooks.beginRender();
    const newValue = (LanguageProvider({ children: null }) as unknown as { props: { value: ContextValue } }).props.value;
    expect(serverValue.language).toBe("id");
    expect(newValue.language).toBe("en");

    // The boundary hydrates with the value its server HTML was drawn with.
    hooks.setContext(serverValue);
    useLanguage();
    expect(strings.auth_login_title).toBe("Selamat datang kembali");

    // Then it renders again with the new value.
    hooks.setContext(newValue);
    useLanguage();
    expect(strings.auth_login_title).toBe("Welcome back");
  });

  it("ignores the saved choice while the switch is hidden, as on PROD", () => {
    flags.switchHidden = true;
    storage.data[LANGUAGE_STORAGE_KEY] = "en";
    const page = mount();

    expect(page.frames).toEqual([{ language: "id", title: "Selamat datang kembali" }]);

    // The Navbar's ID/EN button still works there, but the choice is not saved.
    delete storage.data[LANGUAGE_STORAGE_KEY];
    page.act(() => page.value.setLanguage("en"));
    expect(page.last).toEqual({ language: "en", title: "Welcome back" });
    expect(storage.data[LANGUAGE_STORAGE_KEY]).toBeUndefined();
  });
});
