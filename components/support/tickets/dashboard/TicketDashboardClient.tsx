"use client";

import { useState } from "react";
import { Grid, Paper, Typography, Box } from "@mui/material";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from "recharts";
import { Ticket, Clock, CheckCircle2, TimerReset } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppSelect } from "@/components/ui/app-select";
import CardStatistik, { UserStatType } from "@/components/ui/card-stat";
import { useT } from "@/lib/hooks/useT";
import { formatText, valueLabel } from "@/lib/utils/language";
import { statTrend, statTrendLowerIsBetter } from "@/lib/utils/statTrend";
import {
    useTicketDashboardSummary,
    useTicketSlaCompliance,
    useTicketVolume,
    useTicketResolutionTrend,
} from "@/lib/hooks/useTicketDashboard";

// Matches TicketPriorityBadge.tsx's existing High/Medium/Low color
// semantics - this dimension already has an established meaning in this
// app, so it's reused rather than assigning a fresh categorical palette.
const PRIORITY_COLORS: Record<string, string> = {
    Urgent: "#991b1b",
    High: "#dc2626",
    Medium: "#ea580c",
    Low: "#2563eb",
};
export const PRIMARY_COLOR = "#5479EE"; // matches the app's existing brand/action color

// Labels: supportAnalytics.tickets.scopes.
const SCOPES = ["team", "all", "my"] as const;

export function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <Paper sx={{ p: 3, borderRadius: "12px", boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.05)" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                {title}
            </Typography>
            {children}
        </Paper>
    );
}

function ComplianceBar({ label, pct, met, total }: { label: string; pct: number; met: number; total: number }) {
    return (
        <div className="flex flex-col gap-1">
            <div className="flex justify-between text-sm">
                <span className="text-gray-600">{label}</span>
                <span className="font-medium text-gray-800">
                    {pct.toFixed(1)}% ({met}/{total})
                </span>
            </div>
            <div className="h-2 w-full rounded-full bg-gray-100">
                <div
                    className="h-2 rounded-full"
                    style={{
                        width: `${Math.min(100, pct)}%`,
                        backgroundColor: pct >= 90 ? "#16a34a" : pct >= 70 ? "#ea580c" : "#dc2626",
                    }}
                />
            </div>
        </div>
    );
}

