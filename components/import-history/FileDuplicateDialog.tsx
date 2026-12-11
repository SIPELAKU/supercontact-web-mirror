"use client";

import { useMemo } from "react";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppButton } from "@/components/ui/app-button";
import { ConflictChoiceTable } from "@/components/contact/duplicates/ConflictChoiceTable";
import { useDuplicateChoices } from "@/lib/hooks/useDuplicateChoices";
import { duplicateFieldLabel } from "@/lib/utils/contactDuplicate";
import {
  mergeGroup,
  type FileDuplicateGroup,
  type FileRow,
  type GroupResolution,
} from "@/lib/utils/importFileDuplicates";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

interface FileDuplicateDialogProps {
  // The rows of the file and the group to settle; null closes the dialog.
  rows: FileRow[];
  group: FileDuplicateGroup | null;
  // How the group was settled before, so reopening shows those choices.
  resolution?: GroupResolution;
  onResolve: (resolution: GroupResolution) => void;
  onClose: () => void;
}

// Duplicate rows inside one import file (FE-6): keep one value per field that
// differs and merge the rows into one, or drop them all. Nothing is sent
// here; the choice can still be changed until Import.
export const FileDuplicateDialog = ({
  rows,
  group,
  resolution,
  onResolve,
  onClose,
}: FileDuplicateDialogProps) => {
  const { t } = useT();
  const text = t.importWizard.fileDuplicate;
  const fields = useMemo(() => group?.differing ?? [], [group]);
  const sources = useMemo(
    () =>
      (group?.rows ?? []).map((index) => ({ key: String(index), label: formatText(text.row, { row: index + 1 }) })),
    [group, text.row],
  );
  const initial = useMemo(() => {
    if (resolution?.action !== "merge") return undefined;
    return Object.fromEntries(Object.entries(resolution.choices).map(([field, index]) => [field, String(index)]));
  }, [resolution]);
  const { chosen, choose, missing } = useDuplicateChoices(fields, group, initial);

  if (!group) return null;

  // Fields that need no choice: the same in every row, or filled in once.
  const merged = mergeGroup(rows, group, {});
  const asIs = Object.keys(merged)
    .filter((field) => !fields.includes(field) && merged[field]?.trim())
    .map((field) => `${duplicateFieldLabel(field, t.contacts.fieldLabels)} ${merged[field]}`);

  const merge = () =>
    onResolve({
      action: "merge",
      choices: Object.fromEntries(Object.entries(chosen).map(([field, key]) => [field, Number(key)])),
    });

  return (
    <AppDialog
      open
      onClose={onClose}
      title={formatText(text.title, { rows: group.rows.map((i) => i + 1).join(", ") })}
      description={text.description}
      maxWidth="md"
      actions={
        <div className="flex w-full flex-wrap justify-between gap-2">
          <AppButton variantStyle="outline" color="danger" onClick={() => onResolve({ action: "remove" })}>
            {formatText(text.removeAll, { count: group.rows.length })}
          </AppButton>
          <div className="flex gap-2">
            <AppButton variantStyle="outline" color="gray" onClick={onClose}>
              {text.cancel}
            </AppButton>
            <AppButton onClick={merge} disabled={missing.length > 0}>
              {text.merge}
            </AppButton>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        {fields.length > 0 ? (
          <>
            <p className="text-gray-700">{text.choose}</p>
            <ConflictChoiceTable
              fields={fields}
              sources={sources}
              valueOf={(field, key) => rows[Number(key)][field]?.trim() || "-"}
              chosen={chosen}
              onChoose={choose}
            />
          </>
        ) : (
          <p className="text-gray-700">{text.noConflict}</p>
        )}
        {missing.length > 0 && (
          <p className="text-xs text-gray-500">{formatText(text.missing, { count: missing.length })}</p>
        )}
        {asIs.length > 0 && (
          <p className="text-xs text-gray-600">
            <span className="font-medium">{text.keptAsIs}</span> {asIs.join(" · ")}
          </p>
        )}
      </div>
    </AppDialog>
  );
};
