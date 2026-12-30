import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { en } from "@/lib/constants/i18n/en";
import { id } from "@/lib/constants/i18n/id";
import { LanguageProvider } from "@/lib/context/LanguageContext";
import { SectionError } from "@/components/analytics/SectionError";

// Analytics > Dashboard: each of the five parts has its own request. A failed
// one used to look empty ("Belum ada data") or vanish (the cards); now it shows
// an error box with Coba lagi for that part, and the other parts keep showing.
vi.stubGlobal("React", React);

const PAGE = readFileSync("components/analytics/AnalyticsDashboardClient.tsx", "utf8").replace(/\r\n/g, "\n");

const render = (props: React.ComponentProps<typeof SectionError>) =>
  renderToStaticMarkup(React.createElement(LanguageProvider, null, React.createElement(SectionError, props)));

// The page's parts: the hook each reads, its name in the code, and the text it
// shows when the request worked but had nothing.
const PARTS = [
  { name: "summary", hook: "useAnalyticsSummary(dateFromStr, dateToStr);", empty: "<Grid container spacing={3} sx={{ mb: 3 }}>" },
  { name: "trend", hook: 'useSalesTrend("weekly", dateFromStr, dateToStr);', empty: "{text.noTrend}" },
  { name: "team", hook: "useTeamPerformance(teamParams.date_from, teamParams.date_to);", empty: "{text.noTeam}" },
  { name: "ranking", hook: "useRanking(10);", empty: "{text.noRanking}" },
  { name: "activity", hook: "useRecentActivity(5);", empty: "{text.noActivity}" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

describe.each(PARTS)("the $name part", ({ name, hook, empty }) => {
  it("reads whether its own request failed, its error, and how to load it again", () => {
    const call = PAGE.indexOf(hook);
    expect(call).toBeGreaterThan(-1);
    const destructure = PAGE.slice(PAGE.lastIndexOf("const {", call), call);
    for (const field of [
      `data: ${name}Res`,
      `isLoading: ${name}Loading`,
      `isError: ${name}Failed`,
      `error: ${name}Error`,
      `refetch: refetch${cap(name)}`,
      `isFetching: ${name}Fetching`,
    ]) {
      expect(destructure).toContain(field);
    }
  });

  it("shows the error box after loading and before its content or empty text", () => {
    const box = `<SectionError error={${name}Error} onRetry={() => refetch${cap(name)}()} retrying={${name}Fetching} />`;
    const loading = PAGE.indexOf(`{${name}Loading ? (`);
    const failed = PAGE.indexOf(`) : ${name}Failed ? (`, loading);
    expect(loading).toBeGreaterThan(-1);
    expect(failed).toBeGreaterThan(loading);
    expect(PAGE.indexOf(box, failed)).toBeGreaterThan(failed);
    expect(PAGE.indexOf(empty, failed)).toBeGreaterThan(PAGE.indexOf(box, failed));
  });
});

describe("the page guide", () => {
  it("does not open while any part shows an error box", () => {
    expect(PAGE).toContain("const anyFailed = summaryFailed || trendFailed || teamFailed || rankingFailed || activityFailed;");
    expect(PAGE).toMatch(/const hasLoaded =\n\s+[^;]*&& !anyFailed && summary !== undefined;/);
  });
});

describe("the error box", () => {
  const failed = { response: { data: { success: false, error: { message: "Internal Server Error" } } }, message: "Request failed with status code 500" };

  it("says the part failed, shows the API's message as it is, and offers Coba lagi", () => {
    const html = render({ error: failed, onRetry: () => {}, retrying: false });
    expect(html).toContain(id.analyticsDashboard.loadFailed);
    expect(html).toContain("Internal Server Error");
    expect(html).toContain(id.dashboard.tryAgain);
    expect(html).toContain('role="alert"');
    expect(html).not.toMatch(/<button[^>]*disabled/);
  });

  it("waits while the part is loaded again", () => {
    expect(render({ error: failed, onRetry: () => {}, retrying: true })).toMatch(/<button[^>]*disabled/);
  });

  it("shows only the title when the error has no message", () => {
    const html = render({ error: {}, onRetry: () => {}, retrying: false });
    expect(html).toContain(id.analyticsDashboard.loadFailed);
    expect(html.match(/<p /g)?.length).toBe(1);
  });

  it("has its title in both languages", () => {
    expect(id.analyticsDashboard.loadFailed).toBe("Gagal memuat data");
    expect(en.analyticsDashboard.loadFailed).toBe("Failed to load the data");
  });
});
