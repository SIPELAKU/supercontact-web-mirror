"use client";

import { Copy, History, MoreVertical, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { WA_GROUP_TABLE, type WaGroupTourStepId } from "@/lib/tours/waGroups";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { FormButtons, FormPanel, HiddenValue, Panel } from "./parts";
import { BulkPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const SELECTED = 2;

/** The buttons of AddGroupBroadcastModal in its order (keys of `t.waGroups.form`). A test compares them. */
export const ADD_BUTTONS = ["cancel", "create"] as const;

/** The Add Group window: its one field, then its buttons. */
const AddGroup = () => {
  const { form } = useT().t.waGroups;
  return (
    <FormPanel title={form.addTitle} oneColumn fields={[{ label: form.name, value: form.namePlaceholder }]}>
      <FormButtons labels={ADD_BUTTONS.map((id) => form[id])} className="mt-3" />
    </FormPanel>
  );
};

const Sort = () => {
  const { columns } = useT().t.waGroups;
  return <SortPreview columns={WA_GROUP_TABLE.columns.map((id) => columns[id])} />;
};

/** The group page's tabs, the buttons above its member list, and that list's columns, in its order. A test compares them. */
export const DETAIL_TABS = ["recipients", "campaigns"] as const;
export const DETAIL_BUTTONS = ["importHistory", "import", "addRecipient"] as const;
export const MEMBER_COLUMNS = ["name", "email", "phone", "company"] as const;

const DETAIL_BUTTON_ICONS = { importHistory: History, import: Upload, addRecipient: Plus };
const MEMBER_WIDTHS = "grid-cols-[1fr_1.2fr_1fr_1fr]";

/**
 * What a row opens: the group's page. Its name and number grey, the two tabs
 * with Recipients open, the buttons that add members (the last one filled, as
 * on the page), and the member list with grey rows.
 */
const GroupPage = () => {
  const { detail } = useT().t.waGroups;
  // "{count} Penerima": the number is the group's own, so it is a grey bar.
  const [before, after] = detail.recipientCount.other.split("{count}");
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <HiddenValue width="70%" className="max-w-[45%]" />
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#5479EE] px-2 py-[3px] text-[10px] font-medium leading-3 text-white">
          {before.trim() && <span>{before.trim()}</span>}
          <span className="h-1.5 w-3 rounded-full bg-white/70" />
          {after.trim() && <span>{after.trim()}</span>}
        </span>
      </div>
      <div className="mt-2 flex gap-3 border-b border-gray-200 text-[10.5px] font-semibold">
        {DETAIL_TABS.map((id, i) => (
          <span
            key={id}
            className={cn("truncate pb-1", i === 0 ? "border-b-2 border-[#5479EE] text-[#5479EE]" : "text-gray-500")}
          >
            {detail.tabs[id]}
          </span>
        ))}
      </div>
      {/* One line, as on the page. */}
      <div className="mt-2 flex gap-1">
        {DETAIL_BUTTONS.map((id, i) => {
          const Icon = DETAIL_BUTTON_ICONS[id];
          const main = i === DETAIL_BUTTONS.length - 1;
          return (
            <span
              key={id}
              className={cn(
                "flex min-w-0 items-center gap-1 whitespace-nowrap rounded px-1 py-0.5 text-[9.5px] font-semibold",
                main ? "bg-[#5479EE] text-white" : "border border-[#5479EE] text-[#5479EE]",
              )}
            >
              <Icon size={10} className="shrink-0" />
              {detail[id]}
            </span>
          );
        })}
      </div>
      <div className="mt-2 rounded border border-gray-200">
        <div className={cn("grid gap-x-2 px-2 py-1 text-[9px] font-semibold text-gray-500", MEMBER_WIDTHS)}>
          {MEMBER_COLUMNS.map((id) => (
            <span key={id} className="truncate">
              {detail.columns[id]}
            </span>
          ))}
        </div>
        {[0, 1].map((row) => (
          <div key={row} className={cn("grid gap-x-2 border-t border-gray-200 px-2 py-1", MEMBER_WIDTHS)}>
            {MEMBER_COLUMNS.map((id, i) => (
              <HiddenValue key={id} width={["75%", "85%", "70%", "60%"][(i + row) % 4]} />
            ))}
          </div>
        ))}
      </div>
    </Panel>
  );
};

/** The bulk bar's buttons in GroupBroadcastingTable's order, with the look AppButton gives each. A test compares them. */
export const BULK_BUTTONS = [{ id: "duplicate", look: "outline" }, { id: "delete", danger: true }] as const;

const Bulk = () => {
  const { bulk } = useT().t.waGroups;
  return (
    <BulkPreview
      count={SELECTED}
      actions={BULK_BUTTONS.map((button) => ({ ...button, label: formatText(bulk[button.id], { count: SELECTED }) }))}
    />
  );
};

const ROW_ACTION_ICONS = { duplicate: Copy, edit: Pencil, delete: Trash2 };

const RowMenu = () => {
  const { actions } = useT().t.waGroups;
  return (
    <div className="flex flex-1 justify-end">
      <MenuPreview
        items={WA_GROUP_TABLE.rowActions.map((id) => ({ label: actions[id], icon: ROW_ACTION_ICONS[id], danger: id === "delete" }))}
      />
    </div>
  );
};

/** The list once it has groups, for who has none yet: every value grey. */
const EXAMPLE_WIDTHS = "grid-cols-[1.4fr_0.7fr_1fr_10px]";

const Example = () => {
  const { columns } = useT().t.waGroups;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-2 px-2.5 py-1.5 text-[9.5px] font-semibold text-gray-500", EXAMPLE_WIDTHS)}>
        {WA_GROUP_TABLE.columns.map((id) => (
          <span key={id} className="truncate">
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {[0, 1, 2].map((row) => (
        <div key={row} className={cn("grid items-center gap-x-2 border-t border-gray-200 px-2.5 py-1.5", EXAMPLE_WIDTHS)}>
          <HiddenValue width={["80%", "65%", "72%"][row]} />
          <HiddenValue width="40%" />
          <HiddenValue width="85%" />
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

/** GroupBroadcastingTable turns on neither density nor full screen: its menu lists only the columns. A test compares them. */
export const VIEW_OPTIONS = { density: false, fullScreen: false } as const;

const View = () => {
  const { columns } = useT().t.waGroups;
  return <ViewPreview columns={WA_GROUP_TABLE.columns.map((id) => columns[id])} {...VIEW_OPTIONS} />;
};

/** What the highlighted parts of /whatsapp-marketing/group-broadcasting open or mean, by step. */
export const WA_GROUP_PREVIEWS: Partial<Record<WaGroupTourStepId, React.ComponentType>> = {
  add: AddGroup,
  search: Sort,
  row: GroupPage,
  select: Bulk,
  actions: RowMenu,
  empty: Example,
  view: View,
};
