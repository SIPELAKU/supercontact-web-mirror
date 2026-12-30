"use client"

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import AddContactModal from "@/components/contact/modal/AddContactModal";
import EditContactModal from "@/components/contact/modal/EditContactModal";
import { Contact } from "@/lib/models/types";
import { ImportFileModal } from "@/components/import-history/ImportFileModal";
import ImportHistoryModal from "@/components/import-history/ImportHistoryModal";
import { useImportDataChanged } from "@/lib/hooks/useImportDataChanged";
import { useContactChanged } from "@/lib/store/contactChanges";
import { useReactToPrint } from "react-to-print";
import { PrintableTable } from "@/components/ui/printable-table";
import PageHeader from "@/components/ui/page-header";
import { ContactTable } from "./ContactTable";
import { useDeleteContact, useDeleteAllContacts, useDuplicateContacts } from '@/lib/hooks/useContacts';
import { deleteContact } from "@/lib/api/contacts";
import { useAuth } from "@/lib/context/AuthContext";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { notify } from "@/lib/notifications";
import type { SuperTableState } from "@/components/ui/super-table";
import { contactSourceQuery } from "@/lib/constants/contact-source";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, pluralText } from "@/lib/utils/language";
import { exportAllPages } from "@/lib/utils/exportAllPages";
import { PageTour } from "@/components/tour/PageTour";
import { TourButton } from "@/components/tour/TourButton";
import { CONTACT_PREVIEWS } from "@/components/tour/previews/ContactPreviews";
import { usePageTour } from "@/lib/hooks/usePageTour";
import { CONTACT_EMPTY_TOUR, CONTACT_TOUR } from "@/lib/tours/contacts";
import { contactListQuery, type ContactFilters } from "./contactListQuery";

