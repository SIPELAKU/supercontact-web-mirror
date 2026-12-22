"use client";

import { Copy, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { contactSourceOptions } from "@/lib/constants/contact-source";
import { useT } from "@/lib/hooks/useT";
import { CONTACT_TABLE, type ContactTourStepId } from "@/lib/tours/contacts";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { HistoryWindow, ImportWindow } from "./ImportPreviews";
import { CheckBox, FormFields, FormPanel, HiddenValue, Panel, PanelLabel } from "./parts";
import { BulkPreview, ExportPreview, FilterPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const SELECTED = 2;
const EXPORTED = 25;

/** The fields of AddContactModal in its order (keys of `t.contacts.form`). A test compares them. */
export const ADD_FIELDS = ["name", "email", "company", "phone", "position", "address"] as const;

/**
 * The add window: the six fields, then Data Komersial, as AddContactModal has
 * them. Three columns, so the whole form fits the picture; its buttons are left out.
 */
const AddForm = () => {
  const { form, commercial } = useT().t.contacts;
  return (
    <FormPanel
      title={form.addTitle}
      threeColumns
      fields={ADD_FIELDS.map((id) => ({ label: form[id], value: form[`${id}Placeholder`] }))}
    >
      <div className="mt-2.5 truncate text-[11px] font-semibold text-gray-700">{commercial.title}</div>
      <FormFields
        columns={3}
        fields={[
          { label: commercial.customerType, value: commercial.noCustomerType, dropdown: true },
          { label: commercial.region, value: commercial.noRegion, dropdown: true },
          { label: commercial.crmCompany, value: commercial.searchCompany },
        ]}
      />
    </FormPanel>
  );
};

const ContactImport = () => <ImportWindow module="contacts" />;
const ContactHistory = () => <HistoryWindow view="contacts" />;

/**
 * The filter panel, then the Sumber list it opens. Types, regions and tags
 * are the company's own words, so they are grey; the sources are the app's.
 */
const PICKED_SOURCES = ["whatsapp", "web_widget"];

const Filters = () => {
  const { t } = useT();
  const { filters, sources } = t.contacts;
  const any = (label: string) => formatText(t.table.anyValue, { label: label.toLowerCase() });
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <FilterPreview
        className="flex-none self-stretch columns-2 gap-x-0"
        groups={[
          { label: filters.customerType, mark: "radio", options: [any(filters.customerType)], on: true, hidden: 1 },
          { label: filters.region, mark: "select", value: any(filters.region) },
          { label: filters.tag, mark: "select", value: any(filters.tag) },
        ]}
      />
      <Panel className="self-stretch">
        <PanelLabel>{filters.source}</PanelLabel>
        {/* Down the columns, the longest names in the widest one. */}
        <div className="grid grid-flow-col grid-cols-[0.9fr_1fr_1.15fr] grid-rows-5 text-[10px]">
          {contactSourceOptions(sources).map(({ value, label }) => (
            <div key={value} className="flex min-w-0 items-center gap-1 px-1.5 py-px">
              <CheckBox checked={PICKED_SOURCES.includes(value)} />
              <span className="truncate">{label}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
};

const Sort = () => {
  const { columns } = useT().t.contacts;
  return <SortPreview columns={CONTACT_TABLE.sortable.map((id) => columns[id])} />;
};

/** What a click on a row opens: the contact's page, its first tab, every value grey. */
const Detail = () => {
  const { tabs, header, info, tags } = useT().t.contactDetail;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <Panel className="flex items-center gap-2 px-3 py-2">
        <span className="h-7 w-7 shrink-0 rounded-full bg-[#5479EE]" />
        <div className="min-w-0 flex-1">
          <HiddenValue width="55%" />
          <HiddenValue width="80%" className="h-3" />
        </div>
        <span className="shrink-0 rounded bg-[#5479EE] px-2 py-0.5 text-[10.5px] font-medium text-white">{header.edit}</span>
      </Panel>
      <div className="flex gap-2 border-b border-gray-300 px-1 text-[10px]">
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map((id, i) => (
          <span
            key={id}
            className={cn(
              "whitespace-nowrap pb-1",
              i === 0 ? "border-b-2 border-[#5479EE] font-semibold text-[#5479EE]" : "text-gray-600",
            )}
          >
            {tabs[id]}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Panel className="px-2.5 py-2">
          <div className="truncate text-[11px] font-bold">{info.title}</div>
          {[info.email, info.phone, info.company, info.jobTitle].map((label) => (
            <div key={label} className="mt-1">
              <div className="truncate text-[9px] leading-3 text-gray-500">{label}</div>
              <HiddenValue width="70%" className="h-3" />
            </div>
          ))}
        </Panel>
        <Panel className="px-2.5 py-2">
          <div className="flex items-center gap-1">
            <span className="truncate text-[11px] font-bold">{tags.title}</span>
            <span className="ml-auto flex shrink-0 items-center gap-0.5 rounded border border-[#5479EE] px-1 py-px text-[9.5px] text-[#5479EE]">
              <Plus size={9} className="shrink-0" />
              {tags.add}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {["44%", "56%", "36%"].map((width) => (
              <span key={width} className="h-4 rounded-[8px] bg-gray-200" style={{ width }} />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};

/** The bulk bar's buttons in ContactTable's order, with the look AppButton gives each. A test compares them. */
export const BULK_BUTTONS = [
  { id: "tag", look: "outline" },
  { id: "saveAs", look: "success" },
  { id: "duplicate" },
  { id: "delete", danger: true },
  { id: "deleteAll", danger: true, look: "soft" },
] as const;

const Bulk = () => {
  const { bulk } = useT().t.contacts;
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

const RowMenu = () => {
  const { actions } = useT().t.common;
  return (
    <MenuPreview
      items={CONTACT_TABLE.rowActions.map((id) => ({ label: actions[id], icon: ROW_ACTION_ICONS[id], danger: id === "delete" }))}
    />
  );
};

/** The list once it has contacts, for who has none yet: some columns, each source in its own words, the rest grey. */
const EXAMPLE_COLUMNS = ["name", "email", "phone", "source"] as const;
const EXAMPLE_SOURCES = ["whatsapp", "import", "web_widget"] as const;
const EXAMPLE_WIDTHS = "grid-cols-[1.2fr_1.1fr_0.9fr_0.8fr_10px]";

const Example = () => {
  const { columns, sources } = useT().t.contacts;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500", EXAMPLE_WIDTHS)}>
        {EXAMPLE_COLUMNS.map((id) => (
          <span key={id} className="truncate">
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {EXAMPLE_SOURCES.map((source, i) => (
        <div key={source} className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-2", EXAMPLE_WIDTHS)}>
          <span className="flex min-w-0 items-center gap-1">
            <span className="h-3.5 w-3.5 shrink-0 rounded-full bg-[#5479EE]" />
            <HiddenValue width={["80%", "65%", "72%"][i]} />
          </span>
          <HiddenValue width="75%" />
          <HiddenValue width="65%" />
          <span className="truncate text-[10px]">{sources[source]}</span>
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

const ExportAndView = () => {
  const { columns } = useT().t.contacts;
  const names = CONTACT_TABLE.columns.map((id) => columns[id]);
  return (
    <>
      <ExportPreview columns={names} count={EXPORTED} />
      <ViewPreview columns={names} />
    </>
  );
};

/** What the highlighted buttons of /contact open, by step. */
export const CONTACT_PREVIEWS: Partial<Record<ContactTourStepId, React.ComponentType>> = {
  add: AddForm,
  import: ContactImport,
  history: ContactHistory,
  filters: Filters,
  search: Sort,
  row: Detail,
  select: Bulk,
  actions: RowMenu,
  empty: Example,
  view: ExportAndView,
};
