"use client";

import { Copy, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { HiddenValue, Panel } from "./parts";
import { MenuPreview } from "./TablePreviews";

// Pictures of a table whose rows have an icon pinned beside ⋮ (a row action
// with `placement: 'quick'`, which RowActionsCell draws as an icon instead of
// a menu item): WhatsApp Recipients and Email Subscribers. Each guide passes
// its own table and words.

export type QuickRowAction = "edit" | "duplicate" | "delete";

/** What the table has, in its order: the keys of its columns and the ids of its row actions. A test of each guide compares it with the table. */
export interface QuickRowTable {
  columns: readonly string[];
  rowActions: readonly QuickRowAction[];
  /** Shown as an icon next to ⋮, not in the menu. */
  quickActions: readonly QuickRowAction[];
}

const ROW_ACTION_ICONS = { edit: Pencil, duplicate: Copy, delete: Trash2 };

/** The row's own icons, as RowActionsCell draws them: the pinned ones, then ⋮. */
const RowIcons = ({ table, open }: { table: QuickRowTable; open?: boolean }) => (
  <span className="flex shrink-0 items-center gap-1">
    {table.quickActions.map((id) => {
      const Icon = ROW_ACTION_ICONS[id];
      return <Icon key={id} size={12} className="text-red-600" />;
    })}
    <span className={cn("flex rounded-full p-0.5", open && "bg-gray-200")}>
      <MoreVertical size={12} className="text-gray-500" />
    </span>
  </span>
);

/** The pinned icons beside ⋮, and the menu ⋮ opens with the rest. `labels`: the words of the row actions. */
export const QuickRowMenuPreview = ({ table, labels }: { table: QuickRowTable; labels: Record<QuickRowAction, string> }) => (
  // On the right, where the row has them. Panel aligns itself to the start, hence the wrappers.
  <div className="flex w-full flex-col items-end gap-1">
    <div>
      <Panel className="flex items-center gap-2 px-2.5 py-1.5">
        <HiddenValue width="70%" className="w-16 flex-none" />
        <RowIcons table={table} open />
      </Panel>
    </div>
    <div>
      <MenuPreview
        items={table.rowActions
          .filter((id) => !table.quickActions.includes(id))
          .map((id) => ({ label: labels[id], icon: ROW_ACTION_ICONS[id] }))}
      />
    </div>
  </div>
);

const EXAMPLE_WIDTHS = ["78%", "70%", "62%", "55%"];

/**
 * The list once it has records, for who has none yet: the column names, three
 * rows with every value grey, and the icons of each row. `columns`: the names
 * of the table's columns, by key.
 */
export const QuickRowExamplePreview = ({ table, columns }: { table: QuickRowTable; columns: Record<string, string> }) => {
  // The last column a little narrower, then the icons at their own width.
  const gridTemplateColumns = [...table.columns.map((_, i) => (i === table.columns.length - 1 ? "0.8fr" : "1fr")), "max-content"].join(" ");
  return (
    <Panel className="flex-1 py-0">
      <div
        className="grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500"
        style={{ gridTemplateColumns }}
      >
        {table.columns.map((id) => (
          <span key={id} className="truncate">
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {[0, 1, 2].map((row) => (
        <div key={row} className="grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-2" style={{ gridTemplateColumns }}>
          {table.columns.map((id, i) => (
            <HiddenValue key={id} width={i === row ? "85%" : EXAMPLE_WIDTHS[i % EXAMPLE_WIDTHS.length]} />
          ))}
          <RowIcons table={table} />
        </div>
      ))}
    </Panel>
  );
};
