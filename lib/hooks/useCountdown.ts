import { useEffect, useRef, useState } from "react";
import { intervalToDuration } from "date-fns";
import { en, type Dictionary } from "@/lib/constants/i18n/en";
import { formatText } from "@/lib/utils/language";

interface CountdownResult {
    label: string;
    isPast: boolean;
}

/** The words of the countdown: tickets.sla in the dictionary. */
export type CountdownText = Pick<Dictionary["tickets"]["sla"], "left" | "overdue" | "units">;

/** The two largest units of a duration: "2d 3h", "5m", "40s". */
export function formatDuration(ms: number, units: CountdownText["units"] = en.tickets.sla.units): string {
    const duration = intervalToDuration({ start: 0, end: Math.abs(ms) });
    const parts: string[] = [];
    if (duration.days) parts.push(formatText(units.day, { n: duration.days }));
    if (duration.hours) parts.push(formatText(units.hour, { n: duration.hours }));
    if (duration.minutes) parts.push(formatText(units.minute, { n: duration.minutes }));
    if (!parts.length) parts.push(formatText(units.second, { n: duration.seconds || 0 }));
    return parts.slice(0, 2).join(" ");
}

// Live-ticking "time until/since" label for an SLA due date - mirrors
// useChat.ts's setInterval-driven recording-timer idiom.
export function useCountdown(
    targetIso?: string | null,
    text: CountdownText = en.tickets.sla,
): CountdownResult | null {
    const [now, setNow] = useState(() => Date.now());
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (!targetIso) return;
        intervalRef.current = setInterval(() => setNow(Date.now()), 1000);
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [targetIso]);

    if (!targetIso) return null;

    const target = new Date(targetIso).getTime();
    const diff = target - now;
    const isPast = diff <= 0;

    return {
        label: formatText(isPast ? text.overdue : text.left, { time: formatDuration(diff, text.units) }),
        isPast,
    };
}
