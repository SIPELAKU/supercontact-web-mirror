"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { notify } from "@/lib/notifications";
import { AppButton } from "@/components/ui/app-button";
import { AppDialog } from "@/components/ui/app-dialog";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { startImportJob } from "@/lib/api/import-jobs";
import { importFileReadArgs, mapFileRows, type ColumnMapping } from "@/lib/utils/importFileRead";
import {
  applyFileResolutions,
  checkImportFile,
  fileCheckSummary,
  type FileRow,
  type GroupResolution,
} from "@/lib/utils/importFileDuplicates";
import { describeUploadError, ImportPartsError, uploadImportParts } from "@/lib/utils/importJobUpload";
import {
  IMPORT_VIEWS,
  importFieldOptions,
  importJobBody,
  missingMappings,
  type ImportFieldOption,
  type ImportView,
} from "@/lib/utils/importModules";
import { suggestContactField } from "@/lib/utils/importRules";
import { useImportWatch } from "@/lib/store/importWatch";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, pluralText } from "@/lib/utils/language";
import { FileDuplicateDialog } from "./FileDuplicateDialog";
import { ImportCheckStep } from "./ImportCheckStep";
import { ImportMappingStep } from "./ImportMappingStep";
import { ImportPreviewStep } from "./ImportPreviewStep";
import { ImportUploadStep } from "./ImportUploadStep";

interface ImportFileModalProps {
  view: ImportView;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  // The mailing list or group the rows go into (views `mailing_list`, `broadcast_group`).
  groupIds?: string[];
}

type ImportStep = "upload" | "mapping" | "check" | "preview";

const STEP_ORDER: ImportStep[] = ["upload", "mapping", "check", "preview"];

