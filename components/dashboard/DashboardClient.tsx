"use client";

import { AppDatePicker } from "@/components/ui/app-datepicker";
import { AppSelect } from "@/components/ui/app-select";
import CardStatistik, { UserStatType } from "@/components/ui/card-stat";
import {
  exportDashboard,
  fetchDashboardSummary,
  fetchProductPerformance,
  fetchSalesFunnel,
  fetchTopDeals,
  type DashboardDateParams,
  type DashboardSummary,
  type FunnelPeriodData,
  type ProductItem,
  type TopDealItem
} from "@/lib/api/sales-dashboard";
import { formatRupiah } from "@/lib/helper/currency";
import { funnelBars } from "./funnelStages";
import { latestRequest } from "./latestRequest";
import { useT } from "@/lib/hooks/useT";
import { usePermission } from "@/lib/hooks/usePermission";
import { statTrend } from "@/lib/utils/statTrend";
import { useSalesChanged } from "@/lib/store/salesChanges";
import { dateLocale, formatText } from "@/lib/utils/language";
import type { Language } from "@/lib/constants/i18n";
import { darkChip, darkTint, themed } from "@/lib/constants/theme";
import ProductPerformanceDetailModal from "@/components/dashboard/ProductPerformanceDetailModal";
import DateBasisNote from "@/components/dashboard/DateBasisNote";
import { notifyExportFailed } from "@/components/dashboard/exportFailure";
import { cardPeriodKey, highlightedQuickFilter, periodToLoad } from "@/components/dashboard/quickFilter";
import { AppButton } from "@/components/ui/app-button";
import PageHeader from "@/components/ui/page-header";
import { PageTour } from "@/components/tour/PageTour";
import { TourButton } from "@/components/tour/TourButton";
import { DASHBOARD_PREVIEWS } from "@/components/tour/previews/DashboardPreviews";
import { usePageTour } from "@/lib/hooks/usePageTour";
import { DASHBOARD_EMPTY_TOUR, DASHBOARD_TOUR } from "@/lib/tours/dashboard";
import {
  DEFAULT_PRODUCT_RANGE,
  productChartRows,
  productRangeOptions,
  productRangeParams,
  type ProductChartRow,
  type ProductRange,
} from "@/components/dashboard/productPerformance";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Grid,
  Tooltip as MuiTooltip,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography
} from "@mui/material";
import { Download, UserRoundCheck, UserRoundSearch, UsersRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  XAxis,
  YAxis
} from "recharts";

// ── Helpers ─────────────────────────────────────────────────────────────

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDisplayDate(dateStr: string, language: Language): string {
  return new Date(dateStr).toLocaleDateString(dateLocale(language), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getStatusStyle(status: string): { color: string; bg: string } {
  const s = status.toLowerCase();
  if (s.includes("won")) return { color: "#16a34a", bg: "#dcfce7" };
  if (s.includes("lost")) return { color: "#dc2626", bg: "#fee2e2" };
  if (s.includes("pending") || s.includes("negotiation") || s.includes("proposal"))
    return { color: "#ea580c", bg: "#fff7ed" };
  return { color: "#6b7280", bg: "#f3f4f6" };
}

// Product Performance bar tooltip: the units sold and the Won deals.
function ProductTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: ProductChartRow }> }) {
  const { t } = useT();
  const row = active ? payload?.[0]?.payload : undefined;
  if (!row) return null;
  const units = new Intl.NumberFormat("id-ID").format(row.quantity);
  return (
    <Box sx={{ bgcolor: themed("surface", "white"), border: `1px solid ${themed("line", "#e5e7eb")}`, borderRadius: "8px", px: 1.5, py: 1, fontSize: 12 }}>
      <Typography fontSize={12} fontWeight={600} mb={0.5}>{row.fullName}</Typography>
      <Typography fontSize={12}>
        {formatText(row.quantity === 1 ? t.dashboard.soldOne : t.dashboard.soldMany, { count: units })}
      </Typography>
      <Typography fontSize={12} color="text.secondary">{formatText(t.dashboard.wonDeals, { count: row.deals })}</Typography>
    </Box>
  );
}

// ── Component ───────────────────────────────────────────────────────────

