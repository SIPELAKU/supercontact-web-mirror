"use client";

import { useEffect } from "react";
import { useAuth } from "@/lib/context/AuthContext";
import { sendPresenceHeartbeat } from "@/lib/api/agents";

/** BE counts an agent as present while the last ping is under 180 s old. */
export const PRESENCE_HEARTBEAT_MS = 60_000;

/**
 * Tells the BE the agent still has the dashboard open: one ping right away,
 * then every 60 s, on every dashboard page (not only Workspace, or an agent
 * working in Tickets or Contacts would read as offline).
 *
 * - Keeps running in a hidden tab: browsers slow timers there to about once a
 *   minute, still inside the BE's 3-minute window.
 * - Stops on logout (`enabled` turns false or the token goes away).
 * - A failed ping is ignored, no toast. A 403 means this user cannot use
 *   omnichannel after all, so the pings stop until the next page load.
 * - Several tabs may ping at once; the BE keeps only the latest time.
 */
export function usePresenceHeartbeat(enabled: boolean) {
  const { token } = useAuth();

  useEffect(() => {
    if (!enabled || !token) return;
    let timer: number | undefined;
    let stopped = false;

    const ping = async () => {
      const status = await sendPresenceHeartbeat(token);
      if (status === 403 && !stopped) {
        stopped = true;
        window.clearInterval(timer);
      }
    };

    void ping();
    timer = window.setInterval(() => void ping(), PRESENCE_HEARTBEAT_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [enabled, token]);
}
