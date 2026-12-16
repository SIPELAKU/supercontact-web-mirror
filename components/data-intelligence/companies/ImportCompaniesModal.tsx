"use client";

import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/context/AuthContext";
import { Loader2, Upload, FileSpreadsheet, ArrowLeft, ArrowRight, Download, CheckCircle2, XCircle } from "lucide-react";
import { notify } from "@/lib/notifications";
import { AppButton } from "@/components/ui/app-button";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { AppDialog } from "@/components/ui/app-dialog";
import { importCompanies, getImportJob } from "@/lib/api/company-intelligence";
import { CompanyImportRow, CompanyImportJobResponse } from "@/lib/types/company-intelligence";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, pluralText } from "@/lib/utils/language";

interface ImportCompaniesModalProps {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

// Everything stays a string while mapping/previewing (exactly what the sheet
// held); numeric fields are converted when the payload is built.
interface CompanyRowDraft {
    name: string;
    [key: string]: string | undefined;
}

interface ColumnMapping {
    excelColumn: string;
    apiField: string | null;
}

// Fixed field list — CompanyImportRow is a closed schema on the API side, so
// unlike the subscriber modal there is no "add custom field" affordance.
// Their labels are in the dictionary (`companies.import.fields`).
const API_FIELDS = [
    "name",
    "domain",
    "website",
    "email",
    "phone",
    "industry",
    "location",
    "kabupaten",
    "kecamatan",
    "postal_code",
    "address_line",
    "nib",
    "npwp",
    "kbli_codes",
    "legal_form",
    "founded_year",
    "employee_count",
    "financial_status",
    "description",
] as const;

// Optional string fields copied verbatim from the draft into the payload.
const STRING_FIELDS = [
    "domain",
    "website",
    "email",
    "phone",
    "industry",
    "location",
    "kabupaten",
    "kecamatan",
    "postal_code",
    "address_line",
    "nib",
    "npwp",
    "kbli_codes",
    "legal_form",
    "financial_status",
    "description",
] as const;

// The API caps a single request at 5,000 rows — larger files are split into
// multiple jobs, each polled to its own terminal state.
const CHUNK_SIZE = 5000;
const POLL_INTERVAL_MS = 2500;
const TERMINAL_STATUSES = new Set(["Completed", "Failed", "Stopped", "Rolled Back"]);

const ImportCompaniesModal: React.FC<ImportCompaniesModalProps> = ({
    open,
    onClose,
    onSuccess,
}) => {
    const [isLoading, setIsLoading] = useState(false);
    const { getToken } = useAuth();
    const { t, language } = useT();
    const text = t.companies.import;
    // What every import wizard shares (Contacts, Subscribers, Recipients).
    const wizard = t.importWizard;
    const locale = dateLocale(language);
    const [file, setFile] = useState<File | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    // Column mapping state. "processing" and "results" are the post-submit
    // steps: the modal stays open while jobs run and then shows a summary
    // instead of the old auto-close + completion toast.
    const [step, setStep] = useState<
        "upload" | "mapping" | "preview" | "processing" | "results"
    >("upload");
    const [columnMappings, setColumnMappings] = useState<ColumnMapping[]>([]);
    const [rawData, setRawData] = useState<any[]>([]);
    const [previewData, setPreviewData] = useState<CompanyRowDraft[]>([]);

    // Post-submit state for the processing/results steps.
    const [queueSummary, setQueueSummary] = useState<{
        queued: number;
        skipped: number;
        batches: number;
    } | null>(null);
    const [jobResults, setJobResults] = useState<CompanyImportJobResponse[]>([]);

    // Background job polling survives the modal being closed (the component
    // stays mounted with open=false); only unmount cancels it.
    const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pollCancelledRef = useRef(false);
    // Completion is decided minutes after submit, inside a timer chain whose
    // closures are stale by then - these refs carry the LIVE open/step so
    // finishPolling can tell "still watching the processing step" (show the
    // Results step) from "modal was dismissed" (fall back to the old toast).
    // The run id guards against a finished OLD import clobbering the steps
    // of a NEW one started after the first was sent to the background.
    const openRef = useRef(open);
    const stepRef = useRef(step);
    const pollRunIdRef = useRef(0);
    // Bumped by handleClose so a submit still posting chunks when the user
    // discards the modal cannot later land setStep("processing") into a
    // closed (or freshly reopened) wizard - the same stale-closure race
    // finishPolling guards against, at the submit seam.
    const submitRunIdRef = useRef(0);
    useEffect(() => {
        openRef.current = open;
    }, [open]);
    useEffect(() => {
        stepRef.current = step;
    }, [step]);

    // The result toast can come minutes after the start: it takes the language
    // of that moment, not of the start.
    const textRef = useRef(text);
    useEffect(() => {
        textRef.current = text;
    }, [text]);

    // The poll chain runs minutes after import start; going through a ref
    // means completion always calls the LATEST onSuccess (fetchDiscover is
    // re-created when filters/pagination change - a closure captured at
    // start time would refetch with the stale criteria and overwrite the
    // visible table).
    const onSuccessRef = useRef(onSuccess);
    useEffect(() => {
        onSuccessRef.current = onSuccess;
    }, [onSuccess]);

    useEffect(() => {
        return () => {
            pollCancelledRef.current = true;
            if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
        };
    }, []);

    const handleClose = () => {
        submitRunIdRef.current++;
        setFile(null);
        setStep("upload");
        setColumnMappings([]);
        setRawData([]);
        setPreviewData([]);
        setQueueSummary(null);
        setJobResults([]);
        onClose();
    };

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = (file: File) => {
        const validTypes = [
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "text/csv",
            "application/vnd.ms-excel",
        ];
        const validExtensions = [".xlsx", ".xls", ".csv"];
        const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();

        if (
            validTypes.includes(file.type) ||
            validExtensions.includes(fileExtension)
        ) {
            setFile(file);
        } else {
            notify.error(wizard.upload.wrongType);
        }
    };

    // The auto-mapper below recognises exactly these headers, so the template
    // maps 1:1 with zero manual work.
    const downloadTemplate = async () => {
        try {
            // The dynamic import can reject (offline, CDN hiccup) - without a
            // catch the button silently does nothing.
            const XLSX = await import("xlsx");
            const rows = [
                [
                    "Name", "Domain", "Website", "Email", "Phone", "Industry", "Location",
                    "Kabupaten", "Kecamatan", "Postal Code", "Address", "NIB", "NPWP",
                    "KBLI Codes", "Legal Form", "Founded Year", "Employee Count",
                    "Financial Status", "Description",
                ],
                [
                    "PT Maju Bersama", "majubersama.co.id", "https://majubersama.co.id",
                    "info@majubersama.co.id", "0215551234", "Manufacturing", "Jawa Barat",
                    "Bekasi", "Cikarang Selatan", "17530", "Jl. Industri Raya No. 12",
                    "1234567890123", "01.234.567.8-901.000", "2511;2512", "PT", "2005",
                    "150", "Stable", "Steel fabrication for construction",
                ],
            ];
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Companies");
            XLSX.writeFile(wb, "Companies_Import_Template.xlsx");
        } catch {
            notify.error(text.templateFailed);
        }
    };

    const suggestMapping = (header: string): string | null => {
        const h = header.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

        // Specific identifiers first so e.g. "Domain Name" never lands on name.
        if (h.includes("kbli")) return "kbli_codes";
        if (h.includes("npwp")) return "npwp";
        if (h === "nib" || h.includes("nomorindukberusaha")) return "nib";
        if (h.includes("email") || h.includes("surel")) return "email";
        if (h.includes("website") || h.includes("situs")) return "website";
        if (h.includes("domain")) return "domain";
        if (h.includes("phone") || h.includes("telepon") || h.includes("telp") || h === "hp" || h.includes("handphone")) return "phone";
        if (h.includes("kabupaten") || h.includes("regency") || h === "kota" || h === "city") return "kabupaten";
        if (h.includes("kecamatan") || h.includes("district")) return "kecamatan";
        if (h.includes("postal") || h.includes("kodepos") || h.includes("zip")) return "postal_code";
        if (h.includes("address") || h.includes("alamat")) return "address_line";
        if (h.includes("industry") || h.includes("industri") || h.includes("sektor") || h.includes("sector")) return "industry";
        if (h.includes("location") || h.includes("lokasi") || h.includes("provinsi") || h.includes("province")) return "location";
        if (h.includes("legalform") || h.includes("badanhukum") || h.includes("badanusaha") || h.includes("bentukusaha")) return "legal_form";
        if (h.includes("founded") || h.includes("berdiri") || h === "tahun" || h === "year") return "founded_year";
        if (h.includes("employee") || h.includes("karyawan") || h.includes("pegawai") || h.includes("headcount")) return "employee_count";
        if (h.includes("financial") || h.includes("keuangan")) return "financial_status";
        if (h.includes("description") || h.includes("deskripsi") || h.includes("about") || h.includes("tentang")) return "description";
        // Exact-ish matches only: a "contains" fallback would grab headers
        // like "Contact Name" / "PIC Name" / "Nama PIC" and, combined with
        // the multi-column name concatenation, corrupt every company name.
        // Anything else containing name/nama stays unmapped for the user to
        // assign in step 2.
        if (["name", "nama", "company", "perusahaan", "companyname", "namaperusahaan", "businessname"].includes(h)) return "name";

        return null;
    };

    const parseFile = async () => {
        if (!file) return;
        setIsLoading(true);

        try {
            const data = await file.arrayBuffer();
            // xlsx is loaded on demand: this modal only needs it once the user
            // actually picks a file, and a static import would put ~400 kB of
            // SheetJS into the first load of every page that can open it.
            const XLSX = await import("xlsx");
            const workbook = XLSX.read(data);
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const jsonData: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

            if (jsonData.length === 0) {
                throw new Error(wizard.toasts.fileEmpty);
            }

            const columns = Object.keys(jsonData[0]);
            setRawData(jsonData);

            const initialMappings: ColumnMapping[] = columns.map((col) => ({
                excelColumn: col,
                apiField: suggestMapping(col),
            }));
            setColumnMappings(initialMappings);
            setStep("mapping");
        } catch (error: any) {
            notify.error(formatText(wizard.toasts.readFailed, { message: error.message }));
        } finally {
            setIsLoading(false);
        }
    };

    const updateMapping = (excelColumn: string, apiField: string | null) => {
        setColumnMappings((prev) =>
            prev.map((m) =>
                m.excelColumn === excelColumn ? { ...m, apiField } : m
            )
        );
    };

    const generatePreview = () => {
        const mapped: CompanyRowDraft[] = rawData.map((row) => {
            const draft: CompanyRowDraft = { name: "" };

            columnMappings.forEach((mapping) => {
                if (mapping.apiField && row[mapping.excelColumn] !== undefined) {
                    const value = String(row[mapping.excelColumn] || "").trim();
                    if (mapping.apiField === "name") {
                        draft.name = draft.name ? `${draft.name} ${value}` : value;
                    } else {
                        draft[mapping.apiField] = value;
                    }
                }
            });

            return draft;
        });

        setPreviewData(mapped);
        setStep("preview");
    };

    // Mirrors the API's enqueue-time dedup key: normalized domain when there
    // is one, else normalized name + location — so the preview's duplicate
    // count matches what the server would otherwise report as skipped.
    const rowKey = (row: CompanyRowDraft): string => {
        const domain = (row.domain || "")
            .trim()
            .toLowerCase()
            .replace(/^https?:\/\//, "")
            .replace(/^www\./, "")
            .split("/")[0];
        if (domain) return `d:${domain}`;
        return `n:${row.name.trim().toLowerCase()}|${(row.location || "").trim().toLowerCase()}`;
    };

    const previewSummary = (() => {
        const seen = new Set<string>();
        let valid = 0;
        let missingName = 0;
        let duplicates = 0;

        for (const row of previewData) {
            if (!row.name?.trim()) { missingName++; continue; }
            const key = rowKey(row);
            if (seen.has(key)) { duplicates++; continue; }
            seen.add(key);
            valid++;
        }
        return { valid, missingName, duplicates, total: previewData.length };
    })();

    const rowIssue = (row: CompanyRowDraft, index: number): "missingName" | "duplicate" | null => {
        if (!row.name?.trim()) return "missingName";
        const key = rowKey(row);
        const firstIndex = previewData.findIndex(
            (r) => r.name?.trim() && rowKey(r) === key
        );
        return firstIndex !== -1 && firstIndex < index ? "duplicate" : null;
    };

    const hasNameMapping = columnMappings.some((m) => m.apiField === "name");
    const unmappedColumns = columnMappings.filter((m) => !m.apiField);

    // Get all mapped fields for preview table headers
    const getMappedFields = (): string[] => {
        const fields = new Set<string>();
        columnMappings.forEach((m) => {
            if (m.apiField) fields.add(m.apiField);
        });
        return Array.from(fields);
    };

    const fieldLabels: Record<string, string> = text.fields;
    const fieldLabel = (field: string): string => fieldLabels[field] || field.replace(/_/g, " ");

    const draftToRow = (draft: CompanyRowDraft): CompanyImportRow => {
        const row: CompanyImportRow = { name: draft.name.trim() };
        for (const field of STRING_FIELDS) {
            const value = draft[field]?.trim();
            if (value) row[field] = value;
        }
        const foundedYear = parseInt((draft.founded_year || "").trim(), 10);
        if (Number.isFinite(foundedYear)) row.founded_year = foundedYear;
        const employeeCount = parseInt((draft.employee_count || "").trim(), 10);
        if (Number.isFinite(employeeCount)) row.employee_count = employeeCount;
        return row;
    };

    const finishPolling = (jobs: CompanyImportJobResponse[], runId: number) => {
        // The user is still looking at this import's processing step: show
        // the Results step in place. onSuccess is deliberately NOT called
        // here - the "View in Discover" button owns the refresh.
        if (
            runId === pollRunIdRef.current &&
            openRef.current &&
            stepRef.current === "processing"
        ) {
            setJobResults(jobs);
            setStep("results");
            return;
        }

        // Modal dismissed (sent to the background) - keep the old behavior:
        // completion toast + refresh.
        const toastText = textRef.current;
        const created = jobs.reduce((sum, j) => sum + (j.created_rows || 0), 0);
        const skipped = jobs.reduce((sum, j) => sum + (j.skipped_rows || 0), 0);
        const failed = jobs.reduce((sum, j) => sum + (j.failed_rows || 0), 0);
        // Any non-Completed terminal state (Failed, but also Stopped /
        // Rolled Back via the Import Center in another tab) is NOT a
        // success - "Import completed" for a stopped job would lie.
        const failedJob = jobs.find((j) => j.status !== "Completed");
        const summary = formatText(toastText.summary, { created, skipped, failed });

        if (failedJob) {
            notify.error(
                failedJob.status === "Failed"
                    ? toastText.failedToast
                    : formatText(toastText.endedToast, { status: failedJob.status.toLowerCase() }),
                {
                    description: failedJob.messages?.[0] || summary,
                    duration: 10000,
                }
            );
        } else {
            notify.success(toastText.doneToast, {
                description: summary,
                duration: 10000,
            });
        }
        onSuccessRef.current();
    };

    const startPolling = (jobIds: string[]) => {
        // Re-arm: StrictMode's dev-only mount->cleanup->remount cycle leaves
        // the ref stuck at true from the first cleanup, which would silently
        // cancel every future poll (no completion toast, no refresh).
        pollCancelledRef.current = false;
        const runId = ++pollRunIdRef.current;
        const done = new Map<string, CompanyImportJobResponse>();
        let consecutiveErrors = 0;

        const tick = async () => {
            if (pollCancelledRef.current) return;
            try {
                const token = await getToken();
                const pending = jobIds.filter((id) => !done.has(id));
                const jobs = await Promise.all(pending.map((id) => getImportJob(token, id)));
                consecutiveErrors = 0;
                for (const job of jobs) {
                    if (TERMINAL_STATUSES.has(job.status)) done.set(job.id, job);
                }
                if (done.size === jobIds.length) {
                    finishPolling(Array.from(done.values()), runId);
                    return;
                }
            } catch {
                consecutiveErrors++;
                if (consecutiveErrors >= 5) {
                    notify.error(textRef.current.lostTrack);
                    // The Results step can never arrive now - don't leave the
                    // modal stranded on the processing spinner.
                    if (
                        runId === pollRunIdRef.current &&
                        openRef.current &&
                        stepRef.current === "processing"
                    ) {
                        handleClose();
                    }
                    return;
                }
            }
            pollTimerRef.current = setTimeout(tick, POLL_INTERVAL_MS);
        };

        pollTimerRef.current = setTimeout(tick, POLL_INTERVAL_MS);
    };

    const uploadCompanies = async () => {
        // Must match what the preview counted, duplicates included — otherwise
        // the button promises "Import 900" and quietly posts 1,000.
        const seenKeys = new Set<string>();
        const validRows = previewData.filter((row) => {
            if (!row.name?.trim()) return false;
            const key = rowKey(row);
            if (seenKeys.has(key)) return false;
            seenKeys.add(key);
            return true;
        });

        if (validRows.length === 0) {
            notify.error(text.noValid);
            return;
        }

        setIsLoading(true);
        // If the modal is discarded while the chunk loop below is still
        // posting, this run is stale: the jobs keep running (and are still
        // polled in the background), but the closed/reopened wizard must
        // not be flipped onto the old import's processing step.
        const submitRunId = submitRunIdRef.current;
        const submitStillCurrent = () =>
            submitRunId === submitRunIdRef.current && openRef.current;
        // Hoisted out of the try so the catch can tell a total failure from
        // a partial one (earlier chunks already queued as jobs) and still
        // show what DID get queued on the processing step.
        const jobIds: string[] = [];
        let totalChunks = 0;
        let totalQueued = 0;
        let totalSkipped = 0;

        try {
            // getToken inside the try: an expired/unrefreshable session must
            // surface as an error toast, not strand the button on
            // "Importing…" with an unhandled rejection.
            const token = await getToken();
            const rows = validRows.map(draftToRow);
            const chunks: CompanyImportRow[][] = [];
            for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
                chunks.push(rows.slice(i, i + CHUNK_SIZE));
            }
            totalChunks = chunks.length;

            // The API caps file_name at 255 chars - truncate the base name,
            // leaving room for the part suffix, so a long filename can't
            // turn the whole request into a 422.
            const baseFileName = file?.name ? file.name.slice(0, 230) : undefined;
            for (let i = 0; i < chunks.length; i++) {
                const fileName = baseFileName
                    ? chunks.length > 1
                        ? `${baseFileName} (Part ${i + 1}/${chunks.length})`
                        : baseFileName
                    : undefined;
                const result = await importCompanies(token, {
                    file_name: fileName,
                    rows: chunks[i],
                });
                totalQueued += result.queued_rows || 0;
                totalSkipped += result.skipped_rows || 0;
                // No job is created when every row deduped against existing data.
                if (result.job_id) jobIds.push(result.job_id);
            }

            const description = (
                <div className="flex items-center gap-4 mt-3 pt-3 border-t border-white/20">
                    <div className="flex flex-col">
                        <span className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">{text.queued}</span>
                        <span className="text-xl font-bold text-white leading-tight">{totalQueued}</span>
                    </div>
                    <div className="w-px h-8 bg-white/20"></div>
                    <div className="flex flex-col">
                        <span className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">{text.skipped}</span>
                        <span className="text-xl font-bold text-white leading-tight">{totalSkipped}</span>
                    </div>
                </div>
            );

            if (jobIds.length === 0) {
                notify.success(text.nothing, {
                    description,
                    duration: 10000,
                });
                if (submitStillCurrent()) {
                    handleClose();
                    onSuccess();
                }
                return;
            }

            if (!submitStillCurrent()) {
                // Modal discarded mid-submit: fall back to the old
                // background behavior - the queued jobs keep running and
                // finishPolling's dismissed branch will toast the outcome.
                notify.success(text.started, {
                    description,
                    duration: 10000,
                });
                startPolling(jobIds);
                return;
            }

            // Stay open on the processing step instead of the old auto-close
            // + "import started" toast: the queued/skipped figures render in
            // the modal, and finishPolling lands on the Results step here.
            setQueueSummary({
                queued: totalQueued,
                skipped: totalSkipped,
                batches: jobIds.length,
            });
            setStep("processing");
            startPolling(jobIds);
        } catch (error: any) {
            const detail =
                typeof error.message === "string"
                    ? error.message.replace(/_/g, " ")
                    : error.message;
            if (jobIds.length > 0) {
                // Partial failure: earlier chunks are already queued and keep
                // running - watch them on the processing step (which, like the
                // old auto-close, keeps a naive retry from re-posting rows
                // that were already imported) and report the unsent rest.
                notify.error(
                    formatText(text.partial, { sent: jobIds.length, total: totalChunks }),
                    { description: detail, duration: 10000 }
                );
                if (submitStillCurrent()) {
                    setQueueSummary({
                        queued: totalQueued,
                        skipped: totalSkipped,
                        batches: jobIds.length,
                    });
                    setStep("processing");
                }
                startPolling(jobIds);
            } else {
                notify.error(text.uploadFailed, {
                    description: detail,
                    duration: 10000,
                });
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <AppDialog
                open={open}
                // Pre-submit steps guard against losing the prepared file with
                // a confirmation; once jobs are queued (processing/results)
                // closing abandons nothing - the import keeps running - so
                // the "cancel your import" scare-copy would be wrong.
                onClose={() =>
                    step === "processing" || step === "results"
                        ? handleClose()
                        : setShowCloseConfirmation(true)
                }
                title={text.title}
                description={
                    step === "upload"
                        ? formatText(wizard.descriptions.upload, { nouns: text.nouns })
                        : step === "mapping"
                            ? formatText(wizard.descriptions.mapping, { noun: text.noun })
                            : step === "preview"
                                ? wizard.descriptions.preview
                                : step === "processing"
                                    ? text.processing
                                    : text.finished
                }
                maxWidth="md"
            >
                <div className="flex flex-col" style={{ maxHeight: "62vh" }}>
                    <div className="flex flex-col overflow-hidden">
                        {/* Step indicator */}
                        <div className="flex items-center gap-2 mb-6">
                            <div className={`flex items-center gap-1 text-sm ${step === "upload" ? "text-brand font-medium" : "text-gray-400"}`}>
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "upload" ? "bg-brand text-white" : "bg-gray-200"}`}>1</span>
                                {wizard.steps.upload}
                            </div>
                            <div className="w-8 h-px bg-gray-300" />
                            <div className={`flex items-center gap-1 text-sm ${step === "mapping" ? "text-brand font-medium" : "text-gray-400"}`}>
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "mapping" ? "bg-brand text-white" : "bg-gray-200"}`}>2</span>
                                {wizard.steps.mapping}
                            </div>
                            <div className="w-8 h-px bg-gray-300" />
                            <div className={`flex items-center gap-1 text-sm ${step === "preview" ? "text-brand font-medium" : "text-gray-400"}`}>
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "preview" ? "bg-brand text-white" : "bg-gray-200"}`}>3</span>
                                {wizard.steps.preview}
                            </div>
                            <div className="w-8 h-px bg-gray-300" />
                            <div className={`flex items-center gap-1 text-sm ${step === "processing" || step === "results" ? "text-brand font-medium" : "text-gray-400"}`}>
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "processing" || step === "results" ? "bg-brand text-white" : "bg-gray-200"}`}>4</span>
                                {text.results}
                            </div>
                        </div>

