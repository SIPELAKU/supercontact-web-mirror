// lib/utils/statTrend.ts
//
// The change under a stat card (CardStatistik). The API's growth trend is
// "up", "down" or "flat"; flat (0%) is neither a rise nor a fall.

export type StatTrend = "positive" | "negative" | "neutral";

export function statTrend(apiTrend: string | null | undefined): StatTrend {
  if (apiTrend === "up") return "positive";
  if (apiTrend === "down") return "negative";
  return "neutral";
}

/** The same for a figure where less is better, such as a resolution time:
 *  a rise is bad (red), a fall is good (green). */
export function statTrendLowerIsBetter(apiTrend: string | null | undefined): StatTrend {
  if (apiTrend === "up") return "negative";
  if (apiTrend === "down") return "positive";
  return "neutral";
}

/** "+" for a rise, "-" for a fall, nothing for no change. */
export function statTrendSign(trend: StatTrend): string {
  return trend === "positive" ? "+" : trend === "negative" ? "-" : "";
}
