"use client";

// components/quotation/QuotationApprovalsClient.tsx
//
// The tenant approval queue (Phase 4, spec I6): every quotation waiting on
// someone who holds `quotations:approve`, with the two numbers that decide the
// answer - the worst effective discount and the worst line margin at the
// moment it was submitted.
//
// Gated on `quotations:approve` with <AccessDenied/> for everyone else, and
// the sidebar entry carries the same grant, so a Staff seller never sees the
// screen exists. That is belt-and-braces: `GET /quotations/approvals` requires
// the same permission server-side.
//
// A17 is visible here rather than hidden: a row the CALLER submitted arrives
// with `can_decide: false` from the server, and its buttons are disabled with
// the reason spelled out.
//
// With ONE exception, which is the owner's 5 Sep 2026 amendment: a tenant with
// no second `quotations:approve` holder routes the request to its own
// requester, the row carries `self_approved`, and the server ACCEPTS that
// decision - so `can_decide` comes back true and the buttons are live. Without
// that, every staging tenant and production's Superjob would sit on a queue
// they can look at and never clear.

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Chip } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Check, ShieldQuestion, X } from "lucide-react";
import { format } from "date-fns";
import { AppTextarea } from "@/components/ui/app-textarea";
import { EmptyState } from "@/components/ui/empty-state";
import AccessDenied from "@/components/settings/AccessDenied";
import PageHeader from "@/components/ui/page-header";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import { PageTour } from "@/components/tour/PageTour";
import { TourButton } from "@/components/tour/TourButton";
import { QUOTATION_APPROVAL_PREVIEWS } from "@/components/tour/previews/QuotationApprovalPreviews";
import { useAuth } from "@/lib/context/AuthContext";
import { approvalChip } from "@/lib/constants/quotation-status";
import { usePageTour } from "@/lib/hooks/usePageTour";
import { usePermission } from "@/lib/hooks/usePermission";
import { QUOTATION_APPROVAL_EMPTY_TOUR, QUOTATION_APPROVAL_TOUR } from "@/lib/tours/quotationApprovals";
import { decideQuotationApproval, fetchApprovalQueue } from "@/lib/api/quotations";
import { formatMoney, formatPercent } from "@/lib/helper/currency";
import { notify } from "@/lib/notifications";
import { useSalesChanged } from "@/lib/store/salesChanges";
import { mapQuotationException } from "@/lib/utils/quotation-errors";
import type {
  QuotationApprovalQueueItem,
  QuotationApprovalStatus,
} from "@/lib/types/Quotation";
import type { Language } from "@/lib/constants/i18n";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

// MUST equal the SuperTable batch size, or the lazy footer asks for page 2 of
// 25 while showing 10 and rows 11-25 vanish without a trace.
const PAGE_LIMIT = 25;

function safeDateTime(value: string | null | undefined, language: Language): string {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : format(date, "dd MMM yyyy HH:mm", { locale: dateFnsLocale(language) });
}

