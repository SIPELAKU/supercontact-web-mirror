"use client";

import { Fragment } from "react";
import { Download, Upload } from "lucide-react";
import {
  IMPORT_ACTION_BUTTONS,
  importJobActions,
  importStatusColor,
} from "@/components/import-history/importJobState";
import type { Dictionary } from "@/lib/constants/i18n";
import { useT } from "@/lib/hooks/useT";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { ChipPreview, HiddenValue, Panel } from "./parts";

// The import window and Import History are shared by Contacts, Subscribers and
// Recipients (ImportFileModal and ImportHistoryModal with another `view`), so
// their pictures are too. Each guide says which module it draws.

/** A module of ImportFileModal, as in `t.importWizard.modules`. */
export type ImportPictureModule = keyof Dictionary["importWizard"]["modules"];

/** The import window at its first step, as ImportFileModal and ImportUploadStep draw it. */
export const ImportWindow = ({ module }: { module: ImportPictureModule }) => {
  const { modules, steps, descriptions, upload } = useT().t.importWizard;
  const words = modules[module];
  return (
    <Panel className="flex-1 px-3.5 py-3">
      <div className="text-[14px] font-semibold text-[#5479EE]">{words.title}</div>
      <div className="truncate text-[10px] text-gray-500">
        {formatText(descriptions.upload, { noun: words.noun, nouns: words.nouns })}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {(Object.keys(steps) as (keyof typeof steps)[]).map((id, i) => (
          <Fragment key={id}>
            {i > 0 && <span className="h-px w-2.5 bg-gray-300" />}
            <span className={cn("flex items-center gap-1 text-[10px]", i === 0 ? "font-medium text-[#5479EE]" : "text-gray-400")}>
              <span
                className={cn(
                  "flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px]",
                  i === 0 ? "bg-[#5479EE] text-white" : "bg-gray-200",
                )}
              >
                {i + 1}
              </span>
              {steps[id]}
            </span>
          </Fragment>
        ))}
      </div>
      <div className="mt-2.5 flex flex-col items-center rounded-lg border-2 border-dashed border-gray-300 px-3 py-2.5 text-center">
        <span className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200">
          <Upload size={14} className="text-gray-600" />
        </span>
        <div className="mt-1.5 text-[11px] font-medium leading-3.5">{upload.choose}</div>
        <div className="text-[9.5px] text-gray-500">{upload.formats}</div>
        <span className="mt-1.5 rounded-md border border-[#5479EE] px-2.5 py-0.5 text-[10.5px] font-medium text-[#5479EE]">
          {upload.browse}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-1 text-[10.5px] text-[#5479EE]">
        <Download size={11} className="shrink-0" />
        {upload.template}
      </div>
    </Panel>
  );
};

/** A list of ImportHistoryModal, as in `t.importHistory.views`. */
export type ImportHistoryPictureView = keyof Dictionary["importHistory"]["views"];

/**
 * Three imports in Import History, each with the buttons its status gets; the
 * tooltip of one is shown, in MUI's tooltip grey (a fixed colour: dark mode
 * turns Tailwind's greys light).
 */
const JOBS = [
  { status: "Processing", percent: 45 },
  { status: "Waiting for Review", percent: 70 },
  { status: "Completed", percent: 100, tip: "rollback" },
] as const;

// The status and the buttons keep their whole width; the file name and the bar share the rest.
const JOB_COLUMNS = "grid-cols-[1fr_max-content_0.9fr_max-content]";

export const HistoryWindow = ({ view }: { view: ImportHistoryPictureView }) => {
  const { title, views, columns, statuses, actions } = useT().t.importHistory;
  // "Riwayat Impor: {label}" in two parts, so the check sees only the app's words.
  const [before, after] = title.split("{label}");
  return (
    // Room below the last row for its tooltip.
    <Panel className="flex-1 px-3 pb-8 pt-2.5">
      <div className="truncate text-[13px] font-bold text-[#5479EE]">
        {before}
        <span>{views[view]}</span>
        {after}
      </div>
      <div
        className={cn(
          "mt-2 grid items-center gap-x-2 border-b border-gray-200 pb-1 text-[9px] font-semibold text-gray-500",
          JOB_COLUMNS,
        )}
      >
        {[columns.fileName, columns.status, columns.progress, columns.actions].map((label) => (
          <span key={label} className="truncate">
            {label}
          </span>
        ))}
      </div>
      {JOBS.map((job) => (
        <div key={job.status} className={cn("grid items-center gap-x-2 border-b border-gray-100 py-2", JOB_COLUMNS)}>
          <HiddenValue width="80%" />
          <ChipPreview label={statuses[job.status]} color={importStatusColor(job.status)} outlined />
          <span className="h-1.5 overflow-hidden rounded-full bg-gray-200">
            <span
              className={cn("block h-full rounded-full", job.percent === 100 ? "bg-green-500" : "bg-blue-500")}
              style={{ width: `${job.percent}%` }}
            />
          </span>
          <span className="relative flex gap-1">
            {importJobActions(job.status).map((action) => {
              const { icon: Icon, color } = IMPORT_ACTION_BUTTONS[action];
              return <Icon key={action} size={13} style={{ color }} className="shrink-0" />;
            })}
            {"tip" in job && (
              <span className="absolute right-0 top-full mt-1.5 whitespace-nowrap rounded bg-[#616161] px-1.5 py-1 text-[9.5px] font-medium text-white">
                {actions[job.tip]}
              </span>
            )}
          </span>
        </div>
      ))}
    </Panel>
  );
};
