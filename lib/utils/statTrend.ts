// lib/utils/statTrend.ts
//
// The change under a stat card (CardStatistik). The API's growth trend is
// "up", "down" or "flat"; flat (0%) is neither a rise nor a fall.

/** Which way the figure moved: "positive" = a rise, "negative" = a fall. */
export type StatTrend = "positive" | "negative" | "neutral";

export function statTrend(apiTrend: string | null | undefined): StatTrend {
  if (apiTrend === "up") return "positive";
  if (apiTrend === "down") return "negative";
  return "neutral";
}

/** "+" for a rise, "-" for a fall, nothing for no change. */
export function statTrendSign(trend: StatTrend): string {
  return trend === "positive" ? "+" : trend === "negative" ? "-" : "";
}

/** Whether the change is good news (green), bad news (red) or none (grey).
 *  A rise is good, unless less is better, such as a resolution time: then a
 *  rise is bad. The sign still follows the direction, so a longer
 *  resolution time reads "+12%" in red, not "-12%". */
export type StatTone = "good" | "bad" | "none";

export function statTrendTone(trend: StatTrend, lowerIsBetter = false): StatTone {
  if (trend === "neutral") return "none";
  return (trend === "positive") !== lowerIsBetter ? "good" : "bad";
}