                        {/* Step 1: Upload */}
                        {step === "upload" && (
                            <>
                                <div
                                    className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors ${dragActive ? "border-brand bg-brand-light/40" : "border-gray-300 bg-white"}`}
                                    onDragEnter={handleDrag}
                                    onDragLeave={handleDrag}
                                    onDragOver={handleDrag}
                                    onDrop={handleDrop}
                                >
                                    {file ? (
                                        <div className="flex flex-col items-center gap-3">
                                            <FileSpreadsheet className="w-12 h-12 text-brand" />
                                            <p className="font-medium text-gray-900">{file.name}</p>
                                            <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                                            <button onClick={() => setFile(null)} className="mt-2 text-red-500 text-sm hover:underline">
                                                {wizard.upload.remove}
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="w-12 h-12 rounded-lg border border-gray-200 flex items-center justify-center mb-4">
                                                <Upload className="w-6 h-6 text-gray-600" />
                                            </div>
                                            <h3 className="text-gray-900 font-medium mb-1">{wizard.upload.choose}</h3>
                                            <p className="text-gray-500 text-sm mb-4">{text.formats}</p>
                                            <input ref={inputRef} type="file" className="hidden" accept=".xlsx,.xls,.csv" onChange={handleChange} />
                                            <button
                                                onClick={() => inputRef.current?.click()}
                                                className="px-6 py-2 border border-brand text-brand rounded-lg font-medium hover:bg-brand hover:text-white transition-colors"
                                            >
                                                {wizard.upload.browse}
                                            </button>
                                        </>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3 mt-6">
                                    <AppButton
                                        onClick={downloadTemplate}
                                        variantStyle="text"
                                        startIcon={<Download className="w-4 h-4" />}
                                    >
                                        {text.template}
                                    </AppButton>
                                    <span className="text-xs text-gray-500">
                                        {text.requiredNote}
                                    </span>
                                </div>

                                <div className="flex justify-end gap-3 mt-4 font-medium">
                                    <AppButton onClick={handleClose} variantStyle="outline" color="primary">
                                        {wizard.buttons.cancel}
                                    </AppButton>
                                    <AppButton onClick={parseFile} disabled={isLoading || !file} variantStyle="primary" color="primary">
                                        {isLoading ? (
                                            <div className="flex items-center gap-2">
                                                <Loader2 className="animate-spin w-5 h-5" />
                                                {wizard.buttons.reading}
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                {wizard.buttons.next} <ArrowRight className="w-4 h-4" />
                                            </div>
                                        )}
                                    </AppButton>
                                </div>
                            </>
                        )}

                        {/* Step 2: Column Mapping */}
                        {step === "mapping" && (
                            <>
                                <div className="flex-1 overflow-auto border rounded-lg">
                                    <table className="w-full text-sm">
                                        <thead className="bg-gray-50 sticky top-0">
                                            <tr>
                                                <th className="text-left p-3 font-medium text-gray-700">{wizard.mapping.yourColumn}</th>
                                                <th className="text-left p-3 font-medium text-gray-700">{wizard.mapping.mapsTo}</th>
                                                <th className="text-left p-3 font-medium text-gray-700">{wizard.mapping.sample}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {columnMappings.map((mapping, idx) => (
                                                <tr key={mapping.excelColumn} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                    <td className="p-3 font-medium text-gray-900">{mapping.excelColumn}</td>
                                                    <td className="p-3">
                                                        <select
                                                            value={mapping.apiField || ""}
                                                            onChange={(e) => updateMapping(mapping.excelColumn, e.target.value || null)}
                                                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand focus:border-brand outline-none"
                                                        >
                                                            <option value="">{wizard.mapping.skip}</option>
                                                            {API_FIELDS.map((field) => (
                                                                <option key={field} value={field}>
                                                                    {field === "name"
                                                                        ? formatText(wizard.mapping.required, { label: text.fields.name })
                                                                        : text.fields[field]}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="p-3 text-gray-500 truncate max-w-[150px]">
                                                        {rawData[0]?.[mapping.excelColumn] || "-"}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <p className="text-sm text-gray-500 mt-3">
                                    {text.tip}
                                </p>

                                {unmappedColumns.length > 0 && (
                                    <p className="text-sm text-amber-700 mt-2">
                                        {pluralText(text.unmapped, unmappedColumns.length, locale, {
                                            columns: unmappedColumns.map((m) => m.excelColumn).join(", "),
                                        })}
                                    </p>
                                )}

                                {!hasNameMapping && (
                                    <p className="text-sm text-red-500 mt-2">
                                        {formatText(wizard.mapping.missing.name, { name: text.fields.name })}
                                    </p>
                                )}

                                <div className="flex justify-between gap-3 mt-6 font-medium">
                                    <AppButton onClick={() => setStep("upload")} variantStyle="outline" color="primary">
                                        <div className="flex items-center gap-2">
                                            <ArrowLeft className="w-4 h-4" /> {wizard.buttons.back}
                                        </div>
                                    </AppButton>
                                    <div className="flex gap-3">
                                        <AppButton onClick={handleClose} variantStyle="outline" color="primary">
                                            {wizard.buttons.cancel}
                                        </AppButton>
                                        <AppButton onClick={generatePreview} disabled={!hasNameMapping} variantStyle="primary" color="primary">
                                            <div className="flex items-center gap-2">
                                                {wizard.buttons.preview} <ArrowRight className="w-4 h-4" />
                                            </div>
                                        </AppButton>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Step 3: Preview */}
                        {step === "preview" && (
                            <>
                                <div className="flex-1 overflow-auto border rounded-lg">
                                    <table className="w-full text-sm">
                                        <thead className="bg-gray-50 sticky top-0">
                                            <tr>
                                                <th className="text-left p-3 font-medium text-gray-700">#</th>
                                                {getMappedFields().map((field) => (
                                                    <th key={field} className="text-left p-3 font-medium text-gray-700">
                                                        {fieldLabel(field)}
                                                    </th>
                                                ))}
                                                <th className="text-left p-3 font-medium text-gray-700">{text.status}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {previewData.slice(0, 50).map((row, idx) => {
                                                const issue = rowIssue(row, idx);
                                                return (
                                                    <tr key={idx} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                        <td className="p-3 text-gray-500">{idx + 1}</td>
                                                        {getMappedFields().map((field) => (
                                                            <td key={field} className="p-3 text-gray-900 truncate max-w-[120px]">
                                                                {row[field] || "-"}
                                                            </td>
                                                        ))}
                                                        <td className="p-3">
                                                            {!issue ? (
                                                                <span className="text-green-600 text-xs bg-green-50 px-2 py-1 rounded">{text.rowStatuses.valid}</span>
                                                            ) : (
                                                                <span
                                                                    className={`text-xs px-2 py-1 rounded ${
                                                                        issue === "duplicate"
                                                                            ? "text-amber-700 bg-amber-50"
                                                                            : "text-red-600 bg-red-50"
                                                                    }`}
                                                                >
                                                                    {text.rowStatuses[issue]}
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="mt-3 text-sm text-gray-500">
                                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                                        <span>
                                            {formatText(text.showing, {
                                                shown: Math.min(50, previewSummary.total),
                                                total: previewSummary.total.toLocaleString(locale),
                                            })}
                                        </span>
                                        <span className="text-green-700 font-medium">
                                            {formatText(text.willImport, { count: previewSummary.valid.toLocaleString(locale) })}
                                        </span>
                                        {previewSummary.missingName > 0 && (
                                            <span className="text-red-600">
                                                {formatText(text.noName, { count: previewSummary.missingName.toLocaleString(locale) })}
                                            </span>
                                        )}
                                        {previewSummary.duplicates > 0 && (
                                            <span className="text-amber-700">
                                                {formatText(text.duplicates, { count: previewSummary.duplicates.toLocaleString(locale) })}
                                            </span>
                                        )}
                                    </div>

                                    {previewSummary.valid > CHUNK_SIZE && (
                                        <div className="mt-2 p-3 bg-blue-50 text-blue-700 rounded-lg flex items-start gap-2">
                                            <div className="w-5 h-5 shrink-0 mt-0.5">ℹ️</div>
                                            <p>{formatText(text.split, { count: CHUNK_SIZE.toLocaleString(locale) })}</p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex justify-between gap-3 mt-6 font-medium">
                                    <AppButton onClick={() => setStep("mapping")} variantStyle="outline" color="primary">
                                        <div className="flex items-center gap-2">
                                            <ArrowLeft className="w-4 h-4" /> {wizard.buttons.back}
                                        </div>
                                    </AppButton>
                                    <div className="flex gap-3">
                                        <AppButton onClick={handleClose} variantStyle="outline" color="primary">
                                            {wizard.buttons.cancel}
                                        </AppButton>
                                        <AppButton
                                            onClick={uploadCompanies}
                                            disabled={isLoading || previewSummary.valid === 0}
                                            variantStyle="primary"
                                            color="primary"
                                        >
                                            {isLoading ? (
                                                <div className="flex items-center gap-2">
                                                    <Loader2 className="animate-spin w-5 h-5" />
                                                    {text.importing}
                                                </div>
                                            ) : (
                                                pluralText(text.submit, previewSummary.valid, locale)
                                            )}
                                        </AppButton>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Step 4a: Processing — jobs queued, polling until terminal */}
                        {step === "processing" && (
                            <div className="flex flex-col items-center gap-4 py-10 text-center">
                                <Loader2 className="w-10 h-10 animate-spin text-brand" />
                                <div>
                                    <h3 className="font-medium text-gray-900">
                                        {queueSummary && queueSummary.batches > 1
                                            ? formatText(text.runningBatches, { count: queueSummary.batches })
                                            : text.running}
                                    </h3>
                                    {queueSummary && (
                                        <p className="mt-1 text-sm text-gray-500">
                                            {formatText(text.queuedRows, { count: queueSummary.queued.toLocaleString(locale) })}
                                            {queueSummary.skipped > 0 &&
                                                ` · ${formatText(text.skippedRows, { count: queueSummary.skipped.toLocaleString(locale) })}`}
                                        </p>
                                    )}
                                </div>
                                <p className="max-w-sm text-xs text-gray-400">
                                    {text.closeNote}
                                </p>
                                <AppButton onClick={handleClose} variantStyle="outline" color="primary">
                                    {text.runInBackground}
                                </AppButton>
                            </div>
                        )}

                        {/* Step 4b: Results — every job reached a terminal state */}
                        {step === "results" && (() => {
                            const created = jobResults.reduce((sum, j) => sum + (j.created_rows || 0), 0);
                            const skipped = jobResults.reduce((sum, j) => sum + (j.skipped_rows || 0), 0);
                            const failed = jobResults.reduce((sum, j) => sum + (j.failed_rows || 0), 0);
                            // Any non-Completed terminal state is non-success:
                            // a job Stopped / Rolled Back from the Import
                            // Center must not render the green "completed".
                            const failedJob = jobResults.find((j) => j.status !== "Completed");
                            const endedTitles: Record<string, string> = t.importHistory.dock.ended;
                            return (
                                <>
                                    <div className="flex flex-col items-center gap-2 pt-2 pb-4 text-center">
                                        {failedJob ? (
                                            <XCircle className="w-10 h-10 text-red-500" />
                                        ) : (
                                            <CheckCircle2 className="w-10 h-10 text-green-600" />
                                        )}
                                        <h3 className="font-medium text-gray-900">
                                            {!failedJob
                                                ? text.done
                                                : failedJob.status === "Failed"
                                                    ? text.doneWithErrors
                                                    : endedTitles[failedJob.status] ||
                                                      formatText(text.ended, { status: failedJob.status.toLowerCase() })}
                                        </h3>
                                        {failedJob?.messages?.[0] && (
                                            <p className="max-w-md text-sm text-red-600">{failedJob.messages[0]}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="rounded-lg bg-green-50 p-4 text-center">
                                            <div className="text-2xl font-bold text-green-700">{created.toLocaleString(locale)}</div>
                                            <div className="text-xs font-medium uppercase tracking-wider text-green-700/80">{text.created}</div>
                                        </div>
                                        <div className="rounded-lg bg-amber-50 p-4 text-center">
                                            <div className="text-2xl font-bold text-amber-700">{skipped.toLocaleString(locale)}</div>
                                            <div className="text-xs font-medium uppercase tracking-wider text-amber-700/80">{text.skipped}</div>
                                        </div>
                                        <div className="rounded-lg bg-red-50 p-4 text-center">
                                            <div className="text-2xl font-bold text-red-700">{failed.toLocaleString(locale)}</div>
                                            <div className="text-xs font-medium uppercase tracking-wider text-red-700/80">{text.failed}</div>
                                        </div>
                                    </div>

                                    {jobResults.length > 1 && (
                                        <div className="mt-4 max-h-48 overflow-auto rounded-lg border">
                                            <table className="w-full text-sm">
                                                <thead className="sticky top-0 bg-gray-50">
                                                    <tr>
                                                        <th className="p-3 text-left font-medium text-gray-700">{text.batch}</th>
                                                        <th className="p-3 text-left font-medium text-gray-700">{text.status}</th>
                                                        <th className="p-3 text-right font-medium text-gray-700">{text.created}</th>
                                                        <th className="p-3 text-right font-medium text-gray-700">{text.skipped}</th>
                                                        <th className="p-3 text-right font-medium text-gray-700">{text.failed}</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {jobResults.map((job, idx) => (
                                                        <tr key={job.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                            <td className="max-w-[220px] truncate p-3 text-gray-900" title={job.file_name || undefined}>
                                                                {job.file_name || formatText(text.batchNumber, { number: idx + 1 })}
                                                            </td>
                                                            <td className="p-3">
                                                                <span
                                                                    className={`rounded px-2 py-1 text-xs ${
                                                                        job.status === "Completed"
                                                                            ? "bg-green-50 text-green-600"
                                                                            : job.status === "Failed"
                                                                                ? "bg-red-50 text-red-600"
                                                                                : "bg-amber-50 text-amber-700"
                                                                    }`}
                                                                >
                                                                    {job.status}
                                                                </span>
                                                            </td>
                                                            <td className="p-3 text-right text-gray-900">{job.created_rows.toLocaleString(locale)}</td>
                                                            <td className="p-3 text-right text-gray-900">{job.skipped_rows.toLocaleString(locale)}</td>
                                                            <td className="p-3 text-right text-gray-900">{job.failed_rows.toLocaleString(locale)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}

                                    <div className="flex justify-end gap-3 mt-6 font-medium">
                                        <AppButton onClick={handleClose} variantStyle="outline" color="primary">
                                            {text.close}
                                        </AppButton>
                                        <AppButton
                                            onClick={() => {
                                                handleClose();
                                                onSuccess();
                                            }}
                                            variantStyle="primary"
                                            color="primary"
                                        >
                                            {text.view}
                                        </AppButton>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                </div>
            </AppDialog>

            <ConfirmationPopup
                isOpen={showCloseConfirmation}
                onClose={() => setShowCloseConfirmation(false)}
                onConfirm={() => {
                    setShowCloseConfirmation(false);
                    handleClose();
                }}
                title={wizard.closeConfirm.title}
                description={wizard.closeConfirm.description}
                confirmText={wizard.closeConfirm.confirm}
                cancelText={wizard.closeConfirm.cancel}
                variant="discard"
            />
        </>
    );
};

export default ImportCompaniesModal;