// One import wizard for every module (T2): Upload, Map Columns, Check, Preview.
// What differs between modules comes from IMPORT_VIEWS.
export const ImportFileModal = ({ view, open, onClose, onSuccess, groupIds }: ImportFileModalProps) => {
  const config = IMPORT_VIEWS[view];
  const { t, language } = useT();
  const text = t.importWizard;
  const words = text.modules[config.module];
  const locale = dateLocale(language);
  // The Maps To choices, named in the language that is on. The state keeps
  // the user's custom fields; the module's own are renamed on every render.
  const optionText = useMemo(
    () => ({ skip: text.mapping.skip, required: text.mapping.required, labels: t.contacts.fieldLabels }),
    [text.mapping.skip, text.mapping.required, t.contacts.fieldLabels],
  );
  const initialFields = useMemo(() => importFieldOptions(config.rules, optionText), [config.rules, optionText]);
  const { getToken } = useAuth();
  const watchImport = useImportWatch((state) => state.watch);

  const [isLoading, setIsLoading] = useState(false);
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const [step, setStep] = useState<ImportStep>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [columnMappings, setColumnMappings] = useState<ColumnMapping[]>([]);
  const [fields, setFields] = useState<ImportFieldOption[]>(initialFields);
  const [rawData, setRawData] = useState<Record<string, unknown>[]>([]);
  // The file's rows as fields, trimmed (built when leaving Mapping).
  const [mappedRows, setMappedRows] = useState<FileRow[]>([]);

  // FE-6: the file check, the choices for its duplicate groups (keyed by the
  // group's position) and the group whose dialog is open.
  const check = useMemo(() => checkImportFile(mappedRows, config.fileRules), [mappedRows, config.fileRules]);
  const [resolutions, setResolutions] = useState<Record<number, GroupResolution>>({});
  const [openGroup, setOpenGroup] = useState<number | null>(null);
  const summary = fileCheckSummary(check, resolutions);
  // What Import sends; null while a group still needs a choice.
  const rowsToSend = useMemo(
    () => (summary.needChoice > 0 ? null : applyFileResolutions(mappedRows, check, resolutions)),
    [summary.needChoice, mappedRows, check, resolutions],
  );

  const shownFields = fields.map((field) =>
    field.isCustom ? field : initialFields.find((option) => option.value === field.value) ?? field,
  );

  const mappedFields = columnMappings.map((mapping) => mapping.apiField);
  const fieldLabels = t.contacts.fieldLabels;
  const mappingProblems = missingMappings(config, mappedFields).map(({ code }) =>
    formatText(text.mapping.missing[code], {
      name: fieldLabels.name,
      email: fieldLabels.email,
      phone: fieldLabels.phone_number,
    }),
  );

  const handleClose = () => {
    setFile(null);
    setStep("upload");
    setColumnMappings([]);
    setFields(initialFields);
    setRawData([]);
    setMappedRows([]);
    setResolutions({});
    setOpenGroup(null);
    onClose();
  };

  const parseFile = async () => {
    if (!file) return;
    setIsLoading(true);

    try {
      const data = await file.arrayBuffer();
      // xlsx is loaded on demand: this modal only needs it once the user
      // actually picks a file, and a static import put ~400 kB of SheetJS
      // into the first load of every page that can open this modal.
      const XLSX = await import("xlsx");
      // A CSV is read as UTF-8 text with every cell kept as text, so
      // "0812…" keeps its 0 and "tökö" stays readable (importFileRead.ts).
      const { data: input, options } = importFileReadArgs(file.name, data);
      const workbook = XLSX.read(input, options);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

      if (rows.length === 0) throw new Error(text.toasts.fileEmpty);

      setRawData(rows);
      setColumnMappings(
        Object.keys(rows[0]).map((column) => ({ excelColumn: column, apiField: suggestContactField(column) })),
      );
      setStep("mapping");
    } catch (error: any) {
      notify.error(formatText(text.toasts.readFailed, { message: error.message }));
    } finally {
      setIsLoading(false);
    }
  };

  // Leaving Mapping: the file check runs on the new rows (useMemo above), and
  // earlier choices belong to the old rows, so they are cleared.
  const buildRows = () => {
    setMappedRows(mapFileRows(rawData, columnMappings));
    setResolutions({});
    setStep("check");
  };

  const followImport = (jobIds: string[]) =>
    watchImport({ module: config.module, view, groupIds, fileName: file?.name || formatText(text.fallbackFileName, { labels: words.labels }), jobIds });

  const uploadRows = async () => {
    if (!rowsToSend || rowsToSend.length === 0) return;

    // Locks the Import button (disabled while isLoading) until every part is
    // sent, so the file cannot go out twice (FE-3).
    setIsLoading(true);

    try {
      const token = await getToken();
      if (!token) throw new Error("No authentication token");

      // Every part of up to IMPORT_CHUNK_SIZE rows (2,000, FE-9) is a job of
      // its own. Rows are created by the jobs, not by these requests.
      // Duplicates inside the file are settled before the split, so the parts
      // never repeat one another (BE Q-6).
      const jobBody = importJobBody(config, groupIds);
      const { jobIds } = await uploadImportParts({
        rows: rowsToSend,
        rowsKey: config.rowsKey,
        fileName: file?.name,
        send: (body) => startImportJob(token, config.module, { ...jobBody, ...body }),
      });
      // The import dock follows the file (FE-1).
      followImport(jobIds);

      notify.success(formatText(text.toasts.started, { label: words.label }), {
        description:
          pluralText(text.toasts.startedRows, rowsToSend.length, locale) +
          (jobIds.length > 1 ? formatText(text.toasts.inParts, { parts: jobIds.length }) : "") +
          text.toasts.track,
      });
      // Not a warning: skipping these rows is the rule, it is only recorded.
      if (summary.skipped > 0) {
        notify.info(pluralText(text.toasts.skipped, summary.skipped, locale));
      }
      if (summary.invalid > 0) {
        notify.warning(pluralText(text.toasts.invalid, summary.invalid, locale));
      }
      handleClose();
      onSuccess();
    } catch (error: any) {
      notify.error(formatText(text.toasts.uploadFailed, { nouns: words.nouns }), {
        description: describeUploadError(error, text.uploadError),
        duration: 10000,
      });
      // Earlier parts were imported: follow them and show them. The wizard
      // starts over, or reopening it would offer to send the same rows again.
      if (error instanceof ImportPartsError && error.part > 1) {
        followImport(error.jobIds);
        handleClose();
        onSuccess();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const backButton = (to: ImportStep) => (
    <AppButton onClick={() => setStep(to)} variantStyle="outline" color="primary" disabled={isLoading}>
      <div className="flex items-center gap-2">
        <ArrowLeft className="w-4 h-4" /> {text.buttons.back}
      </div>
    </AppButton>
  );

  const nextLabel = (label: string) => (
    <div className="flex items-center gap-2">
      {label} <ArrowRight className="w-4 h-4" />
    </div>
  );

  const busyLabel = (label: string) => (
    <div className="flex items-center gap-2">
      <Loader2 className="animate-spin w-5 h-5" />
      {label}
    </div>
  );

  const footer = (left: React.ReactNode, next: React.ReactNode) => (
    <div className="flex w-full justify-between gap-3 font-medium">
      <div>{left}</div>
      <div className="flex gap-3">
        <AppButton onClick={handleClose} variantStyle="outline" color="primary" disabled={isLoading}>
          {text.buttons.cancel}
        </AppButton>
        {next}
      </div>
    </div>
  );

  const actions: Record<ImportStep, React.ReactNode> = {
    upload: footer(
      null,
      <AppButton onClick={parseFile} disabled={isLoading || !file} variantStyle="primary" color="primary">
        {isLoading ? busyLabel(text.buttons.reading) : nextLabel(text.buttons.next)}
      </AppButton>,
    ),
    mapping: footer(
      backButton("upload"),
      <AppButton onClick={buildRows} disabled={mappingProblems.length > 0} variantStyle="primary" color="primary">
        {nextLabel(text.buttons.check)}
      </AppButton>,
    ),
    check: footer(
      backButton("mapping"),
      <AppButton
        onClick={() => setStep("preview")}
        disabled={!rowsToSend || rowsToSend.length === 0}
        variantStyle="primary"
        color="primary"
      >
        {nextLabel(text.buttons.preview)}
      </AppButton>,
    ),
    preview: footer(
      backButton("check"),
      <AppButton
        onClick={uploadRows}
        disabled={isLoading || !rowsToSend || rowsToSend.length === 0}
        variantStyle="primary"
        color="primary"
      >
        {isLoading
          ? busyLabel(text.buttons.importing)
          : pluralText(text.buttons.import, rowsToSend?.length ?? 0, locale, {
              label: words.label,
              labels: words.labels,
            })}
      </AppButton>,
    ),
  };

  return (
    <>
      <AppDialog
        open={open}
        onClose={() => !isLoading && setShowCloseConfirmation(true)}
        title={words.title}
        description={formatText(text.descriptions[step], { noun: words.noun, nouns: words.nouns })}
        maxWidth="md"
        actions={actions[step]}
      >
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {STEP_ORDER.map((key, index) => (
              <React.Fragment key={key}>
                {index > 0 && <div className="w-6 h-px bg-gray-300" />}
                <div className={`flex items-center gap-1 text-sm ${step === key ? "text-[#5479EE] font-medium" : "text-gray-400"}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === key ? "bg-[#5479EE] text-white" : "bg-gray-200"}`}>
                    {index + 1}
                  </span>
                  {text.steps[key]}
                </div>
              </React.Fragment>
            ))}
          </div>

          {step === "upload" && <ImportUploadStep file={file} onFile={setFile} template={config.template} />}

          {step === "mapping" && (
            <ImportMappingStep
              mappings={columnMappings}
              onMappingsChange={setColumnMappings}
              fields={shownFields}
              onFieldsChange={setFields}
              firstRow={rawData[0]}
              problems={mappingProblems}
            />
          )}

          {step === "check" && (
            <>
              <ImportCheckStep check={check} resolutions={resolutions} onOpenGroup={setOpenGroup} />
              {summary.needChoice > 0 && (
                <p className="text-sm text-amber-700 mt-3">{text.resolveAll}</p>
              )}
            </>
          )}

          {step === "preview" && rowsToSend && <ImportPreviewStep rows={rowsToSend} mappedFields={mappedFields} />}
        </div>
      </AppDialog>

      <FileDuplicateDialog
        rows={mappedRows}
        group={openGroup === null ? null : check.groups[openGroup] ?? null}
        resolution={openGroup === null ? undefined : resolutions[openGroup]}
        onResolve={(resolution) => {
          if (openGroup !== null) setResolutions((prev) => ({ ...prev, [openGroup]: resolution }));
          setOpenGroup(null);
        }}
        onClose={() => setOpenGroup(null)}
      />

      <ConfirmationPopup
        isOpen={showCloseConfirmation}
        onClose={() => setShowCloseConfirmation(false)}
        onConfirm={() => {
          setShowCloseConfirmation(false);
          handleClose();
        }}
        title={text.closeConfirm.title}
        description={text.closeConfirm.description}
        confirmText={text.closeConfirm.confirm}
        cancelText={text.closeConfirm.cancel}
        variant="discard"
      />
    </>
  );
};
