// lib/hooks/useEndOfList.ts
"use client";

import { useEffect, useRef, type RefObject } from "react";

interface EndOfListOptions {
  // The box the list scrolls in. Give it when that box can reach past the
  // window (the Omnichannel contact list at 1366×768): its end then counts
  // when it shows in the box, even below the window's edge. Without it, the
  // end must show in the window.
  box?: RefObject<Element | null>;
  // How long before the end the next part starts loading, e.g. "300px".
  ahead?: string;
}

/**
 * Loads more of a list once its end scrolls into view. Put the returned ref
 * on an empty element after the last row. While `canLoad`, `load` runs each
 * time that element is visible, also when it already is: a short first page
 * keeps loading until the list fills its box.
 *
 * Make `canLoad` false while the list is being fetched (a page or a reload):
 * asking for the next page then would cancel the fetch that is running.
 */
export function useEndOfList<T extends Element = HTMLDivElement>(
  canLoad: boolean,
  load: () => void,
  { box, ahead = "0px" }: EndOfListOptions = {},
) {
  const end = useRef<T>(null);
  // The newest `load` without watching again on every render.
  const latestLoad = useRef(load);
  useEffect(() => {
    latestLoad.current = load;
  });

  useEffect(() => {
    if (!canLoad || !end.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) latestLoad.current();
      },
      { root: box?.current ?? null, rootMargin: `0px 0px ${ahead} 0px` },
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [canLoad, box, ahead]);

  return end;
}
