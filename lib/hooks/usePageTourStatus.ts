"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPageTours, sendPageTourEvent, type PageTourEvent, type PageTourStatus } from "@/lib/api/page-tours";
import { useAuth } from "@/lib/context/AuthContext";
import { afterEvent, shouldAutoShow } from "@/lib/tours/rules";
import { browserStore, copyFromServer, isFinal, readChoice, saveChoice } from "@/lib/tours/savedChoice";
import type { TourDefinition } from "@/lib/tours/types";

const withStatus = (list: PageTourStatus[], status: PageTourStatus) => [
  ...list.filter((item) => item.tour_key !== status.tour_key),
  status,
];

/** What the user did with this guide before, and saving what they do now. */
export function usePageTourStatus({ key, version }: TourDefinition, enabled: boolean) {
  const { userProfile, getToken } = useAuth();
  const userId = userProfile?.id;
  const queryClient = useQueryClient();
  // With the user: the cache is kept when someone else logs in.
  const queryKey = ["page-tours", userId];

  const send = async (event: PageTourEvent, eventVersion: number) => {
    if (!userId) return;
    const status = await sendPageTourEvent(await getToken(), key, { event, version: eventVersion });
    copyFromServer(browserStore(), userId, status, event);
    queryClient.setQueryData<PageTourStatus[]>(queryKey, (list) => list && withStatus(list, status));
  };
  const latestSend = useRef(send);
  latestSend.current = send;

  // This browser first: with a final choice the server is not asked at all.
  const [checked, setChecked] = useState<{ key: string; version: number; result: "final" | "unknown" } | null>(null);
  useEffect(() => {
    if (!enabled || !userId) return;
    let hasLeft = false;
    const check = async () => {
      const choice = readChoice(browserStore(), userId, key);
      if (choice && !choice.sent && choice.status !== "limit") {
        await latestSend.current(choice.status, choice.version).catch(() => {});
      }
      const result = isFinal(readChoice(browserStore(), userId, key), version) ? "final" : "unknown";
      if (!hasLeft) setChecked({ key, version, result });
    };
    void check();
    return () => {
      hasLeft = true;
    };
  }, [enabled, userId, key, version]);
  // Only for the guide and version it was worked out for. A page that switches
  // to its full guide once its data is in (a higher version) checks again:
  // the empty guide's final choice kept the full one from opening.
  const browser = checked?.key === key && checked.version === version ? checked.result : "checking";

  const { data, isError } = useQuery({
    queryKey,
    queryFn: async () => {
      const list = await fetchPageTours(await getToken());
      if (userId) list.forEach((status) => copyFromServer(browserStore(), userId, status));
      return list;
    },
    enabled: browser === "unknown" && !!userId,
    // Once per session: `record` keeps it up to date.
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });

  /** undefined: not known yet. A failed load is a no: better none than again. */
  const autoShow =
    browser === "final" || isError
      ? false
      : data && shouldAutoShow(data.find((item) => item.tour_key === key), version, Date.now());

  const record = (event: PageTourEvent) => {
    if (!userId) return;
    if (event !== "shown") {
      const saved = readChoice(browserStore(), userId, key);
      const isKnown = saved?.status === event && saved.sent && isFinal(saved, version);
      if (isKnown || (saved?.status === "dismissed" && event === "completed")) return;
      saveChoice(browserStore(), userId, key, { status: event, version, sent: false });
    }
    // Now, not when the server answers: the user may come back to the page first.
    queryClient.setQueryData<PageTourStatus[]>(
      queryKey,
      (list) =>
        list &&
        withStatus(list, afterEvent(list.find((item) => item.tour_key === key), event, { key, version }, Date.now())),
    );
    // Not received: a choice is sent again on the next visit.
    send(event, version).catch(() => {});
  };

  return { autoShow, record };
}
