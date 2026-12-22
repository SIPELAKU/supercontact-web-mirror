"use client";

import { ArrowDown, ArrowRight, Copy, Edit3, MoreVertical, RefreshCw, Send, Trash2 } from "lucide-react";
import { TEMPLATE_STATUS_CLASSES } from "@/components/whatsapp-marketing/templates/TemplateApprovalBadge";
import { useT } from "@/lib/hooks/useT";
import { WA_TEMPLATE_TABLE, type WaTemplateTourStepId } from "@/lib/tours/waTemplates";
import { TEMPLATE_LANGUAGES, type BroadcastTemplateApprovalStatus } from "@/lib/types/whatsapp-marketing";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { FormFields, HiddenValue, Option, Panel } from "./parts";
import { BulkPreview, FilterPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const SELECTED = 2;

/** An approval status as the table's badge draws it, small. WhatsApp's own words: not translated. */
const StatusBadge = ({ status }: { status: BroadcastTemplateApprovalStatus }) => (
  <span
    className={cn(
      "shrink-0 whitespace-nowrap rounded-full px-2 py-[3px] text-[10px] font-medium leading-3",
      TEMPLATE_STATUS_CLASSES[status],
    )}
  >
    {status}
  </span>
);

/** The first content types of ContentTypeSelector, in its order; it has twelve. A test compares them. */
export const CONTENT_TYPES = ["Text", "Media", "List Picker", "Call to Action", "Quick Reply", "Card"] as const;

/** WhatsApp's bubble and date colours, as MessagePreview uses them. */
export const WA_BUBBLE = "#FFFFFF";
export const WA_DATE = "#F0F2F5";

/**
 * The create page, left to right: its form (name, language, the content types,
 * the message with Add Variable) and the phone that previews the message. Its
 * buttons are left out.
 */
const CreatePage = () => {
  const { t } = useT();
  const { page, general, contentType, form, preview } = t.waTemplateForm;
  return (
    <>
      <Panel className="flex-[3] px-3 py-2.5">
        <div className="truncate text-[14px] font-semibold text-[#5479EE]">{page.title}</div>
        <FormFields
          fields={[
            { label: general.name, value: general.namePlaceholder },
            { label: general.language, value: t.waTemplates.languages.en, filled: true, dropdown: true },
          ]}
        />
        <div className="mt-2 truncate text-[10.5px] font-semibold">{contentType.title}</div>
        <div className="mt-0.5 grid grid-cols-2 gap-1 text-[10px]">
          {CONTENT_TYPES.map((label, i) => (
            <div
              key={label}
              className={cn("min-w-0 rounded border", i === 0 ? "border-[#5479EE] font-semibold text-[#5479EE]" : "border-gray-300")}
            >
              <Option mark="radio" label={label} checked={i === 0} />
            </div>
          ))}
        </div>
        <FormFields columns={1} fields={[{ label: form.body, value: form.placeholders.text }]} />
        <div className="mt-1 truncate text-[10px] font-semibold text-[#5479EE]">{form.addVariable}</div>
      </Panel>
      {/* The page's phone keeps WhatsApp's colours in dark mode too. The
          white bubble and the grey date are inline styles: dark mode turns
          the classes bg-white and bg-[#F0F2F5] dark everywhere (globals.css),
          which left dark text on a dark bubble. */}
      <div className="flex min-w-0 flex-[2] flex-col items-center gap-1 self-start">
        <span className="truncate text-[11px] font-bold">{preview.title}</span>
        <div className="w-full overflow-hidden rounded-[14px] border-[5px] border-[#333] bg-[#DCF8C6] text-[#111B21]">
          <div className="truncate bg-[#075E54] px-2 pb-1 pt-2 text-[9px] font-bold text-white">{preview.phone}</div>
          <div className="flex flex-col gap-1.5 px-1.5 pb-6 pt-1.5">
            <span
              className="self-center rounded px-1.5 py-px text-[8px] font-bold text-[#667781]"
              style={{ backgroundColor: WA_DATE }}
            >
              {preview.today}
            </span>
            <div className="rounded-md px-1.5 py-1 text-[10px] leading-[13px]" style={{ backgroundColor: WA_BUBBLE }}>
              {preview.samples.text}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

const Filters = () => {
  const { t } = useT();
  const { filters, languages } = t.waTemplates;
  const any = (label: string) => formatText(t.table.anyValue, { label: label.toLowerCase() });
  return (
    <FilterPreview
      groups={[
        // More than six options: FilterPanel shows a dropdown.
        { label: filters.approvalStatus, mark: "select", value: any(filters.approvalStatus) },
        {
          label: filters.language,
          mark: "radio",
          options: [any(filters.language), ...TEMPLATE_LANGUAGES.map((o) => languages[o.value as "en" | "id"] ?? o.label)],
          on: true,
        },
      ]}
    />
  );
};

const Sort = () => {
  const { columns } = useT().t.waTemplates;
  return <SortPreview columns={WA_TEMPLATE_TABLE.sortable.map((id) => columns[id])} />;
};

/** Not submitted → submitted → Received → Pending → Approved or Rejected; Paused and Disabled come from WhatsApp later. */
const StatusFlow = () => {
  const { detail } = useT().t.waTemplates;
  const arrow = "shrink-0 text-gray-400";
  return (
    <Panel className="flex flex-1 flex-col items-center gap-1 px-3 py-3">
      <StatusBadge status="Not submitted" />
      <div className="flex items-center gap-1 text-[9.5px] font-semibold text-gray-500">
        <ArrowDown size={12} className={arrow} />
        <Send size={10} className="shrink-0" />
        <span className="truncate">{detail.submit}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <StatusBadge status="Received" />
        <ArrowRight size={12} className={arrow} />
        <StatusBadge status="Pending" />
      </div>
      <ArrowDown size={12} className={arrow} />
      <div className="flex items-center gap-1.5">
        <StatusBadge status="Approved" />
        <StatusBadge status="Rejected" />
      </div>
      <div className="my-1 h-px self-stretch bg-gray-200" />
      <div className="flex items-center gap-1.5">
        <StatusBadge status="Paused" />
        <StatusBadge status="Disabled" />
      </div>
    </Panel>
  );
};

/** GeneralInfoDetail's facts, in its order (keys of `t.waTemplates.detail.info`). A test compares them. */
export const INFO_FIELDS = ["name", "sid", "language", "contentType", "updatedAt", "channels"] as const;
/** The buttons under the edit form of TemplateDetailClient, in its order. A test compares them. */
export const EDIT_BUTTONS = ["save", "submit", "cancel"] as const;

const SOFT_BUTTON =
  "flex shrink-0 items-center gap-1 rounded bg-[#DDE4FC] px-1.5 py-0.5 text-[10px] font-semibold text-[#5479EE] dark:bg-[#5479EE]/20";
const EDIT_BUTTON_LOOKS: Record<(typeof EDIT_BUTTONS)[number], string> = {
  save: "rounded bg-[#5479EE] px-1.5 py-0.5 text-[10px] font-semibold text-white",
  submit: SOFT_BUTTON,
  cancel: "rounded border border-[#5479EE] px-1.5 py-px text-[10px] font-semibold text-[#5479EE]",
};

/**
 * What a row opens: the template page's General Information (its values
 * grey), and under it the end of the form that Edit opens: the category and
 * the buttons, Submit for Approval among them.
 */
const Detail = () => {
  const { detail } = useT().t.waTemplates;
  const { info } = detail;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <Panel className="self-stretch px-3 py-2.5">
        <div className="flex items-start gap-1.5">
          <div className="min-w-0 flex-1 truncate text-[12.5px] font-bold">{info.title}</div>
          <span className={SOFT_BUTTON}>
            <RefreshCw size={10} className="shrink-0" />
            {info.refresh}
          </span>
          <span className={SOFT_BUTTON}>
            <Edit3 size={10} className="shrink-0" />
            {info.edit}
          </span>
        </div>
        <div className="mt-1.5 flex">
          <StatusBadge status="Not submitted" />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-x-3 gap-y-1.5">
          {INFO_FIELDS.map((id, i) => (
            <div key={id} className="min-w-0">
              <div className="truncate text-[8.5px] font-medium uppercase tracking-wide text-gray-500">{info[id]}</div>
              <HiddenValue width={["80%", "90%", "55%", "60%", "85%", "70%"][i]} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel className="self-stretch px-3 pb-2.5 pt-1">
        <div className="w-1/2">
          <FormFields columns={1} fields={[{ label: detail.category, value: detail.chooseCategory, dropdown: true }]} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {EDIT_BUTTONS.map((id) => (
            <span key={id} className={EDIT_BUTTON_LOOKS[id]}>
              {id === "submit" && <Send size={10} className="shrink-0" />}
              {detail[id]}
            </span>
          ))}
        </div>
      </Panel>
    </div>
  );
};

/** The bulk bar's buttons in BroadcastTemplatesTable's order, with the look AppButton gives each. A test compares them. */
export const BULK_BUTTONS = [{ id: "duplicate" }, { id: "delete", danger: true }] as const;

const Bulk = () => {
  const { bulk } = useT().t.waTemplates;
  return (
    <BulkPreview
      count={SELECTED}
      actions={BULK_BUTTONS.map((button) => ({ ...button, label: formatText(bulk[button.id], { count: SELECTED }) }))}
    />
  );
};

const ROW_ACTION_ICONS = { duplicate: Copy, delete: Trash2 };

/** The ⋮ menu of a template not yet submitted, beside that of an Approved one, where Delete is off and says why. */
const RowMenus = () => {
  const { actions, approvedDeleteReason } = useT().t.waTemplates;
  return (
    <>
      {(["Not submitted", "Approved"] as const).map((status) => {
        const approved = status === "Approved";
        return (
          <div key={status} className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <StatusBadge status={status} />
            <MenuPreview
              compact
              items={WA_TEMPLATE_TABLE.rowActions.map((id) => {
                const blocked = approved && id === "delete";
                return {
                  label: actions[id],
                  icon: ROW_ACTION_ICONS[id],
                  danger: id === "delete",
                  disabled: blocked,
                  reason: blocked ? approvedDeleteReason : undefined,
                };
              })}
            />
          </div>
        );
      })}
    </>
  );
};

/** The list once it has templates, for who has none yet: every value grey but the status. */
const EXAMPLE_STATUSES: BroadcastTemplateApprovalStatus[] = ["Approved", "Pending", "Not submitted"];
const COLUMN_WIDTHS = "grid-cols-[1.3fr_0.6fr_0.7fr_auto_0.8fr_10px]";

const Example = () => {
  const { columns } = useT().t.waTemplates;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500", COLUMN_WIDTHS)}>
        {WA_TEMPLATE_TABLE.columns.map((id) => (
          <span key={id} className="truncate">
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {EXAMPLE_STATUSES.map((status, row) => (
        <div key={status} className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-1.5", COLUMN_WIDTHS)}>
          {/* The name, and the SID under it. */}
          <span className="flex min-w-0 flex-col">
            <HiddenValue width={["85%", "70%", "78%"][row]} />
            <span className="flex h-2.5 items-center">
              <span className="h-1 w-[60%] rounded-full bg-gray-200" />
            </span>
          </span>
          <HiddenValue width="60%" />
          <HiddenValue width="70%" />
          <span className="flex min-w-0">
            <StatusBadge status={status} />
          </span>
          <HiddenValue width="80%" />
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

const View = () => {
  const { columns } = useT().t.waTemplates;
  return <ViewPreview columns={WA_TEMPLATE_TABLE.columns.map((id) => columns[id])} />;
};

/** What the highlighted parts of /whatsapp-marketing/template-broadcasting open or mean, by step. */
export const WA_TEMPLATE_PREVIEWS: Partial<Record<WaTemplateTourStepId, React.ComponentType>> = {
  create: CreatePage,
  filters: Filters,
  search: Sort,
  status: StatusFlow,
  row: Detail,
  select: Bulk,
  actions: RowMenus,
  empty: Example,
  view: View,
};