export default function DashboardClient() {
  const { t, language } = useT();
  // Export (GET /sales/dashboard/export) needs the "analytics" permission
  // since API 1.198.0; without it the API answers 403, so the format picker
  // and the button are not shown at all.
  const { can } = usePermission();
  const canExport = can("analytics");
  // ─── Filter state ─────────────────────────────────────────────────
  const [dateFrom, setDateFrom] = useState<Date | null>(null);
  const [dateTo, setDateTo] = useState<Date | null>(null);
  const [quickFilter, setQuickFilter] = useState<"last30" | "thisMonth">("thisMonth");
  const [exportFormat, setExportFormat] = useState<string>("");

  // ─── Data state ───────────────────────────────────────────────────
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [funnelPeriods, setFunnelPeriods] = useState<FunnelPeriodData[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [topDeals, setTopDeals] = useState<TopDealItem[]>([]);

  // ─── UI state ─────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  // The API's message; "" when it gave none (shown as t.dashboard.loadFailed,
  // so it follows a language change). null = no error.
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  // Funnel independent filter
  const [funnelView, setFunnelView] = useState<"weekly" | "monthly">("weekly");
  const [funnelLoading, setFunnelLoading] = useState(true);
  // Product independent filter: a preset (default: This month); the dates
  // below are only for "Custom range".
  const [productRange, setProductRange] = useState<ProductRange>(DEFAULT_PRODUCT_RANGE);
  const [productDateFrom, setProductDateFrom] = useState<Date | null>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [productDateTo, setProductDateTo] = useState<Date | null>(() => new Date());
  const [productsLoading, setProductsLoading] = useState(true);
  // Detail modal. A new key on every open remounts it, so it starts from the
  // card's period each time.
  const [productDetailOpen, setProductDetailOpen] = useState(false);
  const [productDetailKey, setProductDetailKey] = useState(0);


  // Avoid fetch on mount running twice in StrictMode
  const mountFetched = useRef(false);
  // One per part: when loads overlap, only the newest one writes that part.
  const [cardsLoad] = useState(latestRequest);
  const [funnelLoad] = useState(latestRequest);
  const [productsLoad] = useState(latestRequest);

  // ─── Compute params ───────────────────────────────────────────────
  function getParams(): DashboardDateParams {
    // Custom date range takes priority
    if (dateFrom && dateTo) {
      return { date_from: toDateStr(dateFrom), date_to: toDateStr(dateTo) };
    }
    // Quick filter fallback
    const now = new Date();
    if (quickFilter === "last30") {
      const from = new Date();
      from.setDate(now.getDate() - 30);
      return { date_from: toDateStr(from), date_to: toDateStr(now) };
    }
    // thisMonth
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    return { date_from: toDateStr(from), date_to: toDateStr(now) };
  }

  // null while a custom range is only half picked: the chart keeps what it shows.
  function getProductParams(): DashboardDateParams | null {
    return productRangeParams(productRange, [productDateFrom, productDateTo]);
  }

  // ─── Fetch ────────────────────────────────────────────────────────
  async function fetchAll() {
    const productParams = getProductParams();
    const cards = cardsLoad.start();
    const funnel = funnelLoad.start();
    // No products load while their own range is half picked: the chart keeps
    // what it shows, and a products load already running is not cut off.
    const productsTicket = productParams ? productsLoad.start() : null;
    const ownsProducts = () => productsTicket !== null && productsLoad.isLatest(productsTicket);
    setLoading(true);
    if (productsTicket !== null) setProductsLoading(true);
    setFunnelLoading(true);
    setError(null);
    try {
      // Parallel fetch
      const params = getParams();
      console.log("[Dashboard] fetching with params:", params);

      const [summaryRes, funnelRes, productsRes, topDealsRes] = await Promise.all([
        fetchDashboardSummary(params),
        fetchSalesFunnel({ ...params, group_by: funnelView }),
        productParams ? fetchProductPerformance({ ...productParams, limit: 50 }) : Promise.resolve(null),
        fetchTopDeals({ ...params, limit: 5 }),
      ]);

      if (funnelLoad.isLatest(funnel) && funnelRes.success) setFunnelPeriods(funnelRes.data);
      if (ownsProducts() && productsRes?.success) setProducts(productsRes.data.items);
      // A newer load of the period has started: its answer fills the cards.
      if (!cardsLoad.isLatest(cards)) return;
      if (summaryRes.success) setSummary(summaryRes.data);
      if (topDealsRes.success) setTopDeals(topDealsRes.data.items);

      // Handle errors if any
      const errs = [summaryRes, funnelRes, ...(productsRes ? [productsRes] : []), topDealsRes]
        .filter((r) => !r.success)
        .map((r) => r.error?.message || "");

      if (errs.length > 0) {
        console.warn("Some dashboard parts failed:", errs);
        if (!summaryRes.success) setError(errs[0]);
      }
    } catch (err: any) {
      console.error("Dashboard fetch error:", err);
      if (cardsLoad.isLatest(cards)) setError(err?.response?.data?.error?.message || err?.message || "");
    } finally {
      if (cardsLoad.isLatest(cards)) setLoading(false);
      if (ownsProducts()) setProductsLoading(false);
      if (funnelLoad.isLatest(funnel)) setFunnelLoading(false);
    }
  }

  async function fetchProductsOnly() {
    const productParams = getProductParams();
    if (!productParams) return;
    const ticket = productsLoad.start();
    setProductsLoading(true);
    try {
      const res = await fetchProductPerformance({ ...productParams, limit: 50 });
      if (productsLoad.isLatest(ticket) && res.success) setProducts(res.data.items);
    } catch (err) {
      console.error("Product fetch error:", err);
    } finally {
      if (productsLoad.isLatest(ticket)) setProductsLoading(false);
    }
  }

  async function fetchFunnelOnly() {
    const ticket = funnelLoad.start();
    setFunnelLoading(true);
    try {
      const res = await fetchSalesFunnel({ ...getParams(), group_by: funnelView });
      if (funnelLoad.isLatest(ticket) && res.success) setFunnelPeriods(res.data);
    } catch (err) {
      console.error("Funnel fetch error:", err);
    } finally {
      if (funnelLoad.isLatest(ticket)) setFunnelLoading(false);
    }
  }

  // Fetch on mount
  useEffect(() => {
    if (!mountFetched.current) {
      mountFetched.current = true;
      fetchAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The assistant saved a deal, or a product whose price the totals use.
  useSalesChanged(["deal", "product"], fetchAll);

  // Re-fetch once each time the period changes: a whole picked range, or the
  // quick filter. A half-picked range loads nothing yet. Clicking a quick
  // filter while a range is picked is one change, so one load (the quick
  // filter and the range used to have an effect each, and both ran).
  const periodKey = cardPeriodKey(quickFilter, dateFrom, dateTo);
  const loadedPeriod = useRef(periodKey ?? quickFilter);
  useEffect(() => {
    const next = periodToLoad(loadedPeriod.current, periodKey);
    if (next === null) return;
    loadedPeriod.current = next;
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodKey]);

  // Re-fetch products when the preset or the custom dates change
  const productDateInit = useRef(true);
  useEffect(() => {
    if (productDateInit.current) {
      productDateInit.current = false;
      return;
    }
    fetchProductsOnly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productRange, productDateFrom, productDateTo]);

  // Re-fetch funnel when view changes
  const funnelViewInit = useRef(true);
  useEffect(() => {
    if (funnelViewInit.current) {
      funnelViewInit.current = false;
      return;
    }
    fetchFunnelOnly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [funnelView]);

  // ─── Export handler ───────────────────────────────────────────────
  const handleExport = async () => {
    setExporting(true);
    try {
      await exportDashboard({
        ...getParams(),
        format: (exportFormat as "csv" | "excel") || "csv",
      });
    } catch (err: any) {
      console.error("Export error:", err);
      notifyExportFailed(err, t.dashboard);
    } finally {
      setExporting(false);
    }
  };

  // ─── Date picker onChange ─────────────────────────────────────────
  const handleDateChange = (val: any) => {
    if (Array.isArray(val)) {
      setDateFrom(val[0] || null);
      setDateTo(val[1] || null);
    } else {
      setDateFrom(null);
      setDateTo(null);
    }
  };

  // ─── Chart data ───────────────────────────────────────────────────
  // Aggregate funnel periods by summing all the periods
  const safeFunnelPeriods: any[] = Array.isArray(funnelPeriods)
    ? funnelPeriods
    : (funnelPeriods && (funnelPeriods as any)?.items)
      ? (funnelPeriods as any)?.items
      : [];

  // One bar per stage of the company's pipeline, summed over the periods.
  const funnelChartData = funnelBars(safeFunnelPeriods, t.dashboard.stages);

  const productChartData = productChartRows(products);

  // ─── Stat cards ───────────────────────────────────────────────────
  const statCards: UserStatType[] = summary
    ? [
      {
        title: t.dashboard.totalSalesValue,
        stats: (() => {
          const val = formatRupiah(summary.total_sales_value);
          return val.length > 18 ? (
            <MuiTooltip title={val}>
              <span>{val.slice(0, 18) + "..."}</span>
            </MuiTooltip>
          ) : (
            val
          );
        })(),
        avatarIcon: UsersRound,
        avatarColor: "#666cff",
        avatarBgColor: "#e6e7ff",
        trend: statTrend(summary.total_sales_growth.trend),
        trendNumber: `${Math.abs(summary.total_sales_growth.percent).toFixed(0)}%`,
        subtitle: t.dashboard.vsLastPeriod,
      },
      {
        title: t.dashboard.topDealsValue,
        stats: formatText(t.dashboard.dealsCount, { count: summary.top_deals_count }),
        avatarIcon: UserRoundCheck,
        avatarColor: "#72e128",
        avatarBgColor: "#e8fadc",
        trend: statTrend(summary.top_deals_growth.trend),
        // The API's growth is a percent change, not a number of deals.
        trendNumber: `${Math.abs(summary.top_deals_growth.percent).toFixed(0)}%`,
        subtitle: t.dashboard.vsLastPeriod,
      },
      {
        title: t.dashboard.averageDealSize,
        stats: (() => {
          const val = formatRupiah(summary.average_deal_size);
          return val.length > 18 ? (
            <MuiTooltip title={val}>
              <span>{val.slice(0, 18) + "..."}</span>
            </MuiTooltip>
          ) : (
            val
          );
        })(),
        avatarIcon: UserRoundSearch,
        avatarColor: "#fdb528",
        avatarBgColor: "#fef3dc",
        trend: statTrend(summary.average_deal_growth.trend),
        trendNumber: `${Math.abs(summary.average_deal_growth.percent).toFixed(0)}%`,
        subtitle: t.dashboard.vsLastPeriod,
      },
    ]
    : [];

  // ─── Page guide ───────────────────────────────────────────────────
  // It waits until every part has loaded, so nothing moves under it, and
  // does not open while the figures failed. Without a Won deal in the period
  // it shows an example of the Top Deal table instead of the table.
  const hasLoaded = !loading && !funnelLoading && !productsLoading && error === null;
  const tour = usePageTour(topDeals.length === 0 ? DASHBOARD_EMPTY_TOUR : DASHBOARD_TOUR, { ready: hasLoaded });

  // ═════════════════════════════ RENDER ═════════════════════════════

  return (
    <>
      <PageHeader
        title={t.dashboard.title}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        breadcrumbs={[{ label: t.dashboard.breadcrumbHome }]}
      />
      <PageTour tour={tour} text={t.tour.dashboard} previews={DASHBOARD_PREVIEWS} />

      {/* ── FILTERS ────────────────────────────────────────────────── */}
      <Card sx={{ borderRadius: "16px", mb: 3, boxShadow: "0 4px 20px rgba(0,0,0,0.05)" }}>
        <CardContent sx={{ p: 3, "&:last-child": { pb: 3 } }}>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 1 }}>
            {t.dashboard.filters}
          </Typography>
          <DateBasisNote text={t.dashboard.dateBasis} />

          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {/* Top Row: Date Range + Format Select */}
            <Box sx={{ display: "flex", gap: 2, flexDirection: { xs: "column", md: "row" } }}>
              <Box sx={{ flex: 1 }} data-tour="dashboard-date-range">
                <AppDatePicker
                  mode="range"
                  value={[dateFrom, dateTo]}
                  isBgWhite
                  onChange={handleDateChange}
                  placeholder={t.dashboard.selectDateRange}
                  label=""
                  maxDate={new Date()}
                // AppDatePicker height is managed via minHeight: 48px in its style
                />
              </Box>
              {canExport && (
                <Box sx={{ flex: 1 }} data-tour="dashboard-export-format">
                  <AppSelect
                    value={exportFormat}
                    onChange={(e: any) => setExportFormat(e.target.value as string)}
                    placeholder={t.dashboard.selectFormat}
                    isBgWhite
                    options={[
                      { label: "CSV", value: "csv" },
                      { label: "Excel", value: "excel" },
                    ]}
                    // Force height to match date picker
                    height="48px"
                  />
                </Box>
              )}
            </Box>

            {/* Divider */}
            <Divider sx={{ mx: -3 }} />

            {/* Bottom Row: Export + Quick Filters */}
            <Box sx={{ display: "flex", justifyContent: canExport ? "space-between" : "flex-end", alignItems: "center" }}>
              {canExport && (
                <Button
                  data-tour="dashboard-export"
                  variant="outlined"
                  startIcon={exporting ? <CircularProgress size={16} /> : <Download size={16} />}
                  disabled={exporting || !exportFormat}
                  onClick={handleExport}
                  sx={{
                    height: "40px",
                    px: 2,
                    textTransform: "none",
                    borderRadius: "8px",
                    borderColor: themed("line", "#D1D5DB"),
                    color: "text.primary",
                    fontWeight: 500,
                    fontSize: "14px",
                    "&:hover": { borderColor: themed("muted", "#9CA3AF"), bgcolor: themed("raised", "#f9fafb") },
                  }}
                >
                  {t.dashboard.export}
                </Button>
              )}

              <Tabs
                data-tour="dashboard-quick-filter"
                value={highlightedQuickFilter(quickFilter, dateFrom, dateTo)}
                onChange={(_, val) => {
                  setQuickFilter(val);
                  setDateFrom(null);
                  setDateTo(null);
                }}
                sx={{
                  minHeight: "unset",
                  p: "3px",
                  bgcolor: themed("field", "#f0f2f5"),
                  borderRadius: "8px",
                  "& .MuiTabs-indicator": { display: "none" },
                }}
              >
                {[
                  { label: t.dashboard.last30Days, value: "last30" },
                  { label: t.dashboard.thisMonth, value: "thisMonth" },
                ].map((tab) => (
                  <Tab
                    key={tab.value}
                    label={tab.label}
                    value={tab.value}
                    disableRipple
                    sx={{
                      textTransform: "none",
                      fontWeight: 500,
                      minHeight: "32px",
                      minWidth: "auto",
                      px: 2,
                      py: "6px",
                      borderRadius: "6px",
                      fontSize: "13px",
                      color: themed("muted", "#64748B"),
                      "&.Mui-selected": {
                        color: themed("text", "#0F172A"),
                        bgcolor: themed("raised", "#FFF"),
                        boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
                      },
                    }}
                  />
                ))}
              </Tabs>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* ── ERROR ──────────────────────────────────────────────────── */}
      {error && (
        <Card sx={{ mb: 3, borderRadius: "16px", border: "1px solid #fecaca", bgcolor: "#fef2f2", ".dark &": { borderColor: darkTint("#EF4444", 40), bgcolor: darkTint("#EF4444", 12) } }}>
          <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
            <Typography color="error" variant="body2">
              ⚠️ {error || t.dashboard.loadFailed}
            </Typography>
            <Button size="small" onClick={() => fetchAll()} sx={{ mt: 1, textTransform: "none" }}>
              {t.dashboard.tryAgain}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* ── STAT CARDS ─────────────────────────────────────────────── */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {loading
          ? [1, 2, 3].map((i) => (
            <Grid item xs={12} sm={6} lg={4} key={i}>
              <Card sx={{ borderRadius: "12px", height: 120, boxShadow: "0 4px 20px rgba(0,0,0,0.05)" }}>
                <CardContent sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
                  <CircularProgress size={24} />
                </CardContent>
              </Card>
            </Grid>
          ))
          : statCards.map((item, i) => (
            <Grid item xs={12} sm={6} lg={4} key={i} data-tour={i === 0 ? "dashboard-stat-sales" : i === 1 ? "dashboard-stat-deals" : "dashboard-stat-average"}>
              <CardStatistik {...item} />
            </Grid>
          ))}
      </Grid>

      {/* ── SALES FUNNEL ───────────────────────────────────────────── */}
      <Card data-tour="dashboard-funnel" sx={{ borderRadius: "16px", mb: 3, boxShadow: "0 4px 20px rgba(0,0,0,0.05)" }}>
        <CardContent sx={{ p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Box>
              <Typography variant="h6" fontWeight="bold">{t.dashboard.salesFunnel}</Typography>
              <Typography variant="body2" color="text.secondary">
                {formatText(t.dashboard.funnelSubtitle, {
                  view: funnelView === "weekly" ? t.dashboard.weekly : t.dashboard.monthly,
                })}
              </Typography>
            </Box>
            <Tabs
              value={funnelView}
              onChange={(_, val) => setFunnelView(val)}
              sx={{
                minHeight: "unset",
                p: "3px",
                bgcolor: themed("field", "#f0f2f5"),
                borderRadius: "8px",
                "& .MuiTabs-indicator": { display: "none" },
              }}
            >
              {[
                { label: t.dashboard.weekly, value: "weekly" },
                { label: t.dashboard.monthly, value: "monthly" },
              ].map((tab) => (
                <Tab
                  key={tab.value}
                  label={tab.label}
                  value={tab.value}
                  sx={{
                    minHeight: "unset",
                    py: 0.8,
                    px: 2,
                    fontSize: "13px",
                    fontWeight: 500,
                    textTransform: "none",
                    borderRadius: "6px",
                    color: themed("muted", "#6b7280"),
                    "&.Mui-selected": {
                      color: themed("text", "#111827"),
                      bgcolor: themed("raised", "white"),
                      boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    },
                  }}
                />
              ))}
            </Tabs>
          </Box>

          <Box sx={{ height: 320 }}>
            {funnelLoading ? (
              <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                <CircularProgress size={28} />
              </Box>
            ) : safeFunnelPeriods.length === 0 ? (
              <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                <Typography color="text.secondary">{t.dashboard.noFunnelData}</Typography>
              </Box>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="stage" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#666" }} angle={-20} textAnchor="end" height={60} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#666" }} allowDecimals={false} />
                  <RechartsTooltip formatter={(value: number) => [value, t.dashboard.count]} contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb" }} />
                  <Bar dataKey="count" fill="#4fd1c5" radius={[4, 4, 0, 0]} maxBarSize={60} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Box>
        </CardContent>
      </Card>

      {/* ── PRODUCT PERFORMANCE (horizontal bar) ───────────────────── */}
      <Card data-tour="dashboard-products" sx={{ borderRadius: "16px", mb: 3, boxShadow: "0 4px 20px rgba(0,0,0,0.05)" }}>
        <CardContent sx={{ p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} mb={3}>
            <Box>
              <Typography variant="h6" fontWeight="bold">{t.dashboard.productPerformance}</Typography>
              <Typography variant="body2" color="text.secondary">{t.dashboard.productSubtitle}</Typography>
            </Box>
            <Box display="flex" alignItems="center" flexWrap="wrap" gap={1.5}>
              <Box width={180}>
                <AppSelect
                  value={productRange}
                  onChange={(e: any) => setProductRange(e.target.value as ProductRange)}
                  isBgWhite
                  options={productRangeOptions(t.dashboard.productRanges)}
                  // Same height as the date picker beside it
                  height="48px"
                />
              </Box>
              {productRange === "custom" && (
                <Box width={250}>
                  <AppDatePicker
                    mode="range"
                    placeholder={t.dashboard.selectProductDateRange}
                    isBgWhite
                    value={[productDateFrom, productDateTo]}
                    maxDate={new Date()}
                    onChange={(val) => {
                      if (Array.isArray(val)) {
                        setProductDateFrom(val[0]);
                        setProductDateTo(val[1]);
                      }
                    }}
                  />
                </Box>
              )}
              <AppButton
                data-tour="dashboard-product-detail"
                variantStyle="outline"
                onClick={() => {
                  setProductDetailKey((k) => k + 1);
                  setProductDetailOpen(true);
                }}
              >
                {t.dashboard.detail}
              </AppButton>
            </Box>
          </Box>
          <ProductPerformanceDetailModal
            key={productDetailKey}
            open={productDetailOpen}
            onClose={() => setProductDetailOpen(false)}
            initialRange={productRange}
            initialCustom={[productDateFrom, productDateTo]}
          />

          {productsLoading ? (
            <Box display="flex" justifyContent="center" alignItems="center" height={250}>
              <CircularProgress size={28} />
            </Box>
          ) : productChartData.length === 0 ? (
            <Box display="flex" justifyContent="center" alignItems="center" height={200}>
              <Typography color="text.secondary">{t.dashboard.noProductData}</Typography>
            </Box>
          ) : (
            <Box sx={{ height: Math.max(productChartData.length * 45, 200) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productChartData} layout="vertical" margin={{ top: 0, right: 80, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                  <XAxis
                    type="number" axisLine={false} tickLine={false} allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#999" }}
                    tickFormatter={(val: number) =>
                      new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(val)
                    }
                  />
                  <YAxis type="category" dataKey="name" width={130} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#555" }} />
                  <RechartsTooltip content={<ProductTooltip />} cursor={{ fill: "#f8fafc" }} />
                  <Bar dataKey="quantity" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* ── TOP DEAL TABLE ─────────────────────────────────────────── */}
      <Card
        data-tour={topDeals.length > 0 ? "dashboard-top-deals" : "dashboard-top-deals-empty"}
        sx={{ borderRadius: "16px", mb: 3, boxShadow: "0 4px 20px rgba(0,0,0,0.05)" }}
      >
        <CardContent sx={{ p: 3 }}>
          <Box mb={2}>
            <Typography variant="h6" fontWeight="bold">{t.dashboard.topDeal}</Typography>
            <Typography variant="body2" color="text.secondary">{t.dashboard.topDealSubtitle}</Typography>
          </Box>

          {loading ? (
            <Box display="flex" justifyContent="center" alignItems="center" height={200}>
              <CircularProgress size={28} />
            </Box>
          ) : topDeals.length === 0 ? (
            <Box display="flex" justifyContent="center" alignItems="center" height={200}>
              <Typography color="text.secondary">{t.dashboard.noDealsData}</Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: themed("tint", "#EEF2FD") }}>
                    {[
                      t.dashboard.columns.date,
                      t.dashboard.columns.salesperson,
                      t.dashboard.columns.customer,
                      t.dashboard.columns.dealValue,
                      t.dashboard.columns.status,
                    ].map((h) => (
                      <TableCell key={h} sx={{ fontWeight: 600, color: themed("text", "#374151"), fontSize: "13px" }}>
                        {h}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {topDeals.map((deal, i) => {
                    const st = getStatusStyle(deal.status);
                    return (
                      <TableRow key={i} sx={{ "&:hover": { bgcolor: themed("raised", "#f8f9fa") } }}>
                        <TableCell><Typography variant="body2" fontSize="13px">{formatDisplayDate(deal.date, language)}</Typography></TableCell>
                        <TableCell><Typography variant="body2" fontSize="13px">{deal.salesperson}</Typography></TableCell>
                        <TableCell><Typography variant="body2" fontSize="13px">{deal.customer || "-"}</Typography></TableCell>
                        <TableCell><Typography variant="body2" fontSize="13px" fontWeight={500}>{formatRupiah(deal.deal_value)}</Typography></TableCell>
                        <TableCell>
                          <Box
                            component="span"
                            sx={{
                              display: "inline-block",
                              px: 1.5, py: 0.5,
                              borderRadius: "6px",
                              fontSize: "12px",
                              fontWeight: 600,
                              color: st.color,
                              bgcolor: st.bg,
                              border: `1px solid ${st.color}30`,
                              // Pastel chips glow on a dark card: a faint tint, lighter text.
                              ".dark &": darkChip(st.color),
                            }}
                          >
                            {deal.status}
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </>
  );
}
