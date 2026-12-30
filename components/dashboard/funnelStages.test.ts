import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { funnelBars } from "./funnelStages";
import { id } from "@/lib/constants/i18n/id";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");
const HOME = read("components/dashboard/DashboardClient.tsx");
const API = read("lib/api/sales-dashboard.ts");

const LABELS = id.dashboard.stages;
const zero = { prospect: 0, qualified: 0, negotiation: 0, proposal: 0, closed_won: 0, closed_lost: 0 };

describe("the funnel from the company's own stages", () => {
  it("one bar per stage, in the API's order, with the Pipeline names (not translated)", () => {
    const bars = funnelBars(
      [
        {
          ...zero,
          period_start: "2026-12-01",
          stages: [
            { name: "Prospect", count: 3 },
            { name: "Demo", count: 1 },
            { name: "Closed - Won", count: 2 },
          ],
        },
      ],
      LABELS,
    );
    expect(bars).toEqual([
      { stage: "Prospect", count: 3 },
      { stage: "Demo", count: 1 },
      { stage: "Closed - Won", count: 2 },
    ]);
    expect(bars.map((b) => b.stage)).not.toContain(LABELS.prospect);
  });

  it("sums each stage over all the periods", () => {
    const bars = funnelBars(
      [
        { period_start: "2026-12-01", stages: [{ name: "Prospect", count: 3 }, { name: "Proposal", count: 1 }] },
        { period_start: "2026-12-08", stages: [{ name: "Prospect", count: 2 }, { name: "Proposal", count: 4 }] },
        { period_start: "2026-12-15", stages: [{ name: "Prospect", count: 0 }, { name: "Proposal", count: 5 }] },
      ],
      LABELS,
    );
    expect(bars).toEqual([
      { stage: "Prospect", count: 5 },
      { stage: "Proposal", count: 10 },
    ]);
  });

  it("does not add the six old counts on top: no deal is counted twice", () => {
    const bars = funnelBars(
      [{ ...zero, prospect: 4, closed_won: 1, period_start: "2026-12-01", stages: [{ name: "Prospect", count: 4 }, { name: "Closed - Won", count: 1 }] }],
      LABELS,
    );
    expect(bars).toEqual([
      { stage: "Prospect", count: 4 },
      { stage: "Closed - Won", count: 1 },
    ]);
  });

  it("a stage with no deals still gets its bar (at 0)", () => {
    const bars = funnelBars([{ period_start: "2026-12-01", stages: [{ name: "Prospect", count: 2 }, { name: "Qualified", count: 0 }] }], LABELS);
    expect(bars).toEqual([
      { stage: "Prospect", count: 2 },
      { stage: "Qualified", count: 0 },
    ]);
  });

  it("a stage only a later period lists stays after the stage it follows there", () => {
    const bars = funnelBars(
      [
        { period_start: "2026-12-01", stages: [{ name: "Prospect", count: 1 }, { name: "Proposal", count: 1 }, { name: "Closed - Won", count: 1 }] },
        {
          period_start: "2026-12-08",
          stages: [
            { name: "Prospect", count: 1 },
            { name: "Old stage", count: 2 },
            { name: "Proposal", count: 1 },
            { name: "Closed - Won", count: 0 },
          ],
        },
      ],
      LABELS,
    );
    expect(bars.map((b) => b.stage)).toEqual(["Prospect", "Old stage", "Proposal", "Closed - Won"]);
    expect(bars.find((b) => b.stage === "Old stage")?.count).toBe(2);
  });

  it("a stage a later period lists first goes first", () => {
    const bars = funnelBars(
      [
        { period_start: "2026-12-01", stages: [{ name: "Prospect", count: 1 }] },
        { period_start: "2026-12-08", stages: [{ name: "Lead", count: 2 }, { name: "Prospect", count: 1 }] },
      ],
      LABELS,
    );
    expect(bars.map((b) => b.stage)).toEqual(["Lead", "Prospect"]);
  });

  it("skips broken entries and reads a missing count as 0", () => {
    const bars = funnelBars(
      [
        {
          period_start: "2026-12-01",
          stages: [null, { name: "Prospect" }, { name: 5, count: 1 }, { name: "Proposal", count: "x" }] as never,
        },
      ],
      LABELS,
    );
    expect(bars).toEqual([
      { stage: "Prospect", count: 0 },
      { stage: "Proposal", count: 0 },
    ]);
  });
});

describe("an API without the stage list (older servers)", () => {
  it("shows the six fixed stages, translated, summed over the periods", () => {
    const bars = funnelBars(
      [
        { ...zero, prospect: 2, proposal: 1, period_start: "2026-12-01" },
        { ...zero, prospect: 1, closed_won: 3, closed_lost: 1, period_start: "2026-12-08" },
      ],
      LABELS,
    );
    expect(bars).toEqual([
      { stage: LABELS.prospect, count: 3 },
      { stage: LABELS.qualified, count: 0 },
      { stage: LABELS.negotiation, count: 0 },
      { stage: LABELS.proposal, count: 1 },
      { stage: LABELS.closedWon, count: 3 },
      { stage: LABELS.closedLost, count: 1 },
    ]);
  });

  it("one period with the list is enough to use the list", () => {
    const bars = funnelBars(
      [
        { ...zero, prospect: 9, period_start: "2026-12-01" },
        { ...zero, period_start: "2026-12-08", stages: [{ name: "Prospect", count: 1 }] },
      ],
      LABELS,
    );
    expect(bars).toEqual([{ stage: "Prospect", count: 1 }]);
  });
});

describe("the Home page", () => {
  it("draws the funnel from these bars", () => {
    expect(HOME).toContain("const funnelChartData = funnelBars(safeFunnelPeriods, t.dashboard.stages);");
    expect(HOME).toContain("<BarChart data={funnelChartData}>");
    expect(HOME).not.toContain("funnelAgg");
  });

  it("the API type has the stage list", () => {
    expect(API).toContain("stages?: { name: string; count: number }[];");
  });
});
