"use client";

import { Calendar, Check, ChevronDown, Maximize2, X } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { CheckBox, Option, Panel, PanelLabel, PanelLine } from "./parts";

// Pictures of what the buttons of every SuperTable open. A page's guide passes
// its own columns, filters and actions.

/**
 * The sort menu: each column twice, smallest first and largest first.
 * `twoColumns`: for a table with many columns, a column's two choices side by
 * side, so the list is half as long and fits a low screen.
 */
export const SortPreview = ({ columns, twoColumns }: { columns: string[]; twoColumns?: boolean }) => {
  const { t } = useT();
  const directions = [t.table.sortAsc, t.table.sortDesc];
  if (twoColumns) {
    return (
      <Panel className="flex-1">
        {columns.map((column) => (
          <div key={column} className="grid grid-cols-2">
            {directions.map((direction) => (
              <div key={direction} className="min-w-0 px-2.5 py-px">
                <div className="truncate text-[10.5px] leading-[13px]">{column}</div>
                <div className="truncate text-[9px] leading-[11px] text-gray-500">{direction}</div>
              </div>
            ))}
          </div>
        ))}
      </Panel>
    );
  }
  return (
    <Panel className="w-[200px]">
      {columns.flatMap((column) =>
        directions.map((direction) => (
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
  | {
      label: string;
      mark: "radio" | "checkbox";
      options: string[];
      /** Its first option is on. */
      on?: boolean;
      /** How many options after `options` are the user's own data (names), drawn as grey bars. */
      hidden?: number;
    }
  /** A date range: two empty date boxes, as FilterPanel draws them. */
  | { label: string; mark: "dates" }
  /** A closed dropdown (a long list, or one to pick several from), showing what is chosen. */
  | { label: string; mark: "select"; value: string };

const DateBox = () => (
  <span className="flex h-[18px] min-w-0 flex-1 items-center justify-end rounded border border-gray-300 px-1">
    <Calendar size={10} className="shrink-0 text-gray-500" />
  </span>
);

const FilterOptions = ({ group }: { group: FilterGroup }) => {
  switch (group.mark) {
    case "dates":
      return (
        <div className="flex items-center gap-1 px-2.5 pb-1 pt-[3px] text-gray-500">
          <DateBox />–<DateBox />
        </div>
      );
    case "select":
      return (
        <div className="px-2.5 pb-1 pt-[3px]">
          <div className="flex items-center gap-1 rounded border border-gray-300 px-1.5 py-0.5">
            <span className="truncate">{group.value}</span>
            <ChevronDown size={11} className="ml-auto shrink-0 text-gray-500" />
          </div>
        </div>
      );
    default:
      return (
        <>
          {group.options.map((option, i) => (
            <Option key={option} label={option} mark={group.mark} checked={group.on && i === 0} />
          ))}
          {Array.from({ length: group.hidden ?? 0 }, (_, i) => (
            <Option key={`hidden-${i}`} mark={group.mark} />
          ))}
        </>
      );
  }
};

/** `className` can lay the groups out in columns (`columns-2`); a group is never split between two. */
export const FilterPreview = ({ groups, className }: { groups: FilterGroup[]; className?: string }) => (
  <Panel className={cn("flex-[3]", className)}>
    {groups.map((group) => (
      <div key={group.label} className="break-inside-avoid">
        <PanelLabel>{group.label}</PanelLabel>
        <FilterOptions group={group} />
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

export interface BulkButton {
  label: string;
  danger?: boolean;
  /** How AppButton draws it, when it is not a filled one: `outline`, green `success`, or a pale `soft` fill. */
  look?: "outline" | "success" | "soft";
}

/** How a bulk bar draws an AppButton; also for a bulk bar inside a bigger picture. */
export const bulkButtonClass = ({ danger, look }: Pick<BulkButton, "danger" | "look">) => {
  switch (look) {
    case "outline":
      return danger ? "border border-red-500 py-[3px] text-red-500" : "border border-[#5479EE] py-[3px] text-[#5479EE]";
    case "success":
      return "bg-[#22C55E] text-white";
    case "soft":
      return danger ? "bg-[#FEF2F2] text-[#EF4444] dark:bg-red-500/15" : "bg-[#DDE4FC] text-[#5479EE] dark:bg-[#5479EE]/20";
    default:
      return danger ? "bg-red-500 text-white" : "bg-[#5479EE] text-white";
  }
};

/** Rows that are ticked, and the bar that appears above them. */
export const BulkPreview = ({ count, actions }: { count: number; actions: BulkButton[] }) => {
  const { t } = useT();
  return (
    <Panel className="flex-1 py-0">
      <div className="flex items-center gap-1.5 bg-[#E0E7FD] px-2.5 py-2 dark:bg-[#1A2340]">
        {/* Buttons that do not fit go to a second line, whole, instead of being cut. */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <span className="whitespace-nowrap text-[11px] font-semibold">{formatText(t.table.selected, { count })}</span>
          {actions.map((action) => (
            <span
              key={action.label}
              className={cn("whitespace-nowrap rounded-[5px] px-2 py-1 text-[11px] font-semibold", bulkButtonClass(action))}
            >
              {action.label}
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
  /**
   * `disabled`: shown greyed out, as the menu does with an action this row
   * cannot take. `reason`: the line RowActionsCell writes under it, saying why.
   */
  items: { label: string; icon: React.ElementType; danger?: boolean; disabled?: boolean; reason?: string }[];
  /** Smaller rows, for two menus side by side. */
  compact?: boolean;
}

/** The ⋮ menu of a row. */
export const MenuPreview = ({ items, compact }: MenuPreviewProps) => (
  <Panel className={compact ? "w-full" : "w-[200px]"}>
    {items.map(({ label, icon: Icon, danger, disabled, reason }) => (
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
          {reason ? (
            <span className="min-w-0">
              <span className="block truncate">{label}</span>
              <span className="block text-[9px] leading-3 text-gray-500">{reason}</span>
            </span>
          ) : (
            <span className="truncate">{label}</span>
          )}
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
 * `density` and `fullScreen`: whether the table turns those parts of the menu
 * on (`features.densityToggle` and `features.fullScreenToggle`); without them
 * the menu lists only the columns.
 */
export const ViewPreview = ({
  columns,
  twoColumns,
  density = true,
  fullScreen = true,
}: {
  columns: string[];
  twoColumns?: boolean;
  density?: boolean;
  fullScreen?: boolean;
}) => {
  const text = useT().t.table;
  return (
    <Panel className="flex-[3]">
      {density && (
        <>
          <PanelLabel>{text.density}</PanelLabel>
          <div className={cn(twoColumns && "grid grid-cols-3")}>
            {(["compact", "comfortable", "spacious"] as const).map((option) => (
              <div key={option} className="flex items-center gap-1.5 px-2.5 py-0.5">
                <Check size={11} className={cn("shrink-0", option !== "comfortable" && "invisible")} />
                {text.densities[option]}
              </div>
            ))}
          </div>
        </>
      )}
      {density && fullScreen && <PanelLine />}
      {fullScreen && (
        <div className="flex items-center gap-1.5 px-2.5 py-0.5">
          <Maximize2 size={11} className="shrink-0" />
          <span className="truncate">{text.fullScreen}</span>
        </div>
      )}
      {(density || fullScreen) && <PanelLine />}
      <PanelLabel>{text.columns}</PanelLabel>
      <div className={cn(twoColumns && "grid grid-cols-2")}>
        {columns.map((column) => (
          <Option key={column} mark="checkbox" checked label={column} />
        ))}
      </div>
    </Panel>
  );
};
