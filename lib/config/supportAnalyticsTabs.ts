// Support › Analytics: its tabs and the permissions each one needs (any of),
// the same lists the API checks (support_analytics.py, ticket_dashboard.py).
// Checked exactly: these APIs do not let the old flat "tickets" stand for
// tickets:reports:view. The page shows the tabs a role may open; the sidebar
// shows the entry when there is at least one. Labels: supportAnalytics.tabs.

export type SupportAnalyticsTab = "tickets" | "conversations" | "agents" | "csat";

export const SUPPORT_ANALYTICS_TABS: { value: SupportAnalyticsTab; permission: string[] }[] = [
    { value: "tickets", permission: ["tickets:reports:view"] },
    {
        value: "conversations",
        permission: ["conversations:reports:view", "omnichannel:use", "omnichannel:setup"],
    },
    {
        value: "agents",
        permission: ["tickets:reports:view", "conversations:reports:view", "omnichannel:use"],
    },
    { value: "csat", permission: ["support:csat:view"] },
];

/** Any one of these opens at least one tab. */
export const SUPPORT_ANALYTICS_PERMISSIONS: string[] = Array.from(
    new Set(SUPPORT_ANALYTICS_TABS.flatMap((tab) => tab.permission))
);
