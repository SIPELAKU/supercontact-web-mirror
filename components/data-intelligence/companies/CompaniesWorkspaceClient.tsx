"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, Tab, CircularProgress } from "@mui/material";
import { Plus, ListPlus, Save as SaveIcon, Printer, Radar, ListChecks, Trash2, Upload } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { PageTour } from "@/components/tour/PageTour";
import { TourButton } from "@/components/tour/TourButton";
import { COMPANY_PREVIEWS } from "@/components/tour/previews/CompanyPreviews";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { useReactToPrint } from "react-to-print";
import { PrintableTable } from "@/components/ui/printable-table";
import { CompanyStats } from "@/components/omnichannel";
import CompanyTable from "@/components/data-intelligence/company-table/CompanyTable";
import { themed } from "@/lib/constants/theme";
import CompanyFilterRail from "./CompanyFilterRail";
import ActiveFilterChips from "./ActiveFilterChips";
import CreateListModal from "@/components/data-intelligence/lists/CreateListModal";
import ImportCompaniesModal from "./ImportCompaniesModal";
import AddToListModal from "@/components/data-intelligence/lists/AddToListModal";
import AddSelectedToListModal from "@/components/data-intelligence/lists/AddSelectedToListModal";
import { useAuth } from "@/lib/context/AuthContext";
import { usePermission } from "@/lib/hooks/usePermission";
import { usePageTour } from "@/lib/hooks/usePageTour";
import { COMPANY_EMPTY_TOUR, COMPANY_TOUR } from "@/lib/tours/companies";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import {
    searchCompanyIntelligence,
    saveCompanyToCrm,
    bulkSaveCompaniesToCrm,
    getMyTargetCompanies,
    deleteTargetCompany,
} from "@/lib/api/company-intelligence";
import {
    CompanyIntelligenceItem,
    CompanyIntelligenceSearchPayload,
    MyTargetCompaniesSummary,
} from "@/lib/types/company-intelligence";
import { FilterCriteria, DEFAULT_FILTER_CRITERIA } from "@/lib/types/IndustryLeader";
import { useCompanyLists, useCompanyListMembers, useRemoveCompanyListMember } from "@/lib/hooks/useCompanyLists";
import {
    DISCOVER_SORT_COLUMNS,
    SAVED_SORT_COLUMNS,
    companySortParams,
    sameCompanySort,
    type CompanySortParams,
} from "./companySort";
import { CompanyListMemberItem } from "@/lib/types/company-list";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { exportAllPages } from "@/lib/utils/exportAllPages";

type WorkspaceTab = "discover" | "saved" | "lists";

function filterCriteriaToPayload(
    criteria: FilterCriteria,
    extra?: Partial<CompanyIntelligenceSearchPayload>
): CompanyIntelligenceSearchPayload {
    // Backend rejects a candidate outright when employee_count is unset and
    // EITHER bound is present (Google Maps/SerpAPI never fill headcount) -
    // sending the slider's default range on every search silently zeroed
    // out every freshly-discovered result, including the ones a kabupaten-
    // targeted Maps search exists specifically to surface. Only send the
    // bounds once the user has actually moved the slider off its default.
    const defaultRange = DEFAULT_FILTER_CRITERIA.employeeRange;
    const employeeRangeTouched =
        criteria.employeeRange.min !== defaultRange.min ||
        criteria.employeeRange.max !== defaultRange.max;

    return {
        industries: criteria.industries,
        locations: criteria.locations,
        kabupaten: criteria.kabupaten.length ? criteria.kabupaten : undefined,
        employee_min: employeeRangeTouched ? criteria.employeeRange.min : undefined,
        employee_max: employeeRangeTouched ? criteria.employeeRange.max : undefined,
        financial_status: criteria.financialStatuses,
        has_phone: criteria.hasPhone || undefined,
        has_domain: criteria.hasDomain || undefined,
        min_confidence: criteria.minConfidence || undefined,
        exclude_saved: criteria.excludeSaved || undefined,
        limit: 100,
        ...extra,
    };
}