export default function QuotationApprovalsClient() {
  const router = useRouter();
  const { can } = usePermission();
  const { getToken } = useAuth();
  const { t, language } = useT();
  const text = t.quotations.approvals;
  const statusLabel = useCallback(
    (status: string) => text.statuses[status as QuotationApprovalStatus] ?? status,
    [text]
  );

  const allowed = can("quotations:approve");

  const [page, setPage] = useState(1);
  // A BOOLEAN, not a status select. SuperTable announces its state on mount
  // with no filter set, so a `select` defaulting to "pending" would be cleared
  // to "all" the instant the table mounted. A boolean announces `false`, which
  // IS the wanted default - the same reason every catalogue manager uses
  // `include_inactive` rather than a status dropdown.
  const [includeDecided, setIncludeDecided] = useState(false);
  // Wired all the way to the server. The table is declared `manualFiltering` /
  // `manualSorting`, which turns MRT's own filter and sort row models OFF - so
  // a search box or a sortable header that is not forwarded does NOTHING at
  // all, which the SuperTable README names as worse than offering neither.
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  // Bumped after every decision so the lazy list restarts from batch 1: a
  // decided row leaves the `pending` queue, and leaving it on screen would
  // invite a second decision the server answers 409 APPROVAL_ALREADY_DECIDED.
  const [mutationSeq, setMutationSeq] = useState(0);
  // The assistant submitted or recalled a quotation.
  useSalesChanged(["quotation"], () => setMutationSeq((n) => n + 1));
  // The decision in flight, and the comment it will be recorded with.
  //
  // Deliberately the plain <ConfirmationPopup> and NOT `useConfirmationPopup`:
  // that hook renders the popup itself and accepts no children, so the comment
  // field would have had to live on the page BEHIND the modal - out of reach
  // at exactly the moment the approver is deciding. The comment belongs in the
  // dialog that asks the question (spec I6).
  const [decisionTarget, setDecisionTarget] = useState<
    { row: QuotationApprovalQueueItem; approved: boolean } | null
  >(null);
  const [note, setNote] = useState("");
  const [isDeciding, setIsDeciding] = useState(false);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: [
      "quotation-approvals",
      page,
      includeDecided,
      search,
      sortBy,
      sortOrder,
      mutationSeq,
    ],
    queryFn: async () =>
      fetchApprovalQueue(await getToken(), {
        page,
        limit: PAGE_LIMIT,
        // Omitted entirely when the box is ticked: the API treats a missing
        // `status` as "every status", so nothing has to enumerate the four.
        status: includeDecided ? undefined : "pending",
        // `undefined`, never "": `buildQuery`-style clients drop the key
        // entirely, and a blank search must mean "no search" rather than
        // "match the empty string".
        search: search.trim() || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      }),
    enabled: allowed,
  });

  const rows: QuotationApprovalQueueItem[] = data?.approvals ?? [];

  // Called before the AccessDenied return below, as hooks must be; without the
  // permission it is never ready, so it never opens.
  const hasLoaded = allowed && !isLoading && !isError;
  const tour = usePageTour(rows.length === 0 ? QUOTATION_APPROVAL_EMPTY_TOUR : QUOTATION_APPROVAL_TOUR, {
    ready: hasLoaded,
  });

  const handleStateChange = useCallback((state: SuperTableState) => {
    setPage(state.pagination.pageIndex + 1);
    setIncludeDecided(Boolean(state.filters?.include_decided));
    setSearch(state.globalFilter || "");
    const sort = state.sorting?.[0];
    setSortBy(sort?.id);
    setSortOrder(sort?.desc === false ? "asc" : "desc");
  }, []);

  const decide = (row: QuotationApprovalQueueItem, approved: boolean) => {
    setNote("");
    setDecisionTarget({ row, approved });
  };

  const handleConfirmDecision = async () => {
    if (!decisionTarget) return;
    const { row, approved } = decisionTarget;
    setIsDeciding(true);
    try {
      const token = await getToken();
      await decideQuotationApproval(token, row.quotation_id, approved, note);
      notify.success(
        formatText(approved ? t.quotations.toasts.approved : t.quotations.toasts.rejected, {
          number: row.quotation_number,
        })
      );
      setDecisionTarget(null);
      setNote("");
    } catch (error: any) {
      // `APPROVAL_ALREADY_DECIDED` is the common one: two approvers open the
      // queue and one of them is a few seconds later. It is a fact about the
      // world, not a fault - so the message is shown and the list is
      // refreshed either way, which is what removes the stale row.
      notify.error(text.decideFailed, {
        description: mapQuotationException(error).message,
      });
      setDecisionTarget(null);
    } finally {
      setIsDeciding(false);
      setMutationSeq((n) => n + 1);
    }
  };

  const columns = useMemo<MRT_ColumnDef<QuotationApprovalQueueItem>[]>(
    () => [
      {
        accessorKey: "quotation_number",
        header: text.columns.quotation,
        size: 170,
        Cell: ({ row }) => (
          <button
            type="button"
            className="text-left font-medium text-[#5479EE] hover:underline"
            onClick={() => router.push(`/sales/quotation/${row.original.quotation_id}`)}
          >
            {row.original.quotation_number}
          </button>
        ),
      },
      {
        id: "customer_name",
        accessorFn: (row) => row.customer_name || "-",
        header: text.columns.customer,
        size: 200,
        // NOT in the server's sort allow-list, and `apply_sort` falls back
        // to the default order on an unknown key rather than answering 400
        // - so the arrow would look like it worked. No arrow instead.
        enableSorting: false,
      },
      {
        id: "grand_total",
        // COMMERCIAL Phase 5 (spec I1). `QuotationApprovalQueueItem` has always
        // carried `currency`; the approver now reads the amount in the money the
        // quotation is actually written in - an approval decided against "Rp 3"
        // for a USD 3.20 line is a decision made on a wrong number.
        accessorFn: (row) => formatMoney(row.grand_total, row.currency),
        header: text.columns.value,
        size: 140,
        muiTableBodyCellProps: { align: "right" },
        muiTableHeadCellProps: { align: "right" },
      },
      {
        id: "requester_name",
        accessorFn: (row) => row.requester_name || "-",
        header: text.columns.requester,
        size: 170,
        // NOT in the server's sort allow-list, and `apply_sort` falls back
        // to the default order on an unknown key rather than answering 400
        // - so the arrow would look like it worked. No arrow instead.
        enableSorting: false,
      },
      {
        id: "requested_at",
        accessorFn: (row) => safeDateTime(row.requested_at, language),
        header: text.columns.requestedAt,
        size: 170,
      },
      {
        id: "trigger_reason",
        accessorFn: (row) =>
          text.reasons[row.trigger_reason as keyof typeof text.reasons] ?? row.trigger_reason,
        header: text.columns.trigger,
        size: 140,
        // NOT in the server's sort allow-list, and `apply_sort` falls back
        // to the default order on an unknown key rather than answering 400
        // - so the arrow would look like it worked. No arrow instead.
        enableSorting: false,
      },
      {
        id: "requested_max_percent",
        // "-" and not "0%": a null measure means the band did not fire, which
        // is a different fact from a zero discount.
        accessorFn: (row) =>
          row.requested_max_percent ? `${formatPercent(row.requested_max_percent)}%` : "-",
        header: text.columns.worstDiscount,
        size: 150,
        muiTableBodyCellProps: { align: "right" },
        muiTableHeadCellProps: { align: "right" },
      },
      {
        id: "requested_min_margin_percent",
        accessorFn: (row) =>
          row.requested_min_margin_percent
            ? `${formatPercent(row.requested_min_margin_percent)}%`
            : "-",
        header: text.columns.lowestMargin,
        size: 150,
        muiTableBodyCellProps: { align: "right" },
        muiTableHeadCellProps: { align: "right" },
      },
      {
        id: "status",
        accessorFn: (row) => statusLabel(row.status),
        header: text.columns.status,
        size: 130,
        enableSorting: false,
        Cell: ({ row }) => {
          // A17: a self-approval is never the plain green chip (approvalChip).
          const chip = approvalChip(row.original.status, !!row.original.self_approved);
          return (
            // The page guide points at the cell (lib/tours/quotationApprovals.ts).
            <span data-tour="approval-status" className="inline-flex">
              <Chip
                label={chip.label === "selfApproved" ? text.selfApproved : statusLabel(chip.label)}
                color={chip.color}
                size="small"
              />
            </span>
          );
        },
      },
    ],
    [router, text, language, statusLabel]
  );

  if (!allowed) return <AccessDenied />;

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-6">
      <PageHeader
        title={text.title}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        breadcrumbs={[
          { label: t.quotations.breadcrumbSales },
          { label: t.quotations.breadcrumbBuilder, href: "/sales/quotation" },
          { label: text.breadcrumb },
        ]}
      />
      <PageTour tour={tour} text={t.tour.quotationApprovals} previews={QUOTATION_APPROVAL_PREVIEWS} />

      <div className="mb-4 rounded-lg border-l-4 border-l-amber-500 bg-amber-50 p-4 text-sm">
        <p className="font-medium">{text.intro.lead}</p>
        <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-muted-foreground">
          <li>{text.intro.selfRule}</li>
          <li>{text.intro.approvedMeans}</li>
          <li>{text.intro.rejectedMeans}</li>
        </ul>
      </div>

      <SuperTable<QuotationApprovalQueueItem>
        tableId="quotation-approvals-table"
        entityLabel={text.entity}
        searchPlaceholder={text.search}
        columns={columns}
        data={rows}
        getRowId={(row) => row.approval_id}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={text.loadFailed}
        onRetry={() => refetch()}
        rowCount={typeof data?.total === "number" ? data.total : undefined}
        manualPagination
        manualFiltering
        manualSorting
        onStateChange={handleStateChange}
        resetPageKey={mutationSeq}
        filters={[
          {
            id: "include_decided",
            label: text.includeDecided,
            type: "boolean",
          },
        ]}
        rowActions={[
          {
            id: "approve",
            label: t.quotations.actions.approve,
            icon: <Check size={16} />,
            hidden: (row) => row.status !== "pending",
            // A string here becomes the readable reason under the label, so
            // "you cannot approve your own request" reaches keyboard and
            // screen-reader users too - not only a hover tooltip.
            disabled: (row) =>
              row.can_decide
                ? false
                : text.approveBlocked,
            onClick: (row) => decide(row, true),
          },
          {
            id: "reject",
            label: t.quotations.actions.reject,
            icon: <X size={16} />,
            destructive: true,
            hidden: (row) => row.status !== "pending",
            disabled: (row) =>
              row.can_decide
                ? false
                : text.rejectBlocked,
            onClick: (row) => decide(row, false),
          },
        ]}
        renderEmptyState={({ hasActiveFilters, hasSearch }) => (
          <EmptyState
            icon={ShieldQuestion}
            title={
              hasActiveFilters || hasSearch ? text.emptyMatch : text.emptyPending
            }
            description={text.emptyDescription}
          />
        )}
        features={{
          pagination: true,
          globalFilter: true,
          sorting: true,
          columnFilters: false,
          urlSync: true,
          rowSelection: "none",
        }}
      />

      <ConfirmationPopup
        isOpen={!!decisionTarget}
        onClose={() => setDecisionTarget(null)}
        onConfirm={handleConfirmDecision}
        title={decisionTarget?.approved ? text.approveTitle : text.rejectTitle}
        description={formatText(
          decisionTarget?.approved ? text.approveDescription : text.rejectDescription,
          { number: decisionTarget?.row.quotation_number ?? "" }
        )}
        confirmText={decisionTarget?.approved ? t.quotations.actions.approve : t.quotations.actions.reject}
        cancelText={t.common.confirm.cancel}
        variant={decisionTarget?.approved ? "info" : "warning"}
        isLoading={isDeciding}
      >
        {/* The record of WHY. `activity_logs` is append-only under
            trg_activity_logs_immutable on all three tiers, so this note can
            never be edited afterwards - only compensated by a further row. */}
        <AppTextarea
          isBgWhite
          label={text.noteLabel}
          rows={3}
          placeholder={text.notePlaceholder}
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 1000))}
          inputProps={{ maxLength: 1000 }}
        />
      </ConfirmationPopup>
    </div>
  );
}
