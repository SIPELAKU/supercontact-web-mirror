import type { FunnelPeriodData } from "@/lib/api/sales-dashboard";

/** One bar of the Sales Funnel. */
export interface FunnelBar {
  stage: string;
  count: number;
}

/** The six fixed stages' labels, for an API that sends no `stages` yet. */
export interface FixedStageLabels {
  prospect: string;
  qualified: string;
  negotiation: string;
  proposal: string;
  closedWon: string;
  closedLost: string;
}

/**
 * The funnel bars for the whole period: each stage's count summed over the
 * periods the API returned.
 *
 * The API lists the company's own stages, in their Pipeline order and with
 * their Pipeline names (not translated, like the Pipeline page). A stage
 * only some periods list (an inactive one with deals) keeps its place after
 * the stage it follows there.
 *
 * An API without `stages` still has the six fixed counts: those are shown,
 * with the translated labels, as before.
 */
export function funnelBars(periods: readonly Partial<FunnelPeriodData>[], fixed: FixedStageLabels): FunnelBar[] {
  if (!periods.some((p) => Array.isArray(p?.stages))) return fixedStageBars(periods, fixed);

  const order: string[] = [];
  const totals = new Map<string, number>();
  for (const period of periods) {
    let previous = -1;
    for (const stage of period?.stages ?? []) {
      if (!stage || typeof stage.name !== "string") continue;
      let at = order.indexOf(stage.name);
      if (at === -1) {
        at = previous + 1;
        order.splice(at, 0, stage.name);
      }
      previous = at;
      totals.set(stage.name, (totals.get(stage.name) ?? 0) + (Number(stage.count) || 0));
    }
  }
  return order.map((name) => ({ stage: name, count: totals.get(name) ?? 0 }));
}

function fixedStageBars(periods: readonly Partial<FunnelPeriodData>[], fixed: FixedStageLabels): FunnelBar[] {
  const sum = (key: "prospect" | "qualified" | "negotiation" | "proposal" | "closed_won" | "closed_lost") =>
    periods.reduce((total, p) => total + (Number(p?.[key]) || 0), 0);
  return [
    { stage: fixed.prospect, count: sum("prospect") },
    { stage: fixed.qualified, count: sum("qualified") },
    { stage: fixed.negotiation, count: sum("negotiation") },
    { stage: fixed.proposal, count: sum("proposal") },
    { stage: fixed.closedWon, count: sum("closed_won") },
    { stage: fixed.closedLost, count: sum("closed_lost") },
  ];
}