// CompanyListMemberItem is a narrower shape than CompanyIntelligenceItem -
// this fills the gap so the SAME CompanyTable can render Discover/Saved/
// Lists rows with identical columns, per the "same visual language whether
// you're discovering or managing" goal.
function memberToCompanyItem(member: CompanyListMemberItem): CompanyIntelligenceItem {
    return {
        id: member.id,
        external_id: "",
        name: member.name,
        ticker: null,
        domain: member.domain,
        phone: null,
        email: null,
        description: "",
        industry: member.industry,
        location: member.location || "",
        employee_count: member.employee_count ?? 0,
        revenue: member.revenue,
        financial_status: member.financial_status || "",
        source: member.source || "",
        confidence_tier: null,
        match_score: 0,
        raw_data: null,
        organization_id: null,
        created_at: "",
    };
}

function parseFilterFromParam(raw: string | null): FilterCriteria {
    if (!raw) return DEFAULT_FILTER_CRITERIA;
    try {
        return { ...DEFAULT_FILTER_CRITERIA, ...JSON.parse(decodeURIComponent(raw)) };
    } catch {
        return DEFAULT_FILTER_CRITERIA;
    }
}

const criteriaEqual = (a: FilterCriteria, b: FilterCriteria) => JSON.stringify(a) === JSON.stringify(b);

