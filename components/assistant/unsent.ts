"use client";

import { createContext, useContext, useState } from "react";

/**
 * What the user typed or picked but has not sent. The panel is gone while it is
 * closed, so this lives in the widget, which stays.
 */
export const UnsentContext = createContext<Map<string, unknown>>(new Map());

/** useState that is still there when the panel opens again. */
export function useUnsent<T>(key: string, initial: () => T): [T, (next: T) => void] {
  const unsent = useContext(UnsentContext);
  const [value, setValue] = useState<T>(() => (unsent.has(key) ? (unsent.get(key) as T) : initial()));
  const change = (next: T) => {
    unsent.set(key, next);
    setValue(next);
  };
  return [value, change];
}
