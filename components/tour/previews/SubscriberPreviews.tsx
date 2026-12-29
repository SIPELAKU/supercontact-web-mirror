"use client";

import { MoreVertical, Plus, Trash2, User, Users } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { EMAIL_SUBSCRIBER_TABLE, type EmailSubscriberTourStepId } from "@/lib/tours/emailSubscribers";
import { formatText } from "@/lib/utils/language";
import { HistoryWindow, ImportWindow } from "./ImportPreviews";
import { FormButtons, FormFields, Panel } from "./parts";
import { QuickRowExamplePreview, QuickRowMenuPreview } from "./QuickRowPreviews";
import { BulkPreview, ExportPreview, SortPreview, ViewPreview } from "./TablePreviews";

const SELECTED = 2;
const EXPORTED = 25;
/** The mailing lists in the Edit window: two grey chips, the names are the user's data. */
const LIST_CHIP_WIDTHS = ["64px", "48px"];

/**
 * The fields of AddSubscriberModal in Manual mode and of EditSubscriberModal
 * (keys of `t.emailSubscribers.form`), in their order. One column there,
 * three here so the pictures stay short. A test compares them.
 */
export const FORM_FIELDS = ["email", "name", "phone", "position", "company", "address"] as const;

/**
 * The add window in its first mode, Manual: the mode switch, the six fields
 * (empty: they have no placeholder) and the mailing list picker. Its buttons
 * are left out, so the picker fits the picture on a low screen.
 */
const AddForm = () => {
  const { form } = useT().t.emailSubscribers;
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
      <FormFields columns={3} fields={FORM_FIELDS.map((id) => ({ label: form[id], empty: true }))} />
      <FormFields columns={1} fields={[{ label: form.lists, value: form.listsPlaceholder, dropdown: true }]} />
    </Panel>
  );
};

const SubscriberImport = () => <ImportWindow module="subscribers" />;
const SubscriberHistory = () => <HistoryWindow view="subscribers" />;

/** The ⋮ beside Add Subscriber, and the one item of its menu. */
const MoreMenu = () => {
  const text = useT().t.emailSubscribers;
  return (
    // On the right, where the page has them. Panel aligns itself to the start, hence the wrapper.
    <div className="flex w-full flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <span className="flex items-center gap-1 rounded bg-[#5479EE] px-2 py-1 text-[10.5px] font-medium text-white">
          <Plus size={11} className="shrink-0" />
          {text.add}
        </span>
        <span className="flex rounded-full bg-gray-200 p-1">
          <MoreVertical size={13} className="text-gray-600" />
        </span>
      </div>
      <div>
        <Panel className="w-[200px]">
          <div className="flex items-center gap-2.5 px-3.5 py-2 text-[12.5px] text-red-600">
            <Trash2 size={14} className="shrink-0" />
            <span className="truncate">{text.deleteAll}</span>
          </div>
        </Panel>
      </div>
    </div>
  );
};

const Sort = () => {
  const { columns } = useT().t.emailSubscribers;
  return <SortPreview columns={EMAIL_SUBSCRIBER_TABLE.sortable.map((id) => columns[id])} />;
};

/**
 * What a click on a row opens: the same fields, every value grey, the email
 * locked; the mailing lists it is in (shown only); then the box that adds a
 * custom field, and the buttons.
 */
const EditForm = () => {
  const { form } = useT().t.emailSubscribers;
  return (
    <Panel className="flex-1 px-3.5 py-3">
      <div className="text-[14px] font-semibold text-[#5479EE]">{form.editTitle}</div>
      <FormFields columns={3} fields={FORM_FIELDS.map((id) => ({ label: form[id], locked: id === "email" }))} />
      <div className="mt-2">
        <div className="truncate text-[10.5px] font-semibold">{form.mailingLists}</div>
        <div className="mt-0.5 flex gap-1">
          {LIST_CHIP_WIDTHS.map((width) => (
            <span key={width} className="flex h-5 items-center rounded-lg border border-gray-300 px-2" style={{ width }}>
              <span className="h-1.5 w-full rounded-full bg-gray-300" />
            </span>
          ))}
        </div>
        <div className="mt-0.5 truncate text-[9.5px] text-gray-500">{form.mailingListsHint}</div>
      </div>
      <div className="mt-2 flex items-end gap-1.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[10.5px] font-semibold">{form.addCustomField}</div>
          <div className="mt-0.5 truncate rounded border border-gray-300 px-2 py-1 text-[10.5px] text-gray-400">
            {form.customFieldNamePlaceholder}
          </div>
        </div>
        <span className="flex shrink-0 items-center gap-0.5 rounded border border-[#5479EE] px-2 py-1 text-[10.5px] font-medium text-[#5479EE]">
          <Plus size={10} className="shrink-0" />
          {form.addField}
        </span>
      </div>
      <FormButtons labels={[form.cancel, form.saveChanges]} className="mt-3" />
    </Panel>
  );
};

/** The bulk bar's buttons in SubscribersTable's order, with the look AppButton gives each. A test compares them. */
export const BULK_BUTTONS = [
  { id: "saveAs", look: "success" },
  { id: "duplicate", look: "outline" },
  { id: "delete", danger: true },
] as const;

const Bulk = () => {
  const { bulk } = useT().t.emailSubscribers;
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

/** The bin icon beside ⋮, and the menu ⋮ opens with the rest. */
const RowMenu = () => {
  const { actions } = useT().t.emailSubscribers;
  return <QuickRowMenuPreview table={EMAIL_SUBSCRIBER_TABLE} labels={actions} />;
};

/** The list once it has subscribers, for who has none yet: the columns, every value grey. */
const Example = () => {
  const { columns } = useT().t.emailSubscribers;
  return <QuickRowExamplePreview table={EMAIL_SUBSCRIBER_TABLE} columns={columns} />;
};

const ExportAndView = () => {
  const { columns } = useT().t.emailSubscribers;
  const names = EMAIL_SUBSCRIBER_TABLE.columns.map((id) => columns[id]);
  return (
    <>
      <ExportPreview columns={names} count={EXPORTED} />
      <ViewPreview columns={names} />
    </>
  );
};

/** What the highlighted buttons of /email-marketing/subscribers open, by step. */
export const EMAIL_SUBSCRIBER_PREVIEWS: Partial<Record<EmailSubscriberTourStepId, React.ComponentType>> = {
  add: AddForm,
  import: SubscriberImport,
  history: SubscriberHistory,
  more: MoreMenu,
  search: Sort,
  row: EditForm,
  select: Bulk,
  actions: RowMenu,
  empty: Example,
  view: ExportAndView,
};
