import { useEffect, useState } from "react";

/** The time now, moving on by itself once: the moment `expiresAt` passes. */
export function useExpiryClock(expiresAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setTimeout(() => setNow(expiresAt), Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [expiresAt]);
  return now;
}
