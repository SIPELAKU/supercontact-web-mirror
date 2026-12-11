"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, Info } from "lucide-react";
import {
  fileCheckSummary,
  groupStatus,
  type FileCheck,
  type GroupResolution,
  type GroupStatus,
} from "@/lib/utils/importFileDuplicates";
import { rowIssueText, type RowIssueCode } from "@/lib/utils/importRules";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, pluralText } from "@/lib/utils/language";

interface ImportCheckStepProps {
  check: FileCheck;
  resolutions: Record<number, GroupResolution>;
  onOpenGroup: (position: number) => void;
}

// Long files can have thousands of invalid rows; the first ones are enough
// to see what to fix in the file.
const INVALID_ROWS_SHOWN = 200;

// The chip colours; the words are importWizard.check.statuses. `identical`:
// no value contradicts another (identical rows, or rows that fill in each
// other's blanks), so they become one row without asking.
const STATUS_CLASS: Record<GroupStatus, string> = {
  needs_choice: "bg-amber-50 text-amber-700",
  merged: "bg-green-50 text-green-700",
  identical: "bg-gray-100 text-gray-600",
  removed: "bg-red-50 text-red-600",
};

const rowList = (indices: number[]) => indices.map((i) => i + 1).join(", ");

// FE-6: what the file check found, before anything is sent. Display only:
// the modal owns the check, the choices and the dialog.
export const ImportCheckStep = ({ check, resolutions, onOpenGroup }: ImportCheckStepProps) => {
  const { t, language } = useT();
  const text = t.importWizard.check;
  const locale = dateLocale(language);
  const [showInvalid, setShowInvalid] = useState(false);
  const summary = fileCheckSummary(check, resolutions);

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-auto text-sm">
      <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-800">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>
          <span className="font-semibold">{pluralText(text.rows, summary.toSend, locale)}</span> {text.willImport}
        </span>
      </div>

      {summary.groups > 0 && (
        <section className="rounded-lg border border-gray-200">
          <header className="flex items-center gap-2 border-b border-gray-100 px-4 py-3">
            <Copy className="h-4 w-4 shrink-0 text-[#5479EE]" />
            <span className="font-medium text-gray-900">
              {pluralText(text.groups, summary.groups, locale)}
              {summary.needChoice > 0 && (
                <span className="text-amber-700"> {formatText(text.needChoice, { count: summary.needChoice })}</span>
              )}
            </span>
          </header>
          <ul className="max-h-56 divide-y divide-gray-100 overflow-auto">
            {check.groups.map((group, position) => {
              const status = groupStatus(group, resolutions[position]);

              return (
                <li key={group.rows[0]} className="flex items-center justify-between gap-3 px-4 py-2">
                  <span className="text-gray-700">{formatText(text.rowList, { rows: rowList(group.rows) })}</span>
                  <span className="flex items-center gap-2">
                    <span className={`rounded px-2 py-0.5 text-xs ${STATUS_CLASS[status]}`}>{text.statuses[status]}</span>
                    <button
                      type="button"
                      onClick={() => onOpenGroup(position)}
                      className="text-xs font-medium text-[#5479EE] hover:underline"
                    >
                      {status === "needs_choice" ? text.resolve : text.change}
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {summary.invalid > 0 && (
        <section className="rounded-lg border border-red-200">
          <header className="flex items-center justify-between gap-2 px-4 py-3">
            <span className="flex items-center gap-2 font-medium text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {pluralText(text.invalid, summary.invalid, locale)}
            </span>
            <button
              type="button"
              onClick={() => setShowInvalid((open) => !open)}
              className="text-xs font-medium text-[#5479EE] hover:underline"
            >
              {showInvalid ? text.hide : text.show}
            </button>
          </header>
          {showInvalid && (
            <ul className="max-h-56 divide-y divide-red-50 overflow-auto border-t border-red-100">
              {check.invalid.slice(0, INVALID_ROWS_SHOWN).map(({ index, issues }) => (
                <li key={index} className="px-4 py-2">
                  <span className="font-medium text-gray-900">{formatText(text.row, { row: index + 1 })}</span>{" "}
                  <span className="text-gray-700">
                    {issues
                      .map((issue) =>
                        issue.code
                          ? rowIssueText(
                              { field: issue.field, code: issue.code as RowIssueCode, values: issue.values },
                              t.importWizard.issues,
                              t.contacts.fieldLabels,
                            )
                          : issue.message,
                      )
                      .join(", ")}
                  </span>
                </li>
              ))}
              {check.invalid.length > INVALID_ROWS_SHOWN && (
                <li className="px-4 py-2 text-xs text-gray-500">
                  {formatText(text.more, {
                    count: (check.invalid.length - INVALID_ROWS_SHOWN).toLocaleString(locale),
                  })}
                </li>
              )}
            </ul>
          )}
        </section>
      )}

      {summary.skipped > 0 && (
        <p className="flex items-center gap-2 px-1 text-gray-500">
          <Info className="h-4 w-4 shrink-0" />
          {pluralText(text.skipped, summary.skipped, locale)}
        </p>
      )}
    </div>
  );
};