// The dashboard body without the page chrome. Rendered by BOTH the
// standalone /support/tickets/dashboard page (via TicketDashboardClient
// below) and the Tickets tab of /support/analytics (Phase 10), so the two
// routes stay a single implementation.
export function TicketDashboardPanel() {
    const { t } = useT();
    const text = t.supportAnalytics.tickets;
    const [scope, setScope] = useState<"my" | "team" | "all">("team");
    const params = { scope };

    const { data: summaryData, isLoading: isSummaryLoading } = useTicketDashboardSummary(params);
    const { data: slaData } = useTicketSlaCompliance(params);
    const { data: volumeData } = useTicketVolume(params);
    const { data: trendData } = useTicketResolutionTrend(params);

    const summary = summaryData?.data;
    const sla = slaData?.data;
    const volume = volumeData?.data;
    const trend = trendData?.data;
    // The bar's name is the priority in the app language; the colour still
    // goes by the API value.
    const byPriority = (volume?.by_priority || []).map((entry) => ({
        ...entry,
        name: valueLabel(t.tickets.priorities, entry.label),
    }));

    // The API's trend is "up", "down" or "flat"; flat (0%) is no change.
    // Open tickets have no previous period, so that card shows no change.
    const statCards: UserStatType[] = [
        {
            title: text.total,
            stats: summary?.total_tickets ?? 0,
            avatarIcon: Ticket,
            avatarColor: "#5479EE",
            avatarBgColor: "#EEF2FD",
            trend: statTrend(summary?.total_tickets_growth.trend),
            trendNumber: `${Math.abs(summary?.total_tickets_growth.percent ?? 0).toFixed(0)}%`,
            subtitle: text.vsPrevious,
            isLoading: isSummaryLoading,
        },
        {
            title: text.open,
            stats: summary?.open_tickets ?? 0,
            avatarIcon: TimerReset,
            avatarColor: "#ea580c",
            avatarBgColor: "#FFF1E6",
            subtitle: text.unresolved,
            isLoading: isSummaryLoading,
        },
        {
            title: text.avgResolution,
            stats: formatText(t.supportAnalytics.duration.minutes, { m: Math.round(summary?.avg_resolution_minutes ?? 0) }),
            avatarIcon: Clock,
            avatarColor: "#0891b2",
            avatarBgColor: "#E0F7FA",
            trend: statTrendLowerIsBetter(summary?.avg_resolution_growth.trend),
            trendNumber: `${Math.abs(summary?.avg_resolution_growth.percent ?? 0).toFixed(0)}%`,
            subtitle: text.vsPrevious,
            isLoading: isSummaryLoading,
        },
        {
            title: text.slaCompliance,
            stats: `${(summary?.sla_compliance_pct ?? 0).toFixed(1)}%`,
            avatarIcon: CheckCircle2,
            avatarColor: "#16a34a",
            avatarBgColor: "#EAF7ED",
            trend: statTrend(summary?.sla_compliance_growth.trend),
            trendNumber: `${Math.abs(summary?.sla_compliance_growth.percent ?? 0).toFixed(0)}%`,
            subtitle: text.vsPrevious,
            isLoading: isSummaryLoading,
        },
    ];

    return (
        <div className="space-y-6">
            <div className="flex justify-end">
                <div className="w-48">
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={scope}
                        options={SCOPES.map((value) => ({ value, label: text.scopes[value] }))}
                        onChange={(e) => setScope(e.target.value as "my" | "team" | "all")}
                    />
                </div>
            </div>

            <Grid container spacing={3}>
                {statCards.map((card, i) => (
                    <Grid item xs={12} sm={6} lg={3} key={i}>
                        <CardStatistik {...card} />
                    </Grid>
                ))}
            </Grid>

            <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                    <ChartCard title={text.byPriority}>
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={byPriority}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                                {/* Each bar is coloured by its Cell, so the Bar has no fill
                                    and Recharts would write the value in black - unreadable
                                    in dark mode. Use the card's own text colour instead. */}
                                <RechartsTooltip itemStyle={{ color: "inherit" }} />
                                <Bar dataKey="count" name={text.seriesTickets} radius={[4, 4, 0, 0]} maxBarSize={48}>
                                    {byPriority.map((entry, idx) => (
                                        <Cell key={idx} fill={PRIORITY_COLORS[entry.label] || PRIMARY_COLOR} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>

                <Grid item xs={12} md={6}>
                    <ChartCard title={text.byCategory}>
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={volume?.by_category || []}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={50} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                                <RechartsTooltip />
                                <Bar dataKey="count" name={text.seriesTickets} fill={PRIMARY_COLOR} radius={[4, 4, 0, 0]} maxBarSize={48} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>

                <Grid item xs={12} md={6}>
                    <ChartCard title={text.resolutionTrend}>
                        <ResponsiveContainer width="100%" height={260}>
                            <LineChart data={trend?.items || []}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis dataKey="period_start" tick={{ fontSize: 12 }} />
                                <YAxis tick={{ fontSize: 12 }} />
                                <RechartsTooltip />
                                <Line
                                    type="monotone"
                                    dataKey="avg_resolution_minutes"
                                    name={text.seriesAvgMinutes}
                                    stroke={PRIMARY_COLOR}
                                    strokeWidth={2}
                                    dot={{ r: 3 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>

                <Grid item xs={12} md={6}>
                    <ChartCard title={text.slaBreakdown}>
                        <Box className="flex flex-col gap-5 py-2">
                            <ComplianceBar
                                label={text.firstResponse}
                                pct={sla?.first_response_compliance_pct ?? 0}
                                met={sla?.first_response_met ?? 0}
                                total={sla?.first_response_total ?? 0}
                            />
                            <ComplianceBar
                                label={text.resolution}
                                pct={sla?.resolution_compliance_pct ?? 0}
                                met={sla?.resolution_met ?? 0}
                                total={sla?.resolution_total ?? 0}
                            />
                        </Box>
                    </ChartCard>
                </Grid>
            </Grid>
        </div>
    );
}

// Standalone page wrapper (kept so /support/tickets/dashboard still works
// unchanged) - page chrome + the shared panel.
export function TicketDashboardClient() {
    const { t, nav } = useT();
    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={t.supportAnalytics.tickets.title}
                breadcrumbs={[{ label: nav("Support") }, { label: t.supportAnalytics.tickets.breadcrumb }]}
            />
            <TicketDashboardPanel />
        </div>
    );
}
