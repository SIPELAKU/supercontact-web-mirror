// lib/constants/i18n/en.ts
//
// English text of the logged-in app. id.ts must have exactly the same keys
// (TypeScript checks it). Placeholders such as {count} are filled by
// formatText() in lib/utils/language.ts.
//
// The English here is the text the app shows today, so it does not change
// anything on screen while the language switch is hidden.

export const en = {
  topbar: {
    toggleNavigation: "Toggle navigation menu",
    toggleSidebar: "Toggle sidebar",
    notifications: "Notifications",
    notificationsUnread: "Notifications, {count} unread",
    language: "Language",
  },
  profileMenu: {
    profile: "profile",
    loading: "Loading...",
    loadingEmail: "loading...",
    noCompany: "No Company",
    userFallback: "User",
    myProfile: "My Profile",
    accountSettings: "Account Settings",
    myInbox: "My Inbox",
    messagesAndEmails: "Messages & Emails",
    logout: "Logout",
  },
  // The Dashboard page (/dashboard) and its Product Performance Detail modal.
  dashboard: {
    title: "Dashboard",
    breadcrumbHome: "Home",
    filters: "Filters",
    selectDateRange: "Select By Date Range",
    selectFormat: "Select Format",
    export: "Export",
    last30Days: "Last 30 days",
    thisMonth: "This Month",
    loadFailed: "Failed to load dashboard data",
    tryAgain: "Try again",
    totalSalesValue: "Total Sales Value",
    topDealsValue: "Top Deals Value",
    dealsCount: "{count} Deals",
    averageDealSize: "Average Deal Size",
    vsLastPeriod: "vs Last period",
    salesFunnel: "Sales Funnel",
    funnelSubtitle: "Daily sales performance ({view})",
    weekly: "Weekly",
    monthly: "Monthly",
    stages: {
      prospect: "Prospect",
      qualified: "Qualified",
      negotiation: "Negotiation",
      proposal: "Proposal",
      closedWon: "Closed - Won",
      closedLost: "Closed - Lost",
    },
    count: "Count",
    noFunnelData: "No funnel data available",
    productPerformance: "Product Performance",
    productSubtitle: "Units sold in Won deals",
    // Keyed by ProductRange (components/dashboard/productPerformance.ts).
    productRanges: {
      all: "All time",
      this_month: "This month",
      last_3_months: "Last 3 months",
      last_6_months: "Last 6 months",
      last_1_year: "Last 1 year",
      custom: "Custom range",
    },
    selectProductDateRange: "Select date range",
    detail: "Detail",
    noProductData: "No product data available",
    soldOne: "Sold: {count} unit",
    soldMany: "Sold: {count} units",
    wonDeals: "Won deals: {count}",
    topDeal: "Top Deal",
    topDealSubtitle: "Top 5 by Value",
    noDealsData: "No deals data available",
    columns: {
      date: "Date",
      salesperson: "Salesperson",
      customer: "Customer",
      dealValue: "Deal Value",
      status: "Status",
    },
    detailModal: {
      product: "Product",
      unitsSold: "Units Sold",
      wonDeals: "Won Deals",
      emptyTitle: "No products sold",
      emptyDescription: "No product was sold in Won deals in this period.",
      close: "Close",
    },
  },
  // Menu names of the Sidebar and the Settings menu, keyed by their English
  // name in lib/config/sidebarNav.ts and lib/config/settingsNav.ts. English
  // needs no entries: the name itself is the English label.
  navLabels: {} as Record<string, string>,
};

export type Dictionary = typeof en;
