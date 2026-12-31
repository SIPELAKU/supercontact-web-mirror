"use client";

import { Download, ListChecks, MoreVertical, Plus, Printer, Radar, Save, Upload } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { COMPANY_TABLE, type CompanyTourStepId } from "@/lib/tours/companies";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { CheckBox, ChipPreview, FormButtons, FormPanel, HiddenValue, Panel } from "./parts";
import { BulkPreview, bulkButtonClass, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

/** How many companies the pictures with a bulk bar have ticked. */
export const TICKED = 1;

/** The steps of ImportCompaniesModal, as `t.importWizard.steps` names them; its last one is its own (`results`). */
export const IMPORT_STEPS = ["upload", "mapping", "preview"] as const;

/** The import window at its first step, as ImportCompaniesModal draws it, without its subtitle, Cancel and Next. */
const ImportWindow = () => {
  const { t } = useT();
  const text = t.companies.import;
  const wizard = t.importWizard;
  const steps = [...IMPORT_STEPS.map((id) => wizard.steps[id]), text.results];
  return (
    <Panel className="flex-1 px-3.5 py-3">
      <div className="text-[14px] font-semibold text-[#5479EE]">{text.title}</div>
      <div className="mt-2 flex items-center gap-x-2 overflow-hidden whitespace-nowrap">
        {steps.map((label, i) => (
          <span
            key={label}
            className={cn("flex shrink-0 items-center gap-0.5 text-[9px]", i === 0 ? "font-medium text-[#5479EE]" : "text-gray-400")}
          >
            <span
              className={cn(
                "flex h-3 w-3 items-center justify-center rounded-full text-[7.5px]",
                i === 0 ? "bg-[#5479EE] text-white" : "bg-gray-200",
              )}
            >
              {i + 1}
            </span>
            {label}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-col items-center rounded-lg border-2 border-dashed border-gray-300 px-3 py-2 text-center">
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-gray-200">
          <Upload size={14} className="text-gray-600" />
        </span>
        <div className="mt-1.5 text-[11px] font-medium leading-3.5">{wizard.upload.choose}</div>
        <div className="text-[9.5px] text-gray-500">{text.formats}</div>
        <span className="mt-1.5 rounded-md border border-[#5479EE] px-2.5 py-0.5 text-[10.5px] font-medium text-[#5479EE]">
          {wizard.upload.browse}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
        <span className="flex items-center gap-1 text-[10.5px] text-[#5479EE]">
          <Download size={11} className="shrink-0" />
          {text.template}
        </span>
        <span className="text-[9.5px] text-gray-500">{text.requiredNote}</span>
      </div>
    </Panel>
  );
};

/** The two list types of CreateListModal, in its order. */
export const LIST_TYPES = ["static", "dynamic"] as const;

/** What Save as List opens: the Create List window, with Dynamic already chosen; its optional Description is left out. */
const CreateListWindow = () => {
  const { t } = useT();
  const { listForm: text, lists, cancel } = t.companies;
  const hints = { static: text.staticHint, dynamic: text.dynamicHint };
  return (
    <FormPanel
      title={lists.create}
      oneColumn
      fields={[{ label: text.name, value: text.namePlaceholder }]}
    >
      <div className="mt-2 truncate text-[10.5px] font-semibold">{text.type}</div>
      <div className="mt-0.5 flex gap-1.5">
        {LIST_TYPES.map((type) => (
          <span
            key={type}
            className={cn(
              "min-w-0 flex-1 rounded border px-2 py-1",
              type === "dynamic" ? "border-[#5479EE] bg-[#5479EE10] text-[#5479EE]" : "border-gray-200 text-gray-600",
            )}
          >
            <span className="block truncate text-[10.5px] font-semibold">{text[type]}</span>
            <span className="block truncate text-[9px] text-gray-500">{hints[type]}</span>
          </span>
        ))}
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <span className="min-w-0 flex-1 text-[9.5px] leading-3 text-gray-500">{text.usesFilters}</span>
        <FormButtons labels={[cancel, text.submit]} />
      </div>
    </FormPanel>
  );
};

/** The figures and tabs of the company profile (`t.companyDetail.stats`, `t.companyDetail.tabs`), in its order. */
export const PROFILE_STATS = ["industry", "employees", "revenue", "financialStatus"] as const;
export const PROFILE_TABS = ["overview", "people-org", "signals", "sources"] as const;

/**
 * What a row opens: the company's profile. Its name and figures grey, the
 * buttons beside its confidence, and the tabs with Overview open.
 */
const ProfilePage = () => {
  const { t } = useT();
  const text = t.companyDetail;
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <HiddenValue width="50%" />
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <ChipPreview label={t.dataIntelligence.confidence.high} color="success" outlined />
        <span className="ml-auto whitespace-nowrap rounded border border-gray-300 px-1.5 py-0.5 text-[9.5px] font-semibold text-gray-600">
          {text.lookup.button}
        </span>
        <span className="whitespace-nowrap rounded bg-[#5479EE] px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
          {t.companies.discover.save}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1">
        {PROFILE_STATS.map((id) => (
          <div key={id} className="min-w-0 rounded border border-gray-200 px-1.5 py-1">
            <div className="truncate text-[8.5px] text-gray-500">{text.stats[id]}</div>
            <HiddenValue width="70%" />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2.5 border-b border-gray-200 text-[10px] font-semibold">
        {PROFILE_TABS.map((id, i) => (
          <span
            key={id}
            className={cn("truncate pb-1", i === 0 ? "border-b-2 border-[#5479EE] text-[#5479EE]" : "text-gray-500")}
          >
            {text.tabs[id]}
          </span>
        ))}
      </div>
      <div className="mt-1.5">
        <HiddenValue width="90%" />
        <HiddenValue width="75%" />
      </div>
    </Panel>
  );
};

/** Discover's Sort menu: seven columns, so two a line, as the Campaigns guide draws its eight. */
const Sort = () => {
  const { table } = useT().t.companies;
  return <SortPreview columns={COMPANY_TABLE.sortable.map((id) => table[id])} twoColumns />;
};

const Bulk = () => {
  const { discover } = useT().t.companies;
  return <BulkPreview count={TICKED} actions={[{ label: formatText(discover.saveSelected, { count: TICKED }) }]} />;
};

const RowMenu = () => {
  const { discover } = useT().t.companies;
  return (
    <div className="flex flex-1 justify-end">
      <MenuPreview items={[{ label: discover.save, icon: Save }]} />
    </div>
  );
};

/** The columns the example rows have: the first of the table, and Confidence, which the guide explains. */
export const EXAMPLE_COLUMNS = ["name", "industry", "location", "confidence"] as const;
const EXAMPLE_TIERS = ["verified", "high", "medium"] as const;
// The chips keep their width; the grey values share the rest.
const EXAMPLE_WIDTHS = "grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto_10px]";

/** Discover once it has companies, for who has none yet: values grey, the confidence as the table shows it. */
const Example = () => {
  const { t } = useT();
  const { table } = t.companies;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-2 px-2.5 py-1.5 text-[9.5px] font-semibold text-gray-500", EXAMPLE_WIDTHS)}>
        {EXAMPLE_COLUMNS.map((id) => (
          <span key={id} className="truncate">
            {table[id]}
          </span>
        ))}
        <span />
      </div>
      {EXAMPLE_TIERS.map((tier, row) => (
        <div key={tier} className={cn("grid items-center gap-x-2 border-t border-gray-200 px-2.5 py-1.5", EXAMPLE_WIDTHS)}>
          <HiddenValue width={["80%", "65%", "72%"][row]} />
          <HiddenValue width="70%" />
          <HiddenValue width="60%" />
          <span className="min-w-0">
            <ChipPreview label={t.dataIntelligence.confidence[tier]} color="default" />
          </span>
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

/** CompanyTable turns on density and full screen. A test compares them. */
export const VIEW_OPTIONS = { density: true, fullScreen: true } as const;

const View = () => {
  const { table } = useT().t.companies;
  return <ViewPreview columns={COMPANY_TABLE.columns.map((id) => table[id])} twoColumns {...VIEW_OPTIONS} />;
};

/** The workspace's tabs, in the page's order. */
export const WORKSPACE_TABS = ["discover", "saved", "lists"] as const;

const TabsRow = ({ open }: { open: (typeof WORKSPACE_TABS)[number] }) => {
  const { tabs } = useT().t.companies;
  return (
    <div className="inline-flex min-w-0 gap-0.5 rounded-md bg-gray-100 p-0.5 dark:bg-white/10">
      {WORKSPACE_TABS.map((id) => (
        <span
          key={id}
          className={cn(
            "truncate rounded px-2 py-0.5 text-[10px] font-medium",
            id === open ? "bg-white text-gray-900 shadow-sm dark:bg-[#1f2937] dark:text-white" : "text-gray-500",
          )}
        >
          {tabs[id]}
        </span>
      ))}
    </div>
  );
};

/** The summary above the saved companies (`t.companies.stats`), in its order. */
export const SAVED_STATS = ["total", "newThisWeek", "active", "connections"] as const;
/** The bulk buttons of the Saved tab (keys of `t.companies.saved`), with the look AppButton gives each. */
export const SAVED_BULK = [
  { id: "addToList", look: "outline" },
  { id: "deleteSelected", danger: true },
] as const;
const SAVED_COLUMNS = ["name", "industry", "location"] as const;
const SAVED_WIDTHS = "grid-cols-[12px_1.3fr_1fr_1fr]";

/** The Saved tab: its summary, Print PDF, and the list with one company ticked, so its bulk buttons show. */
const SavedTab = () => {
  const { t } = useT();
  const text = t.companies;
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <div className="grid grid-cols-4 gap-1">
        {SAVED_STATS.map((id) => (
          <div key={id} className="min-w-0 rounded border border-gray-200 px-1.5 py-1">
            <div className="truncate text-[8.5px] text-gray-500">{text.stats[id]}</div>
            <HiddenValue width="35%" />
          </div>
        ))}
      </div>
      <div className="mt-2 overflow-hidden rounded border border-gray-200">
        <div className="flex px-2 py-1">
          <span className="flex items-center gap-1 whitespace-nowrap rounded border border-gray-300 px-1.5 py-0.5 text-[9.5px] font-semibold text-gray-600">
            <Printer size={10} className="shrink-0" />
            {text.saved.print}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1 bg-[#E0E7FD] px-2 py-1 dark:bg-[#1A2340]">
          <span className="whitespace-nowrap text-[9.5px] font-semibold">{formatText(t.table.selected, { count: TICKED })}</span>
          {SAVED_BULK.map((button) => (
            <span
              key={button.id}
              className={cn("whitespace-nowrap rounded px-1.5 py-0.5 text-[9px] font-semibold", bulkButtonClass(button))}
            >
              {formatText(text.saved[button.id], { count: TICKED })}
            </span>
          ))}
        </div>
        <div className={cn("grid items-center gap-x-2 px-2 py-1 text-[9px] font-semibold text-gray-500", SAVED_WIDTHS)}>
          <CheckBox />
          {SAVED_COLUMNS.map((id) => (
            <span key={id} className="truncate">
              {text.table[id]}
            </span>
          ))}
        </div>
        {[0, 1].map((row) => (
          <div
            key={row}
            className={cn(
              "grid items-center gap-x-2 border-t border-gray-200 px-2 py-1",
              SAVED_WIDTHS,
              row < TICKED && "bg-[#F1F4FE] dark:bg-[#151d36]",
            )}
          >
            <CheckBox checked={row < TICKED} />
            {SAVED_COLUMNS.map((id, i) => (
              <HiddenValue key={id} width={["85%", "70%", "60%"][(i + row) % 3]} />
            ))}
          </div>
        ))}
      </div>
    </Panel>
  );
};

/**
 * The Lists tab: Create List, My Lists on the left (a static and a dynamic
 * one, the first open), and the open list's companies with Add Companies.
 */
const ListsTab = () => {
  const { t } = useT();
  const text = t.companies;
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <TabsRow open="lists" />
        <span className="ml-auto flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-[#5479EE] px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
          <Plus size={10} className="shrink-0" />
          {text.lists.create}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-[0.9fr_1.6fr] gap-2">
        <div className="min-w-0 rounded border border-gray-200 p-1.5">
          <div className="truncate text-[8.5px] font-bold uppercase tracking-wide text-gray-400">{text.lists.mine}</div>
          {[ListChecks, Radar].map((Icon, i) => (
            <div
              key={i}
              className={cn(
                "mt-1 flex items-center gap-1 rounded px-1 py-0.5",
                i === 0 ? "bg-[#EEF2FD] text-[#5479EE] dark:bg-[#1A2340]" : "text-gray-600",
              )}
            >
              <Icon size={10} className="shrink-0" />
              <HiddenValue width={i === 0 ? "75%" : "60%"} />
              <span className="h-1.5 w-2.5 shrink-0 rounded-full bg-gray-300" />
            </div>
          ))}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <HiddenValue width="60%" />
            <span className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[#5479EE] px-1.5 py-0.5 text-[9px] font-semibold text-[#5479EE]">
              <Plus size={9} className="shrink-0" />
              {text.lists.addCompanies}
            </span>
          </div>
          <div className="mt-1 overflow-hidden rounded border border-gray-200">
            <div className="grid grid-cols-[1.3fr_1fr_10px] items-center gap-x-2 px-2 py-1 text-[9px] font-semibold text-gray-500">
              <span className="truncate">{text.table.name}</span>
              <span className="truncate">{text.table.industry}</span>
              <span />
            </div>
            {[0, 1].map((row) => (
              <div key={row} className="grid grid-cols-[1.3fr_1fr_10px] items-center gap-x-2 border-t border-gray-200 px-2 py-1">
                <HiddenValue width={["80%", "65%"][row]} />
                <HiddenValue width="60%" />
                <MoreVertical size={10} className="text-gray-500" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
};

/** What the highlighted parts of /data-intelligence/companies open or mean, by step. */
export const COMPANY_PREVIEWS: Partial<Record<CompanyTourStepId, React.ComponentType>> = {
  import: ImportWindow,
  saveList: CreateListWindow,
  search: Sort,
  row: ProfilePage,
  select: Bulk,
  actions: RowMenu,
  empty: Example,
  view: View,
  saved: SavedTab,
  lists: ListsTab,
};
