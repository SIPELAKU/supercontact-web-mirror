"use client";

import { Copy, MoreVertical, Pencil, Trash2, User, Users } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { WA_RECIPIENT_TABLE, type WaRecipientTourStepId } from "@/lib/tours/waRecipients";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { HistoryWindow, ImportWindow } from "./ImportPreviews";
import { FormButtons, FormFields, HiddenValue, Panel } from "./parts";
import { BulkPreview, ExportPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const SELECTED = 2;
const EXPORTED = 25;

/**
 * The fields of AddRecipientModal (keys of `t.waRecipients.form.fields`), as
 * its two columns put them: left name, email, company; right phone, position,
 * address. Row by row here, so the picture has the same columns. A test
 * compares them.
 */
export const FORM_COLUMNS = {
  left: ["name", "email", "company"],
  right: ["phone", "position", "address"],
} as const;

const FORM_ROWS = FORM_COLUMNS.left.flatMap((id, i) => [id, FORM_COLUMNS.right[i]]);

/**
 * The add window in its first mode, Create manually: the mode switch, the six
 * fields, the group picker. Three columns (one per column of the form), so the
 * group picker fits the picture; its buttons are left out.
 */
const AddForm = () => {
  const { form } = useT().t.waRecipients;
  return (
    <Panel className="flex-1 px-3.5 py-3">
      <div className="text-[14px] font-semibold text-[#5479EE]">{form.addTitle}</div>
      <div className="mt-2 flex justify-center">
        <span className="flex overflow-hidden rounded-lg border border-gray-300 text-[10.5px]">
          <span className="flex items-center gap-1 bg-[#5479EE]/10 px-2 py-1 font-medium text-[#5479EE]">
            <User size={11} className="shrink-0" />
            {form.manual}
          </span>
          <span className="flex items-center gap-1 border-l border-gray-300 px-2 py-1 text-gray-600">
            <Users size={11} className="shrink-0" />
            {form.fromContacts}
          </span>
        </span>
      </div>
      <FormFields
        columns={3}
        fields={[...FORM_COLUMNS.left, ...FORM_COLUMNS.right].map((id) => ({ label: form.fields[id], value: form.placeholders[id] }))}
      />
      <FormFields columns={1} fields={[{ label: form.groupOptional, value: form.searchGroups, dropdown: true }]} />
    </Panel>
  );
};

const RecipientImport = () => <ImportWindow module="recipients" />;
const RecipientHistory = () => <HistoryWindow view="recipients" />;

const Sort = () => {
  const { columns } = useT().t.waRecipients;
  return <SortPreview columns={WA_RECIPIENT_TABLE.columns.map((id) => columns[id])} />;
};

/** What a click on a row opens: the same window in Edit mode, without the mode switch and groups; every value grey. */
const EditForm = () => {
  const { form } = useT().t.waRecipients;
  return (
    <Panel className="flex-1 px-3.5 py-3">
      <div className="text-[14px] font-semibold text-[#5479EE]">{form.editTitle}</div>
      <FormFields fields={FORM_ROWS.map((id) => ({ label: form.fields[id] }))} />
      <FormButtons labels={[form.cancel, form.saveChanges]} className="mt-3" />
    </Panel>
  );
};

/** The bulk bar's buttons in RecipientsTable's order, with the look AppButton gives each. A test compares them. */
export const BULK_BUTTONS = [
  { id: "saveAs", look: "success" },
  { id: "duplicate" },
  { id: "delete", danger: true },
  { id: "deleteAll", danger: true, look: "soft" },
] as const;

const Bulk = () => {
  const { bulk } = useT().t.waRecipients;
  return (
    <BulkPreview
      count={SELECTED}
      actions={BULK_BUTTONS.map((button) => ({
        ...button,
        label: formatText(bulk[button.id], { count: SELECTED }),
      }))}
    />
  );
};

const ROW_ACTION_ICONS = { edit: Pencil, duplicate: Copy, delete: Trash2 };
const isQuick = (id: string) => (WA_RECIPIENT_TABLE.quickActions as readonly string[]).includes(id);

/** The row's own icons, as RowActionsCell draws them: the pinned ones, then ⋮. */
const RowIcons = ({ open }: { open?: boolean }) => (
  <span className="flex shrink-0 items-center gap-1">
    {WA_RECIPIENT_TABLE.quickActions.map((id) => {
      const Icon = ROW_ACTION_ICONS[id];
      return <Icon key={id} size={12} className="text-red-600" />;
    })}
    <span className={cn("flex rounded-full p-0.5", open && "bg-gray-200")}>
      <MoreVertical size={12} className="text-gray-500" />
    </span>
  </span>
);

/** The bin icon beside ⋮, and the menu ⋮ opens with the rest. */
const RowMenu = () => {
  const { actions } = useT().t.waRecipients;
  return (
    // On the right, where the row has them. Panel aligns itself to the start, hence the wrappers.
    <div className="flex w-full flex-col items-end gap-1">
      <div>
        <Panel className="flex items-center gap-2 px-2.5 py-1.5">
          <HiddenValue width="70%" className="w-16 flex-none" />
          <RowIcons open />
        </Panel>
      </div>
      <div>
        <MenuPreview
          items={WA_RECIPIENT_TABLE.rowActions
            .filter((id) => !isQuick(id))
            .map((id) => ({ label: actions[id], icon: ROW_ACTION_ICONS[id] }))}
        />
      </div>
    </div>
  );
};

/** The list once it has recipients, for who has none yet: the columns, every value grey. */
const EXAMPLE_WIDTHS = "grid-cols-[1fr_1fr_1fr_0.8fr_max-content]";

const Example = () => {
  const { columns } = useT().t.waRecipients;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500", EXAMPLE_WIDTHS)}>
        {WA_RECIPIENT_TABLE.columns.map((id) => (
          <span key={id} className="truncate">
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {[0, 1, 2].map((row) => (
        <div key={row} className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-2", EXAMPLE_WIDTHS)}>
          {["78%", "70%", "62%", "55%"].map((width, i) => (
            <HiddenValue key={i} width={i === row ? "85%" : width} />
          ))}
          <RowIcons />
        </div>
      ))}
    </Panel>
  );
};

const ExportAndView = () => {
  const { columns } = useT().t.waRecipients;
  const names = WA_RECIPIENT_TABLE.columns.map((id) => columns[id]);
  return (
    <>
      <ExportPreview columns={names} count={EXPORTED} />
      <ViewPreview columns={names} />
    </>
  );
};

/** What the highlighted buttons of /whatsapp-marketing/recipients open, by step. */
export const WA_RECIPIENT_PREVIEWS: Partial<Record<WaRecipientTourStepId, React.ComponentType>> = {
  add: AddForm,
  import: RecipientImport,
  history: RecipientHistory,
  search: Sort,
  row: EditForm,
  select: Bulk,
  actions: RowMenu,
  empty: Example,
  view: ExportAndView,
};
