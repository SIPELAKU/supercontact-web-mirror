"use client";

import { Trash2 } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import type { LeadSource, LeadStatus } from "@/lib/models/types";
import { LEADS_TABLE, type LeadTourStepId } from "@/lib/tours/leads";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { FormButtons, FormPanel, Panel } from "./parts";
import { BulkPreview, ExportPreview, FilterPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const SELECTED = 2;
const EXPORTED = 25;

// Sample people, the same in both languages. One lead is opened in the detail form.
const LEAD = { name: "Andi Pratama", email: "andi@contoh.id", phone: "0812-3456-7890", company: "PT Maju Jaya" };
const ASSIGNEE = "Dimas Saputra";

/** The columns of the Kanban view, with its colours (kanban-view.tsx). */
const BOARD: { status: LeadStatus; color: string; cards: { name: string; source: LeadSource; dragged?: boolean }[] }[] = [
  { status: "New", color: "bg-[#6D788D]/20", cards: [{ name: LEAD.name, source: "WhatsApp" }, { name: "Sari Dewi", source: "Web Form" }] },
  { status: "Contacted", color: "bg-[#26C6F9]/20", cards: [{ name: "Budi Santoso", source: "Manual Entry", dragged: true }] },
  { status: "Qualified", color: "bg-[#666CFF]/20", cards: [{ name: "Maya Putri", source: "Web Form" }] },
  { status: "Unqualified", color: "bg-[#EF4444]/20", cards: [{ name: "Rizky Hidayat", source: "WhatsApp" }] },
];

/** The Kanban view: a column per status, with a card being dragged to another one. */
const Board = () => {
  const { statuses, sources } = useT().t.leads;
  return (
    <div className="grid flex-1 grid-cols-4 gap-1.5 self-start">
      {BOARD.map(({ status, color, cards }) => (
        <div key={status} className={cn("min-w-0 rounded-lg pb-1.5", color)}>
          <div className="px-1.5 pb-1 pt-1.5 text-[10px] font-semibold leading-3 text-gray-700">{statuses[status]}</div>
          {cards.map(({ name, source, dragged }) => (
            <Panel
              key={name}
              className={cn("mx-1 mb-1 px-1.5 py-1.5", dragged && "-rotate-3 ring-2 ring-[#5479EE]")}
            >
              <div className="truncate text-[10px] font-semibold leading-3">{name}</div>
              <div className="truncate text-[9px] leading-3 text-gray-500">{sources[source]}</div>
            </Panel>
          ))}
        </div>
      ))}
    </div>
  );
};

const AddForm = () => {
  const { form, assignee } = useT().t.leads;
  const { fields, placeholders } = form;
  const fromContact = { value: placeholders.selectContactFirst, locked: true };
  return (
    <FormPanel
      title={form.addTitle}
      fields={[
        { label: fields.name, value: placeholders.contact },
        { label: fields.email, ...fromContact },
        { label: fields.phone_number, ...fromContact },
        { label: fields.company, ...fromContact },
        { label: fields.leadStatus, value: placeholders.leadStatus, dropdown: true },
        { label: fields.leadSource, value: placeholders.leadSource, dropdown: true },
        { label: fields.assignedTo, value: assignee.placeholder, dropdown: true },
        { label: fields.tag, value: placeholders.tag, dropdown: true },
      ]}
    >
      <FormButtons labels={[form.cancel, form.save]} className="mt-2.5" />
    </FormPanel>
  );
};

/** What a click on a row opens: the lead, its contact fields locked. */
const DetailForm = () => {
  const { leads } = useT().t;
  const { fields } = leads.form;
  return (
    <FormPanel
      title={leads.form.detailTitle}
      fields={[
        { label: fields.name, value: LEAD.name, filled: true, locked: true },
        { label: fields.email, value: LEAD.email, filled: true, locked: true },
        { label: fields.phone_number, value: LEAD.phone, filled: true, locked: true },
        { label: fields.company, value: LEAD.company, filled: true, locked: true },
        { label: fields.leadStatus, value: leads.statuses.Contacted, filled: true, dropdown: true },
        { label: fields.assignedTo, value: ASSIGNEE, filled: true, dropdown: true },
      ]}
    >
      <div className="mt-2.5 flex items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-[10px] text-gray-500">{leads.form.lockedHelper}</span>
        <FormButtons labels={[leads.form.close, leads.form.update]} />
      </div>
    </FormPanel>
  );
};

const Filters = () => {
  const { t } = useT();
  const { table, statuses, sources } = t.leads;
  const any = (label: string) => formatText(t.table.anyValue, { label: label.toLowerCase() });
  // In the order of LEAD_STATUSES and LEAD_SOURCES (columns.tsx), which a test checks.
  return (
    <FilterPreview
      groups={[
        { label: table.filters.status, mark: "radio", options: [any(table.filters.status), ...Object.values(statuses)], on: true },
        { label: table.filters.source, mark: "radio", options: [any(table.filters.source), ...Object.values(sources)], on: true },
      ]}
    />
  );
};

const Sort = () => {
  const { columns } = useT().t.leads;
  return <SortPreview columns={LEADS_TABLE.sortable.map((id) => columns[id])} />;
};

const Bulk = () => {
  const { table } = useT().t.leads;
  return <BulkPreview count={SELECTED} actions={[{ label: formatText(table.bulkDelete, { count: SELECTED }), danger: true }]} />;
};

const ROW_ACTION_ICONS = { delete: Trash2 };

const RowMenu = () => {
  const { actions } = useT().t.common;
  return (
    <MenuPreview
      items={LEADS_TABLE.rowActions.map((id) => ({ label: actions[id], icon: ROW_ACTION_ICONS[id], danger: id === "delete" }))}
    />
  );
};

const ExportAndView = () => {
  const { columns } = useT().t.leads;
  const names = LEADS_TABLE.columns.map((id) => columns[id]);
  return (
    <>
      <ExportPreview columns={names} count={EXPORTED} />
      <ViewPreview columns={names} />
    </>
  );
};

/** What the highlighted buttons of /lead-management open, by step. */
export const LEAD_PREVIEWS: Partial<Record<LeadTourStepId, React.ComponentType>> = {
  views: Board,
  add: AddForm,
  filters: Filters,
  search: Sort,
  row: DetailForm,
  select: Bulk,
  actions: RowMenu,
  view: ExportAndView,
};
