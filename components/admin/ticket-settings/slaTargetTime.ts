import { formatText } from "@/lib/utils/language";

/** An SLA target in the dictionary's units: "8h", "30m", "1h 30m". */
export function slaTargetTime(minutes: number, units: { hours: string; minutes: string }): string {
    const hours = formatText(units.hours, { n: Math.floor(minutes / 60) });
    const rest = formatText(units.minutes, { n: minutes % 60 });
    if (minutes % 60 === 0) return hours;
    return minutes < 60 ? rest : `${hours} ${rest}`;
}