export const ContactClient = () => {
    const { t, language } = useT();
    const text = t.contacts;
    // Printable columns for PDF print
    const printableColumns = useMemo(
        () => [
            { header: text.columns.name, accessorKey: "name" },
            { header: text.columns.phone, accessorKey: "phone_number" },
            { header: text.columns.email, accessorKey: "email" },
            { header: text.columns.position, accessorKey: "position" },
            { header: text.columns.company, accessorKey: "company" },
            { header: text.columns.address, accessorKey: "address" },
        ],
        [text],
    );
    const router = useRouter();
    const { getToken } = useAuth();
    const deleteMutation = useDeleteContact();
    const deleteAllMutation = useDeleteAllContacts();
    const duplicateMutation = useDuplicateContacts();
    const componentRef = useRef<HTMLDivElement>(null);

    // --- Modal States ---
    const [openAdd, setOpenAdd] = useState(false);
    const [openEdit, setOpenEdit] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);
    const [openDeleteMultiple, setOpenDeleteMultiple] = useState(false);
    const [openImport, setOpenImport] = useState(false);
    const [openImportHistory, setOpenImportHistory] = useState(false);
    const [confirmAllOpen, setConfirmAllOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<Contact | null>(null);
    const [bulkDeleteContacts, setBulkDeleteContacts] = useState<Contact[]>([]);
    const [bulkClearSelection, setBulkClearSelection] = useState<(() => void) | null>(null);
    const [isBulkDeleting, setIsBulkDeleting] = useState(false);

    // --- Data State (server-side pagination + search) ---
    const [dataContact, setDataContact] = useState<Contact[]>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [loading, setLoading] = useState(false);
    // The API's message, or "" when it gave none (the table then shows
    // text.loadFailed in the current language); null = no error.
    const [error, setError] = useState<string | null>(null);
    // `loading` starts false, so on its own it cannot tell "not asked yet"
    // from "asked and got nothing". The guide waits for the first answer.
    const [loadedOnce, setLoadedOnce] = useState(false);

    // --- Current table state from SuperTable ---
    const currentPageRef = useRef(0);
    const currentPageSizeRef = useRef(25); // matches SuperTable's lazy batch
    const currentSearchRef = useRef("");
    const currentSortByRef = useRef<string | undefined>(undefined);
    const currentSortOrderRef = useRef<"asc" | "desc" | undefined>(undefined);
    // Phase 3 (spec A0.1 / E8): the three server-backed filters the toolbar
    // declares. Compared as a serialised string because two of them are ids
    // and the third is a LIST of ids, and a ref-per-filter would not tell us
    // "did anything change" in one comparison.
    const currentFiltersRef = useRef<ContactFilters>({});
    // Only the newest request may fill the table. On a reload with filters in
    // the URL the mount load (no filters) and the table's announced state
    // (with them) race; the unfiltered answer, slower because of its COUNT,
    // used to land last and replace the filtered rows under a still-active
    // filter chip.
    const requestSeqRef = useRef(0);
    const filtersKey = (filters: ContactFilters) =>
        [
            filters.customer_type_id ?? "",
            filters.region_id ?? "",
            (filters.tag_ids ?? []).join(","),
            filters.source ?? "",
        ].join("|");

    const loadData = useCallback(async (
        page: number,
        pageSize: number,
        search?: string,
        sortBy?: string,
        sortOrder?: "asc" | "desc",
        filters?: ContactFilters,
    ) => {
        const requestId = ++requestSeqRef.current;
        const isLatest = () => requestId === requestSeqRef.current;
        setLoading(true);
        setError(null);
        try {
            const token = await getToken();
            if (!token) throw new Error("No authentication token");

            const params = contactListQuery({ search, sortBy, sortOrder, filters });
            params.set("page", String(page + 1));
            params.set("limit", String(pageSize));
            // The total cannot change between batches of one query, and the
            // COUNT(*) that produces it re-runs the whole predicate over every
            // matching row. Lazy loading turned one page view into ~10
            // requests, so only the first of them needs to pay for it.
            if (page > 0) params.set("include_total", "false");

            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/contacts?${params.toString()}`,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                },
            );
            const json = await res.json();
            if (!isLatest()) return;
            const contacts = Array.isArray(json.data)
                ? json.data
                : Array.isArray(json.data?.contacts)
                    ? json.data.contacts
                    : [];
            // `null` when we asked the API to skip the count: keep the total
            // the first batch reported rather than resetting it to 0, which
            // would tell the table there is nothing more to load.
            const total = json.data?.total ?? json.total;
            if (typeof total === "number") setTotalCount(total);
            setDataContact(contacts);
        } catch (err: any) {
            if (!isLatest()) return;
            setError(err.message || "");
            setDataContact([]);
        } finally {
            if (isLatest()) {
                setLoading(false);
                setLoadedOnce(true);
            }
        }
    }, [getToken]);

    // Initial load
    useEffect(() => {
        loadData(0, 25);
    }, [loadData]);

    // --- SuperTable State Change Handler (server-side pagination + search + sorting) ---
    const handleStateChange = useCallback((state: SuperTableState) => {
        const newPageSize = state.pagination?.pageSize ?? 10;
        const newSearch = state.globalFilter ?? "";
        const sort = state.sorting?.[0];
        const newSortBy = sort?.id;
        const newSortOrder: "asc" | "desc" | undefined = sort
            ? (sort.desc ? "desc" : "asc")
            : undefined;

        const raw = (state.filters ?? {}) as Record<string, unknown>;
        // `tag_ids` arrives in BOTH shapes and only one of them is an array.
        // SuperTable's urlSync serialises a multiselect as `id:a|b`, so ONE
        // selected tag has no `|` and comes back from the URL as a plain
        // string (useUrlSync.ts:93-100). Reading only `Array.isArray` there
        // dropped the filter on reload while the chip still claimed it was
        // active - the "control that silently does nothing" this file's own
        // rationale says it is free of. Normalise both shapes.
        const rawTags = raw.tag_ids;
        const tagIds = Array.isArray(rawTags)
            ? (rawTags as string[]).filter(Boolean)
            : typeof rawTags === "string" && rawTags
                ? [rawTags]
                : undefined;
        const newFilters: ContactFilters = {
            customer_type_id: (raw.customer_type_id as string) || undefined,
            region_id: (raw.region_id as string) || undefined,
            tag_ids: tagIds && tagIds.length > 0 ? tagIds : undefined,
            source: contactSourceQuery(raw.source),
        };

        const searchChanged = newSearch !== currentSearchRef.current;
        const filtersChanged = filtersKey(newFilters) !== filtersKey(currentFiltersRef.current);
        // Reset to first page when the search term OR a filter changes: batch 7
        // of the previous predicate is not batch 7 of the new one.
        const newPage = searchChanged || filtersChanged ? 0 : (state.pagination?.pageIndex ?? 0);

        // Only refetch if server-side params actually changed
        if (
            newPage !== currentPageRef.current ||
            newPageSize !== currentPageSizeRef.current ||
            searchChanged ||
            filtersChanged ||
            newSortBy !== currentSortByRef.current ||
            newSortOrder !== currentSortOrderRef.current
        ) {
            currentPageRef.current = newPage;
            currentPageSizeRef.current = newPageSize;
            currentSearchRef.current = newSearch;
            currentSortByRef.current = newSortBy;
            currentSortOrderRef.current = newSortOrder;
            currentFiltersRef.current = newFilters;
            loadData(newPage, newPageSize, newSearch, newSortBy, newSortOrder, newFilters);
        }
    }, [loadData]);

    // --- Export handler: every page of the rows the table shows now ---
    // A failure is thrown: the export window then says the export failed,
    // instead of "nothing to export".
    const handleExportRequest = useCallback(async ({
        onProgress,
    }: {
        onProgress?: (fetched: number, total: number) => void;
    }) => {
        const token = await getToken();
        if (!token) throw new Error("No authentication token");

        const query = {
            search: currentSearchRef.current,
            sortBy: currentSortByRef.current,
            sortOrder: currentSortOrderRef.current,
            filters: currentFiltersRef.current,
        };
        let total = 0;

        return exportAllPages<Contact>(async (page, limit) => {
            const params = contactListQuery(query);
            params.set("page", String(page));
            params.set("limit", String(limit));
            // The total comes with the first page; counting again is slow.
            if (page > 1) params.set("include_total", "false");
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/contacts?${params.toString()}`,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                },
            );
            const json = await res.json();
            if (!res.ok || json?.success === false) {
                throw new Error(json?.error?.message || json?.message || "");
            }
            const contacts: Contact[] = Array.isArray(json.data?.contacts)
                ? json.data.contacts
                : Array.isArray(json.data) ? json.data : [];
            if (page === 1) total = json.data?.total ?? json.total ?? 0;
            return { items: contacts, total };
        }, onProgress);
    }, [getToken]);

    // --- Reload after a write ---
    // The table loads in lazy batches and only replaces a batch when its row
    // count or first/last id changes (useLazyRows' fingerprint), so an
    // in-place change - an edit, or a duplicate merged into an existing
    // contact - never showed until a hard reload. After every write the first
    // batch is fetched, and only THEN the table restarts from it, so the
    // restart commits the fresh rows (same pattern as useListRefresh).
    const [listVersion, setListVersion] = useState(0);
    const restartList = useCallback(async () => {
        currentPageRef.current = 0;
        await loadData(
            0,
            currentPageSizeRef.current,
            currentSearchRef.current,
            currentSortByRef.current,
            currentSortOrderRef.current,
            currentFiltersRef.current,
        );
        setListVersion((v) => v + 1);
    }, [loadData]);

    // The import dock (FE-1) saw a followed import finish while this page is
    // open: show its rows. Not on mount; the page loads its list itself.
    useImportDataChanged("contacts", restartList);
    // The assistant created or changed a contact.
    useContactChanged(restartList);

    // --- Handlers ---
    const handleEdit = (item: Contact) => {
        setSelectedItem(item);
        setOpenEdit(true);
    };

    const handleDelete = (item: Contact) => {
        setSelectedItem(item);
        setOpenDelete(true);
    };

    const handleDetail = (item: Contact) => {
        if (item.id) {
            router.push(`/contact/detail/${item.id}`);
        }
    };

    const handleBulkDelete = (contacts: Contact[], clearSelection: () => void) => {
        setBulkDeleteContacts(contacts);
        setBulkClearSelection(() => clearSelection);
        setOpenDeleteMultiple(true);
    };

    // Ported as-is from the deleted DeleteContactModal
    const handleConfirmDelete = async () => {
        if (!selectedItem) return;
        try {
            await deleteMutation.mutateAsync(selectedItem.id);
            restartList();
            setOpenDelete(false);
            notify.success(text.delete.success);
        } catch (err: any) {
            notify.error(err.message || text.delete.failed);
        }
    };

    // Ported as-is from the deleted DeleteMultipleContactModal (sequential
    // per-contact deletes with success/fail counting).
    const handleConfirmBulkDelete = async () => {
        if (!bulkDeleteContacts.length) {
            notify.error(text.bulkDelete.selectFirst);
            return;
        }

        setIsBulkDeleting(true);
        let successCount = 0;
        let failCount = 0;
        const failMessages: string[] = [];

        for (const contact of bulkDeleteContacts) {
            try {
                const token = await getToken();
                if (!token) throw new Error("No authentication token");
                await deleteContact(token, contact.id);
                successCount++;
            } catch (err: any) {
                const message = err?.message || text.bulkDelete.failedOne;
                failMessages.push(message);
                failCount++;
            }
        }

        setIsBulkDeleting(false);
        setOpenDeleteMultiple(false);
        bulkClearSelection?.();

        if (successCount > 0) {
            notify.success(formatText(text.bulkDelete.deleted, { count: successCount }));
        }
        if (failCount > 0) {
            notify.error(
                formatText(text.bulkDelete.failed, { count: failCount }) +
                (failMessages[0] ? `: ${failMessages[0]}` : "")
            );
        }

        restartList();
    };

    // The API keeps contacts still linked to a lead or a deal and answers how
    // many it deleted and kept; the user is told both, and of a failure.
    const handleConfirmDeleteAll = async () => {
        try {
            const result = await deleteAllMutation.mutateAsync();
            setConfirmAllOpen(false);
            restartList();
            const locale = dateLocale(language);
            const deleted = Number(result?.data?.deleted_contacts ?? 0);
            const skipped = Number(result?.data?.skipped_contacts ?? 0);
            if (deleted > 0) notify.success(pluralText(text.deleteAll.deleted, deleted, locale));
            if (skipped > 0) notify.warning(pluralText(text.deleteAll.skipped, skipped, locale));
            if (deleted === 0 && skipped === 0) notify.info(text.deleteAll.nothing);
        } catch (err: any) {
            console.error("Failed to delete all contacts:", err);
            notify.error(text.deleteAll.failed, { description: err?.message || undefined });
        }
    };

    const handleDuplicate = async (contacts: Contact[], clearSelection?: () => void) => {
        try {
            const ids = contacts.map(c => c.id);
            await duplicateMutation.mutateAsync(ids);
            notify.success(formatText(text.duplicated, { count: contacts.length }));
            clearSelection?.();
            restartList();
        } catch (err: any) {
            notify.error(err.message || text.duplicateFailed);
        }
    };

    // Without contacts the guide explains where they will appear instead of
    // the steps about the rows.
    const hasLoaded = loadedOnce && !loading && error === null;
    const isEmpty = dataContact.length === 0;
    const tour = usePageTour(isEmpty ? CONTACT_EMPTY_TOUR : CONTACT_TOUR, { ready: hasLoaded });

    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: text.title,
    });

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={text.title}
                titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
                breadcrumbs={[{ label: text.breadcrumbHome }, { label: text.title }]}
            />
            <PageTour tour={tour} text={t.tour.contacts} previews={CONTACT_PREVIEWS} />

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200">
                <ContactTable
                    data={dataContact}
                    isLoading={loading}
                    isError={error !== null}
                    errorMessage={error === null ? undefined : error || text.loadFailed}
                    onRetry={() =>
                        loadData(
                            currentPageRef.current,
                            currentPageSizeRef.current,
                            currentSearchRef.current,
                            currentSortByRef.current,
                            currentSortOrderRef.current,
                            currentFiltersRef.current,
                        )
                    }
                    rowCount={totalCount}
                    restartKey={listVersion}
                    onStateChange={handleStateChange}
                    onExportRequest={handleExportRequest}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onDetail={handleDetail}
                    onDuplicate={handleDuplicate}
                    onBulkDelete={handleBulkDelete}
                    onDeleteAll={() => setConfirmAllOpen(true)}
                    onOpenAdd={() => setOpenAdd(true)}
                    onOpenImport={() => setOpenImport(true)}
                    onOpenImportHistory={() => setOpenImportHistory(true)}
                    isDuplicating={duplicateMutation.isPending}
                    // The bulk-tag dialog's only refresh hook. This list is a
                    // raw fetch into useState, not React Query, so the
                    // mutation's cache invalidation cannot reach it - without
                    // this the tag chips and the tag filter stay stale until a
                    // hard reload.
                    onSuccess={restartList}
                />
            </div>

            {/* Modals */}
            <AddContactModal
                open={openAdd}
                onClose={() => setOpenAdd(false)}
                onSuccess={restartList}
            />
            <EditContactModal
                open={openEdit}
                initialData={selectedItem}
                onClose={() => setOpenEdit(false)}
                onSuccess={restartList}
            />
            <ConfirmationPopup
                isOpen={openDelete}
                onClose={() => setOpenDelete(false)}
                onConfirm={handleConfirmDelete}
                title={text.delete.title}
                description={formatText(text.delete.description, { name: selectedItem?.name ?? "" })}
                confirmText={text.delete.confirm}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
            <ConfirmationPopup
                isOpen={openDeleteMultiple}
                onClose={() => {
                    setOpenDeleteMultiple(false);
                    bulkClearSelection?.();
                }}
                onConfirm={handleConfirmBulkDelete}
                title={text.bulkDelete.title}
                description={text.bulkDelete.description}
                confirmText={formatText(
                    bulkDeleteContacts.length > 1 ? text.bulkDelete.confirmMany : text.bulkDelete.confirmOne,
                    { count: bulkDeleteContacts.length },
                )}
                variant="danger"
                isLoading={isBulkDeleting}
            />
            <ImportFileModal
                view="contacts"
                open={openImport}
                onClose={() => setOpenImport(false)}
                // The import runs as a background job (FE-3): nothing to
                // reload yet, so hand over to Import History, which refreshes
                // this list when the job completes.
                onSuccess={() => setOpenImportHistory(true)}
            />
            <ImportHistoryModal
                open={openImportHistory}
                onClose={() => setOpenImportHistory(false)}
                view="contacts"
                onDataChanged={restartList}
            />

            {/* Delete All Confirmation */}
            <ConfirmationPopup
                isOpen={confirmAllOpen}
                onClose={() => setConfirmAllOpen(false)}
                onConfirm={handleConfirmDeleteAll}
                title={text.deleteAll.title}
                description={<>{text.deleteAll.before}<strong>{text.deleteAll.strong}</strong>{text.deleteAll.after}</>}
                confirmText={text.deleteAll.confirm}
                variant="danger"
                isLoading={deleteAllMutation.isPending}
            />

            {/* Hidden Printable Table */}
            <div style={{ display: "none" }}>
                <PrintableTable
                    ref={componentRef}
                    title={text.title}
                    data={dataContact}
                    columns={printableColumns}
                />
            </div>
        </div>
    );
}
