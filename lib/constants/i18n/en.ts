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
  // Shared components used on many pages. Only their built-in texts: a page
  // that passes its own text (a title, a button label) keeps it.
  common: {
    back: "Back",
    datePicker: {
      placeholder: "Select date",
      rangeHint: "Select start and end date",
      done: "Done",
      clear: "Clear date",
    },
    // The MUI calendar's own texts (@mui/x-date-pickers localeText); English
    // is MUI's built-in text, which is used as it is.
    calendar: {
      previousMonth: "Previous month",
      nextMonth: "Next month",
      openPreviousView: "open previous view",
      openNextView: "open next view",
      yearViewOpen: "year view is open, switch to calendar view",
      calendarViewOpen: "calendar view is open, switch to year view",
      start: "Start",
      end: "End",
      cancel: "Cancel",
      clear: "Clear",
      ok: "OK",
      today: "Today",
      selectDate: "Select date",
      selectDateTime: "Select date & time",
      selectTime: "Select time",
      clearValue: "Clear value",
      pickDate: "pick date",
      pickTime: "pick time",
    },
    confirm: {
      cancel: "Cancel",
      delete: "Delete",
      discard: "Discard",
      confirm: "Confirm",
    },
    dialog: {
      maximise: "Maximise",
      restore: "Restore",
      close: "Close",
      maximiseDialog: "Maximise dialog",
      restoreDialog: "Restore dialog",
      closeDialog: "Close dialog",
    },
    alert: {
      success: "Success",
      failed: "Failed",
      warning: "Warning",
      info: "Info",
      close: "Close",
    },
    actions: {
      edit: "Edit",
      delete: "Delete",
      view: "View",
      duplicate: "Duplicate",
      resend: "Resend",
      stop: "Stop",
    },
    autocomplete: {
      noOptions: "No options",
      loading: "Loading…",
      clear: "Clear",
      open: "Open",
      close: "Close",
    },
    apiErrors: {
      viewAll: "View All {count} Errors",
      title: "Validation Errors Detail",
      close: "close",
      found: "Found {count} validation issues that need to be fixed before proceeding.",
    },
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