export default function CompaniesWorkspaceClient() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { getToken, userProfile } = useAuth();
    const { confirm, confirmationPopup } = useConfirmationPopup();
    const { t, nav } = useT();
    const text = t.companies;
    // Save to CRM, Import CSV and Delete need the full "companies" grant; the
    // API refuses them for a read-only role (companies:read), so that role
    // does not see them at all.
    const { can } = usePermission();
    const canManage = can("companies");
    // Lists need their own grant: every list call asks for
    // data_intelligence:lists, so without it the Lists tab, "Save as List"
    // and "Add to List" are not shown.
    const canUseLists = can("data_intelligence:lists");
    const tabs: WorkspaceTab[] = canUseLists ? ["discover", "saved", "lists"] : ["discover", "saved"];

    // ===== Tab + shared filter state =====
    // Both live in this one orchestrator, not per-tab - that's what lets
    // "save current filters as a Dynamic List" work from anywhere in the
    // workspace (the Discover filter state never gets cleared switching
    // tabs), and what replaces sessionStorage with real, shareable URL
    // state (fixes the old stale-cache-on-back-navigation bug).
    const [activeTab, setActiveTabState] = useState<WorkspaceTab>(
        (searchParams.get("tab") as WorkspaceTab) || "discover"
    );
    const [filterCriteria, setFilterCriteria] = useState<FilterCriteria>(() =>
        parseFilterFromParam(searchParams.get("f"))
    );

    // Written straight into the address (Next.js reads it back into
    // useSearchParams at once). A router.replace first waits for the server,
    // and meanwhile the table's own address sync, built from the address it
    // still saw, wrote over it: "?tab=" was gone, so a reload went back to
    // Discover.
    useEffect(() => {
        const params = new URLSearchParams();
        params.set("tab", activeTab);
        if (!criteriaEqual(filterCriteria, DEFAULT_FILTER_CRITERIA)) {
            params.set("f", encodeURIComponent(JSON.stringify(filterCriteria)));
        }
        window.history.replaceState(null, "", `/data-intelligence/companies?${params.toString()}`);
    }, [activeTab, filterCriteria]);

    // The page guide is written for Discover. From another tab its button
    // switches there and opens it once the list has loaded; picking a tab in
    // the meantime calls that off.
    const [guideAfterLoad, setGuideAfterLoad] = useState(false);
    const setActiveTab = (tab: WorkspaceTab) => {
        setGuideAfterLoad(false);
        setActiveTabState(tab);
    };

    // A link to the Lists tab for an account without lists opens Discover.
    // Only once the profile is in: before that every permission reads false.
    useEffect(() => {
        if (userProfile && activeTab === "lists" && !canUseLists) setActiveTab("discover");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userProfile, activeTab, canUseLists]);

    // ===== Discover tab =====
    const [discoverCompanies, setDiscoverCompanies] = useState<CompanyIntelligenceItem[]>([]);
    const [discoverTotal, setDiscoverTotal] = useState(0);
    const [isDiscoverLoading, setIsDiscoverLoading] = useState(false);
    // The API's message ("" when it gave none); the table adds the fallback.
    const [discoverError, setDiscoverError] = useState<string | null>(null);
    const [discoverTableState, setDiscoverTableState] = useState<{
        pagination: { pageIndex: number; pageSize: number };
        globalFilter: string;
        sort: CompanySortParams;
    }>({
        pagination: { pageIndex: 0, pageSize: 20 },
        globalFilter: "",
        sort: {},
    });
    const [isBulkSaving, setIsBulkSaving] = useState(false);
    const [savingId, setSavingId] = useState<string | null>(null);
    // The last search answered: the guide has rows, or the empty list, to point at.
    const [discoverLoaded, setDiscoverLoaded] = useState(false);
    // Only the newest search fills the table: a filter change can send two
    // (the old page, then page 1) and the one answered last must not win.
    const discoverRequestRef = useRef(0);

    const fetchDiscover = useCallback(async () => {
        const request = ++discoverRequestRef.current;
        setIsDiscoverLoading(true);
        setDiscoverError(null);
        setDiscoverLoaded(false);
        try {
            const token = await getToken();
            const payload = {
                ...filterCriteriaToPayload(filterCriteria, {
                    page: discoverTableState.pagination.pageIndex + 1,
                    limit: discoverTableState.pagination.pageSize,
                    q: discoverTableState.globalFilter || "",
                }),
                ...discoverTableState.sort,
            };
            const response = await searchCompanyIntelligence(token, payload);
            if (request !== discoverRequestRef.current) return;
            setDiscoverCompanies(response.results);
            setDiscoverTotal(response.total);
            setDiscoverLoaded(true);
        } catch (err: any) {
            if (request !== discoverRequestRef.current) return;
            console.error("Failed to search companies:", err);
            setDiscoverError(err.message || "");
        } finally {
            if (request === discoverRequestRef.current) setIsDiscoverLoading(false);
        }
    }, [filterCriteria, discoverTableState, getToken]);

    // "All rows": every page of the current search, read from what is stored
    // only, so an export never starts a new outside search. The API gives at
    // most 300 matches, 100 a page.
    const handleDiscoverExport = async ({
        onProgress,
    }: {
        onProgress?: (fetched: number, total: number) => void;
    }): Promise<CompanyIntelligenceItem[]> => {
        const token = await getToken();
        return exportAllPages<CompanyIntelligenceItem>(
            async (page, limit) => {
                const payload = {
                    ...filterCriteriaToPayload(filterCriteria, {
                        page,
                        limit,
                        q: discoverTableState.globalFilter || "",
                    }),
                    ...discoverTableState.sort,
                };
                const response = await searchCompanyIntelligence(token, payload, { storedOnly: true });
                return { items: response.results, total: response.total };
            },
            onProgress,
            100
        );
    };

    useEffect(() => {
        if (activeTab === "discover") fetchDiscover();
    }, [activeTab, fetchDiscover]);

    const handleSaveToCrm = async (id: string) => {
        setSavingId(id);
        try {
            const token = await getToken();
            await saveCompanyToCrm(token, id);
            notify.success(text.discover.saved);
        } catch (err: any) {
            notify.error(err.message || text.discover.saveFailed);
        } finally {
            setSavingId(null);
        }
    };

    const handleBulkSaveToCrm = async (ids: string[], clearSelection: () => void) => {
        if (ids.length === 0) return;
        setIsBulkSaving(true);
        try {
            const token = await getToken();
            await bulkSaveCompaniesToCrm(token, ids);
            notify.success(formatText(text.discover.savedSelected, { count: ids.length }));
            clearSelection();
        } catch (err: any) {
            notify.error(err.message || text.discover.saveSelectedFailed);
        } finally {
            setIsBulkSaving(false);
        }
    };

    // ===== Saved tab =====
    const [savedCompanies, setSavedCompanies] = useState<CompanyIntelligenceItem[]>([]);
    const [savedTotal, setSavedTotal] = useState(0);
    const [isSavedLoading, setIsSavedLoading] = useState(false);
    const [savedError, setSavedError] = useState<string | null>(null);
    const [savedSummary, setSavedSummary] = useState<MyTargetCompaniesSummary | undefined>(undefined);
    const [savedTableState, setSavedTableState] = useState<{
        pagination: { pageIndex: number; pageSize: number };
        globalFilter: string;
        sort: CompanySortParams;
    }>({
        pagination: { pageIndex: 0, pageSize: 10 },
        globalFilter: "",
        sort: {},
    });

    const fetchSaved = useCallback(async () => {
        setIsSavedLoading(true);
        setSavedError(null);
        try {
            const token = await getToken();
            const data = await getMyTargetCompanies(token, {
                industry: filterCriteria.industries,
                location: filterCriteria.locations,
                sources: filterCriteria.sourcesSaved,
                search: savedTableState.globalFilter || "",
                page: savedTableState.pagination.pageIndex + 1,
                limit: savedTableState.pagination.pageSize,
                ...savedTableState.sort,
            });
            setSavedCompanies(data.data || []);
            setSavedTotal(data.meta.total);
            setSavedSummary(data.summary);
        } catch (err: any) {
            setSavedError(err.message || "");
        } finally {
            setIsSavedLoading(false);
        }
    }, [filterCriteria.industries, filterCriteria.locations, filterCriteria.sourcesSaved, savedTableState, getToken]);

    useEffect(() => {
        if (activeTab === "saved") fetchSaved();
    }, [activeTab, fetchSaved]);

    const handleDeleteSaved = (id: string) => {
        const company = savedCompanies.find((c) => c.id === id);
        confirm({
            variant: "danger",
            title: text.saved.deleteTitle,
            description: formatText(text.saved.deleteDescription, {
                company: company?.name || text.saved.thisCompany,
            }),
            confirmText: text.saved.delete,
            cancelText: text.cancel,
            onConfirm: async () => {
                try {
                    const token = await getToken();
                    await deleteTargetCompany(token, id);
                    notify.success(text.saved.deleted);
                    fetchSaved();
                } catch (err: any) {
                    notify.error(err.message || text.saved.deleteFailed);
                }
            },
        });
    };

    const handleBulkDeleteSaved = (ids: string[], clearSelection: () => void) => {
        if (ids.length === 0) return;
        confirm({
            variant: "danger",
            title: text.saved.deleteManyTitle,
            description: formatText(text.saved.deleteManyDescription, { count: ids.length }),
            confirmText: formatText(text.saved.deleteSelected, { count: ids.length }),
            cancelText: text.cancel,
            onConfirm: async () => {
                try {
                    const token = await getToken();
                    await Promise.all(ids.map((id) => deleteTargetCompany(token, id)));
                    notify.success(formatText(text.saved.deletedMany, { count: ids.length }));
                    clearSelection();
                    fetchSaved();
                } catch (err: any) {
                    notify.error(text.saved.deleteManyFailed);
                    fetchSaved();
                }
            },
        });
    };

    // "All rows" of the Saved tab: every page of its current search and
    // filters (the API allows 100 a page). A failure is thrown, so the export
    // window says the export failed instead of "nothing to export".
    const handleSavedExport = async ({
        onProgress,
    }: {
        onProgress?: (fetched: number, total: number) => void;
    }): Promise<CompanyIntelligenceItem[]> => {
        const token = await getToken();
        return exportAllPages<CompanyIntelligenceItem>(
            async (page, limit) => {
                const data = await getMyTargetCompanies(token, {
                    industry: filterCriteria.industries,
                    location: filterCriteria.locations,
                    sources: filterCriteria.sourcesSaved,
                    search: savedTableState.globalFilter || "",
                    page,
                    limit,
                    ...savedTableState.sort,
                });
                return { items: data.data || [], total: data.meta?.total || 0 };
            },
            onProgress,
            100
        );
    };

    const printableRef = useRef<HTMLDivElement>(null);
    const handlePrint = useReactToPrint({ contentRef: printableRef, documentTitle: text.saved.printTitle });
    const printableColumns = [
        { header: text.table.name, accessorKey: "name" },
        { header: text.table.industry, accessorKey: "industry" },
        { header: text.table.location, accessorKey: "location" },
        { header: text.table.employees, accessorKey: "employee_count" },
        { header: text.saved.financialStatus, accessorKey: "financial_status" },
    ];

    // ===== Lists tab =====
    const [selectedListId, setSelectedListId] = useState<string | null>(searchParams.get("list"));
    const { data: listsResponse, isLoading: isListsLoading, refetch: refetchLists } = useCompanyLists(
        { limit: 100 },
        { enabled: canUseLists }
    );
    const lists = listsResponse?.data || [];
    // A list's sort; none keeps the API's order (last added first).
    const [listSort, setListSort] = useState<CompanySortParams>({});
    const {
        data: membersResponse,
        isLoading: isMembersLoading,
        isError: isMembersError,
        error: membersError,
        refetch: refetchMembers,
    } = useCompanyListMembers(activeTab === "lists" && canUseLists ? selectedListId : null, {
        limit: 100,
        ...listSort,
    });
    const listMembers = (membersResponse?.data || []).map(memberToCompanyItem);
    const removeMemberMutation = useRemoveCompanyListMember();

    useEffect(() => {
        if (activeTab === "lists" && !selectedListId && lists.length > 0) {
            setSelectedListId(lists[0].id);
        }
    }, [activeTab, lists, selectedListId]);

    const selectedList = lists.find((l) => l.id === selectedListId) || null;

    const handleRemoveMember = (crmCompanyId: string, name: string) => {
        if (!selectedListId) return;
        confirm({
            variant: "danger",
            title: text.lists.removeTitle,
            description: formatText(text.lists.removeDescription, { name }),
            confirmText: text.lists.remove,
            cancelText: text.cancel,
            onConfirm: async () => {
                try {
                    await removeMemberMutation.mutateAsync({ id: selectedListId, crmCompanyId });
                    notify.success(text.lists.removed, { description: formatText(text.lists.removedDescription, { name }) });
                    refetchMembers();
                    refetchLists();
                } catch (err: any) {
                    notify.error(text.error, { description: handleError(err, "Remove Member") });
                }
            },
        });
    };

    // ===== Modals =====
    const [showImportCompanies, setShowImportCompanies] = useState(false);
    const [showCreateList, setShowCreateList] = useState(false);
    const [createListDefaultType, setCreateListDefaultType] = useState<"static" | "dynamic">("static");
    const [showAddToSelectedList, setShowAddToSelectedList] = useState(false);
    const [showAddSelectedToList, setShowAddSelectedToList] = useState(false);
    const [addToListIds, setAddToListIds] = useState<string[]>([]);
    const bulkClearSelectionRef = useRef<() => void>(() => {});

    const openCreateList = (defaultType: "static" | "dynamic") => {
        setCreateListDefaultType(defaultType);
        setShowCreateList(true);
    };

    const openAddSelectedToList = (ids: string[], clearSelection: () => void) => {
        setAddToListIds(ids);
        bulkClearSelectionRef.current = clearSelection;
        setShowAddSelectedToList(true);
    };

    const handleRowClick = (row: CompanyIntelligenceItem, source: "search" | "saved") => {
        router.push(`/data-intelligence/company/${row.id}?source=${source}`);
    };

    const tour = usePageTour(discoverCompanies.length === 0 ? COMPANY_EMPTY_TOUR : COMPANY_TOUR, {
        ready: activeTab === "discover" && discoverLoaded,
    });
    const openGuide = () => {
        if (activeTab === "discover") {
            tour.start();
            return;
        }
        setDiscoverLoaded(false);
        setActiveTabState("discover");
        setGuideAfterLoad(true);
    };
    useEffect(() => {
        if (!guideAfterLoad || activeTab !== "discover" || !discoverLoaded) return;
        setGuideAfterLoad(false);
        // Two frames: the table draws the rows that just arrived.
        requestAnimationFrame(() => requestAnimationFrame(() => tour.start()));
    }, [guideAfterLoad, activeTab, discoverLoaded, tour]);

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={nav("Companies")}
                titleAction={
                    tour.enabled && (
                        <TourButton
                            ref={tour.buttonRef}
                            onClick={openGuide}
                            disabled={activeTab === "discover" && !discoverLoaded}
                        />
                    )
                }
                breadcrumbs={[{ label: nav("Data Intelligence") }, { label: nav("Companies") }]}
                actions={
                    activeTab === "lists" && canUseLists ? (
                        <AppButton
                            variantStyle="primary"
                            onClick={() => openCreateList("static")}
                            startIcon={<Plus size={16} />}
                        >
                            {text.lists.create}
                        </AppButton>
                    ) : undefined
                }
            />
            <PageTour tour={tour} text={t.tour.companies} previews={COMPANY_PREVIEWS} />

            <Tabs
                value={tabs.includes(activeTab) ? activeTab : false}
                onChange={(_, val) => setActiveTab(val)}
                sx={{
                    minHeight: "unset",
                    padding: "4px",
                    backgroundColor: themed("field", "#f0f2f5"),
                    borderRadius: "8px",
                    display: "inline-flex",
                    "& .MuiTabs-indicator": { display: "none" },
                }}
            >
                {tabs.map((tab) => (
                    <Tab
                        key={tab}
                        label={text.tabs[tab]}
                        value={tab}
                        data-tour={tab === "saved" ? "company-tab-saved" : tab === "lists" ? "company-tab-lists" : undefined}
                        disableRipple
                        sx={{
                            textTransform: "none",
                            fontWeight: 500,
                            minHeight: "32px",
                            minWidth: "auto",
                            padding: "6px 16px",
                            borderRadius: "6px",
                            fontSize: "14px",
                            color: themed("muted", "#64748B"),
                            transition: "all 0.2s",
                            "&.Mui-selected": {
                                color: themed("text", "#0F172A"),
                                backgroundColor: themed("raised", "#FFFFFF"),
                                boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.06)",
                            },
                        }}
                    />
                ))}
            </Tabs>

            {activeTab === "discover" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                    <div className="lg:col-span-1" data-tour="company-filters">
                        <CompanyFilterRail mode="discover" filterCriteria={filterCriteria} onChange={setFilterCriteria} />
                    </div>
                    <div className="space-y-4 lg:col-span-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <ActiveFilterChips mode="discover" filterCriteria={filterCriteria} onChange={setFilterCriteria} />
                            <div className="ml-auto flex items-center gap-3">
                                {canManage && (
                                    <AppButton
                                        data-tour="company-import"
                                        variantStyle="outline"
                                        onClick={() => setShowImportCompanies(true)}
                                        startIcon={<Upload size={16} />}
                                    >
                                        {text.discover.import}
                                    </AppButton>
                                )}
                                {canUseLists && (
                                    <AppButton
                                        data-tour="company-save-list"
                                        variantStyle="outline"
                                        onClick={() => openCreateList("dynamic")}
                                        startIcon={<ListPlus size={16} />}
                                    >
                                        {text.discover.saveAsList}
                                    </AppButton>
                                )}
                            </div>
                        </div>
                        <p className="text-sm text-gray-500">
                            {isDiscoverLoading ? text.discover.searching : formatText(text.discover.found, { count: discoverTotal })}
                        </p>
                        <CompanyTable
                            tableId="companies-discover"
                            companies={discoverCompanies}
                            isLoading={isDiscoverLoading}
                            isError={discoverError !== null}
                            errorMessage={discoverError || undefined}
                            onRetry={fetchDiscover}
                            emptyStateTitle={text.table.emptyTitle}
                            emptyStateDescription={text.table.emptyDescription}
                            rowCount={discoverTotal}
                            enableColumnFilters={false}
                            sortableColumns={DISCOVER_SORT_COLUMNS}
                            onStateChange={(s) =>
                                setDiscoverTableState({
                                    pagination: s.pagination,
                                    globalFilter: s.globalFilter || "",
                                    sort: companySortParams(s.sorting, DISCOVER_SORT_COLUMNS),
                                })
                            }
                            // The filters live outside the table: a new filter
                            // starts again at page 1, which is also the only
                            // page that searches outside sources.
                            resetPageKey={JSON.stringify(filterCriteriaToPayload(filterCriteria))}
                            onExportRequest={handleDiscoverExport}
                            onRowClick={(row) => handleRowClick(row, "search")}
                            // Saving is the only thing to select rows for here,
                            // so a read-only role gets no checkboxes either.
                            rowSelection={canManage ? "multi" : "none"}
                            rowActions={
                                canManage
                                    ? [
                                          {
                                              id: "save-to-crm",
                                              label: text.discover.save,
                                              icon: <SaveIcon size={16} />,
                                              isLoading: (row) => savingId === row.id,
                                              onClick: (row) => handleSaveToCrm(row.id),
                                          },
                                      ]
                                    : undefined
                            }
                            renderBulkActions={
                                canManage
                                    ? ({ selectedRows, clearSelection }) => (
                                          <AppButton
                                              variantStyle="primary"
                                              disabled={isBulkSaving}
                                              startIcon={<SaveIcon size={16} />}
                                              onClick={() =>
                                                  handleBulkSaveToCrm(selectedRows.map((r) => r.id), clearSelection)
                                              }
                                          >
                                              {isBulkSaving
                                                  ? text.discover.saving
                                                  : formatText(text.discover.saveSelected, { count: selectedRows.length })}
                                          </AppButton>
                                      )
                                    : undefined
                            }
                        />
                    </div>
                </div>
            )}

            {activeTab === "saved" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                    <div className="lg:col-span-1">
                        <CompanyFilterRail mode="saved" filterCriteria={filterCriteria} onChange={setFilterCriteria} />
                    </div>
                    <div className="space-y-4 lg:col-span-3">
                        <ActiveFilterChips mode="saved" filterCriteria={filterCriteria} onChange={setFilterCriteria} />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <CompanyStats summary={savedSummary} />
                        </div>
                        <CompanyTable
                            tableId="companies-saved"
                            companies={savedCompanies}
                            isLoading={isSavedLoading}
                            isError={savedError !== null}
                            errorMessage={savedError || text.saved.loadFailed}
                            onRetry={fetchSaved}
                            emptyStateTitle={text.saved.emptyTitle}
                            emptyStateDescription={text.saved.emptyDescription}
                            rowCount={savedTotal}
                            enableColumnFilters={false}
                            sortableColumns={SAVED_SORT_COLUMNS}
                            onStateChange={(s) =>
                                setSavedTableState({
                                    pagination: s.pagination,
                                    globalFilter: s.globalFilter || "",
                                    sort: companySortParams(s.sorting, SAVED_SORT_COLUMNS),
                                })
                            }
                            // The facet rail's filters live outside the table -
                            // when any of them changes, snap back to page 0 or a
                            // stale pageIndex requests a page the narrowed set no
                            // longer has and shows a bogus "No saved companies".
                            resetPageKey={JSON.stringify([
                                filterCriteria.industries,
                                filterCriteria.locations,
                                filterCriteria.sourcesSaved,
                            ])}
                            onExportRequest={handleSavedExport}
                            onRowClick={(row) => handleRowClick(row, "saved")}
                            renderTopLeftToolbar={() => (
                                <AppButton
                                    variantStyle="outline"
                                    color="gray"
                                    onClick={handlePrint}
                                    startIcon={<Printer size={16} />}
                                >
                                    <span className="hidden sm:inline">{text.saved.print}</span>
                                </AppButton>
                            )}
                            rowActions={
                                canManage
                                    ? [
                                          {
                                              id: "delete",
                                              label: text.saved.delete,
                                              icon: <Trash2 size={16} />,
                                              destructive: true,
                                              onClick: (row) => handleDeleteSaved(row.id),
                                          },
                                      ]
                                    : undefined
                            }
                            renderBulkActions={
                                canUseLists || canManage
                                    ? ({ selectedRows, clearSelection }) => (
                                          <>
                                              {canUseLists && (
                                                  <AppButton
                                                      variantStyle="outline"
                                                      startIcon={<ListPlus size={16} />}
                                                      onClick={() =>
                                                          openAddSelectedToList(selectedRows.map((r) => r.id), clearSelection)
                                                      }
                                                  >
                                                      {text.saved.addToList}
                                                  </AppButton>
                                              )}
                                              {canManage && (
                                                  <AppButton
                                                      variantStyle="danger"
                                                      onClick={() =>
                                                          handleBulkDeleteSaved(selectedRows.map((r) => r.id), clearSelection)
                                                      }
                                                  >
                                                      {formatText(text.saved.deleteSelected, { count: selectedRows.length })}
                                                  </AppButton>
                                              )}
                                          </>
                                      )
                                    : undefined
                            }
                        />
                    </div>
                </div>
            )}

            {activeTab === "lists" && canUseLists && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                    <div className="lg:col-span-1">
                        <div className="rounded-2xl border border-gray-200 bg-white p-4">
                            <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-400">{text.lists.mine}</h3>
                            {isListsLoading ? (
                                <div className="flex justify-center py-6">
                                    <CircularProgress size={20} />
                                </div>
                            ) : lists.length === 0 ? (
                                <EmptyState
                                    icon={ListPlus}
                                    title={text.lists.emptyTitle}
                                    description={text.lists.emptyDescription}
                                    action={{ label: text.lists.create, onClick: () => openCreateList("static"), icon: <Plus size={16} /> }}
                                />
                            ) : (
                                <div className="space-y-1">
                                    {lists.map((list) => (
                                        <button
                                            key={list.id}
                                            onClick={() => setSelectedListId(list.id)}
                                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                                                selectedListId === list.id
                                                    ? "bg-[#EEF2FD] font-medium text-[#5479EE]"
                                                    : "text-gray-600 hover:bg-gray-50"
                                            }`}
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                {list.list_type === "dynamic" ? (
                                                    <Radar size={14} className="shrink-0" />
                                                ) : (
                                                    <ListChecks size={14} className="shrink-0" />
                                                )}
                                                <span className="truncate">{list.name}</span>
                                            </span>
                                            <span className="shrink-0 text-xs text-gray-400">{list.member_count}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-4 lg:col-span-3">
                        {selectedList && (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold text-gray-900">{selectedList.name}</h2>
                                    {selectedList.description && (
                                        <p className="text-sm text-gray-500">{selectedList.description}</p>
                                    )}
                                </div>
                                {selectedList.list_type === "static" && (
                                    <AppButton
                                        variantStyle="outline"
                                        onClick={() => setShowAddToSelectedList(true)}
                                        startIcon={<Plus size={16} />}
                                    >
                                        {text.lists.addCompanies}
                                    </AppButton>
                                )}
                            </div>
                        )}

                        {selectedList?.list_type === "dynamic" && (
                            <p className="rounded-lg bg-[#5479EE10] px-4 py-3 text-sm text-[#5479EE]">
                                {text.lists.dynamicNote}
                            </p>
                        )}

                        <CompanyTable
                            tableId="companies-lists"
                            companies={listMembers}
                            isLoading={isMembersLoading}
                            isError={isMembersError}
                            errorMessage={membersError instanceof Error ? membersError.message : undefined}
                            onRetry={() => refetchMembers()}
                            rowCount={listMembers.length}
                            enableColumnFilters={false}
                            sortableColumns={SAVED_SORT_COLUMNS}
                            onStateChange={(s) => {
                                const next = companySortParams(s.sorting, SAVED_SORT_COLUMNS);
                                setListSort((prev) => (sameCompanySort(prev, next) ? prev : next));
                            }}
                            rowSelection="none"
                            emptyStateTitle={text.lists.noCompanies}
                            emptyStateDescription={
                                selectedList?.list_type === "dynamic"
                                    ? text.lists.noMatches
                                    : text.lists.noMembers
                            }
                            emptyStateAction={
                                selectedList?.list_type === "static"
                                    ? { label: text.lists.addCompanies, onClick: () => setShowAddToSelectedList(true), icon: <Plus size={16} /> }
                                    : undefined
                            }
                            onRowClick={(row) => handleRowClick(row, "saved")}
                            rowActions={[
                                {
                                    id: "remove",
                                    label: text.lists.remove,
                                    icon: <Trash2 size={16} />,
                                    destructive: true,
                                    onClick: (row) => handleRemoveMember(row.id, row.name),
                                },
                            ]}
                        />
                    </div>
                </div>
            )}

            {/* Hidden printable table for Saved tab's Print PDF */}
            <div style={{ display: "none" }}>
                <PrintableTable ref={printableRef} title={text.saved.printTitle} columns={printableColumns} data={savedCompanies} />
            </div>

            <ImportCompaniesModal
                open={showImportCompanies}
                onClose={() => setShowImportCompanies(false)}
                // Imported rows land in the tenant-private intelligence cache,
                // which is what the Discover search surfaces.
                onSuccess={fetchDiscover}
            />
            {canUseLists && (
                <CreateListModal
                    open={showCreateList}
                    onClose={() => setShowCreateList(false)}
                    onSuccess={() => refetchLists()}
                    defaultListType={createListDefaultType}
                    // Always the live Discover filter state, regardless of how
                    // the modal was opened - the modal itself only cares about
                    // this once the user has Dynamic selected, so gating it on
                    // createListDefaultType here would wrongly show "no
                    // filters available" if someone opens via "Create List"
                    // (defaults to Static) and then switches to Dynamic inside
                    // the modal while real filters exist.
                    currentFilter={filterCriteriaToPayload(filterCriteria)}
                />
            )}
            {canUseLists && selectedListId && (
                <AddToListModal
                    open={showAddToSelectedList}
                    listId={selectedListId}
                    existingMemberIds={listMembers.map((m) => m.id)}
                    onClose={() => setShowAddToSelectedList(false)}
                    onSuccess={() => {
                        refetchMembers();
                        refetchLists();
                    }}
                />
            )}
            {canUseLists && (
                <AddSelectedToListModal
                    open={showAddSelectedToList}
                    crmCompanyIds={addToListIds}
                    onClose={() => setShowAddSelectedToList(false)}
                    onSuccess={() => {
                        bulkClearSelectionRef.current();
                        fetchSaved();
                    }}
                />
            )}
            {confirmationPopup}
        </div>
    );
}
