"use client";

import { Calendar, Check, Maximize2, X } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { CheckBox, Option, Panel, PanelLabel, PanelLine } from "./parts";

// Pictures of what the buttons of every SuperTable open. A page's guide passes
// its own columns, filters and actions.

export const SortPreview = ({ columns }: { columns: string[] }) => {
  const { t } = useT();
  return (
    <Panel className="w-[200px]">
      {columns.flatMap((column) =>
        [t.table.sortAsc, t.table.sortDesc].map((direction) => (
          <div key={column + direction} className="px-3.5 py-[3px]">
            <div className="truncate leading-[14px]">{column}</div>
            <div className="truncate text-[9.5px] leading-3 text-gray-500">{direction}</div>
          </div>
        )),
      )}
    </Panel>
  );
};

type FilterGroup =
  | { label: string; mark: "radio" | "checkbox"; options: string[]; /** Its first option is on. */ on?: boolean }
  /** A date range: two empty date boxes, as FilterPanel draws them. */
  | { label: string; mark: "dates" };

const DateBox = () => (
  <span className="flex h-[18px] min-w-0 flex-1 items-center justify-end rounded border border-gray-300 px-1">
    <Calendar size={10} className="shrink-0 text-gray-500" />
  </span>
);

export const FilterPreview = ({ groups }: { groups: FilterGroup[] }) => (
  <Panel className="flex-[3]">
    {groups.map((group) => (
      <div key={group.label}>
        <PanelLabel>{group.label}</PanelLabel>
        {group.mark === "dates" ? (
          <div className="flex items-center gap-1 px-2.5 pb-1 pt-[3px] text-gray-500">
            <DateBox />–<DateBox />
          </div>
        ) : (
          group.options.map((option, i) => (
            <Option key={option} label={option} mark={group.mark} checked={group.on && i === 0} />
          ))
        )}
      </div>
    ))}
  </Panel>
);

/** The list a dropdown opens, with its first option chosen. */
export const DropdownPreview = ({ options }: { options: string[] }) => (
  <Panel className="flex-[2]">
    {options.map((option, i) => (
      <div key={option} className={cn("truncate px-3 py-1.5", i === 0 && "bg-[#E0E7FD] dark:bg-[#1A2340]")}>
        {option}
      </div>
    ))}
  </Panel>
);

/** Rows that are ticked, and the bar that appears above them. */
export const BulkPreview = ({ count, actions }: { count: number; actions: { label: string; danger?: boolean }[] }) => {
  const { t } = useT();
  return (
    <Panel className="flex-1 py-0">
      <div className="flex items-center gap-1.5 bg-[#E0E7FD] px-2.5 py-2 dark:bg-[#1A2340]">
        {/* Buttons that do not fit go to a second line, whole, instead of being cut. */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <span className="whitespace-nowrap text-[11px] font-semibold">{formatText(t.table.selected, { count })}</span>
          {actions.map(({ label, danger }) => (
            <span
              key={label}
              className={cn(
                "whitespace-nowrap rounded-[5px] px-2 py-1 text-[11px] font-semibold text-white",
                danger ? "bg-red-500" : "bg-[#5479EE]",
              )}
            >
              {label}
            </span>
          ))}
        </div>
        <X size={12} className="shrink-0 text-gray-500" />
      </div>
      {Array.from({ length: count + 2 }, (_, row) => (
        <div
          key={row}
          className={cn(
            "flex items-center gap-2.5 border-t border-gray-200 px-2.5 py-2.5",
            row < count && "bg-[#F1F4FE] dark:bg-[#151d36]",
          )}
        >
          <CheckBox checked={row < count} />
          <span className="h-4 w-4 shrink-0 rounded bg-gray-300" />
          <span className="h-1.5 rounded-full bg-gray-300" style={{ width: `${[38, 46, 32, 42][row % 4]}%` }} />
          <span className="ml-auto h-1.5 w-[18%] rounded-full bg-gray-200" />
        </div>
      ))}
    </Panel>
  );
};

interface MenuPreviewProps {
  /** `disabled`: shown greyed out, as the menu does with an action this row cannot take. */
  items: { label: string; icon: React.ElementType; danger?: boolean; disabled?: boolean }[];
  /** Smaller rows, for two menus side by side. */
  compact?: boolean;
}

/** The ⋮ menu of a row. */
export const MenuPreview = ({ items, compact }: MenuPreviewProps) => (
  <Panel className={compact ? "w-full" : "w-[200px]"}>
    {items.map(({ label, icon: Icon, danger, disabled }) => (
      <div key={label}>
        {danger && <PanelLine />}
        <div
          className={cn(
            "flex items-center",
            compact ? "gap-1.5 px-2 py-1 text-[11px]" : "gap-2.5 px-3.5 py-2 text-[12.5px]",
            danger && "text-red-600",
            disabled && "opacity-40",
          )}
        >
          <Icon size={compact ? 12 : 14} className="shrink-0" />
          <span className="truncate">{label}</span>
        </div>
      </div>
    ))}
  </Panel>
);

export const ExportPreview = ({ columns, count }: { columns: string[]; count: number }) => {
  const text = useT().t.table.export;
  return (
    <Panel className="flex-[4]">
      <div className="truncate px-2.5 pt-1 text-[12.5px] font-semibold">{text.title}</div>
      <PanelLabel>{text.rows}</PanelLabel>
      <Option mark="radio" checked label={formatText(text.allRows, { count })} />
      <Option mark="radio" label={formatText(text.loadedRows, { count })} />
      <PanelLabel>{text.format}</PanelLabel>
      <div className="flex gap-1 px-2.5 pb-0.5 text-[10px] font-semibold">
        <span className="rounded bg-[#5479EE] px-1.5 py-0.5 text-white">Excel (.xlsx)</span>
        <span className="rounded border border-gray-300 px-1.5 py-0.5 text-gray-600">CSV (.csv)</span>
      </div>
      <PanelLabel>{text.columns}</PanelLabel>
      <div className="grid grid-cols-2">
        {columns.map((column) => (
          <Option key={column} mark="checkbox" checked label={column} />
        ))}
      </div>
    </Panel>
  );
};

/**
 * `twoColumns`: for a table with many columns, the column names side by side
 * and the densities on one line, so the last column is not cut off.
 */
export const ViewPreview = ({ columns, twoColumns }: { columns: string[]; twoColumns?: boolean }) => {
  const text = useT().t.table;
  return (
    <Panel className="flex-[3]">
      <PanelLabel>{text.density}</PanelLabel>
      <div className={cn(twoColumns && "grid grid-cols-3")}>
        {(["compact", "comfortable", "spacious"] as const).map((density) => (
          <div key={density} className="flex items-center gap-1.5 px-2.5 py-0.5">
            <Check size={11} className={cn("shrink-0", density !== "comfortable" && "invisible")} />
            {text.densities[density]}
          </div>
        ))}
      </div>
      <PanelLine />
      <div className="flex items-center gap-1.5 px-2.5 py-0.5">
        <Maximize2 size={11} className="shrink-0" />
        <span className="truncate">{text.fullScreen}</span>
      </div>
      <PanelLine />
      <PanelLabel>{text.columns}</PanelLabel>
      <div className={cn(twoColumns && "grid grid-cols-2")}>
        {columns.map((column) => (
          <Option key={column} mark="checkbox" checked label={column} />
        ))}
      </div>
    </Panel>
  );
};
