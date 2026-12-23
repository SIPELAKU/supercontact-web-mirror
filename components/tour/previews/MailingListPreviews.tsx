"use client";

import { History, MoreVertical, Pencil, Trash2, Upload, UserPlus } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { EMAIL_MAILING_LIST_TABLE, type EmailMailingListTourStepId } from "@/lib/tours/emailMailingLists";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { CheckBox, FormButtons, FormPanel, HiddenValue, Panel } from "./parts";
import { bulkButtonClass, ExportPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const EXPORTED = 25;
/** How many people the list page picture has ticked. */
export const TICKED = 1;

/** The Add Mailing List window: its one field, then Cancel and Create List. */
const AddList = () => {
  const { addForm, formCancel } = useT().t.emailLists;
  return (
    <FormPanel title={addForm.title} oneColumn fields={[{ label: addForm.name, value: addForm.placeholder }]}>
      <FormButtons labels={[formCancel, addForm.create]} className="mt-3" />
    </FormPanel>
  );
};

const Sort = () => {
  const { columns } = useT().t.emailLists;
  return <SortPreview columns={EMAIL_MAILING_LIST_TABLE.columns.map((id) => columns[id])} />;
};

/**
 * The list page's tabs, the buttons above its subscriber list (keys of
 * `t.emailLists.detail`, with the look AppButton gives each), that list's
 * columns, and its bulk buttons, in the page's order. A test compares them.
 */
export const DETAIL_TABS = ["subscribers", "campaigns"] as const;
export const DETAIL_BUTTONS = [
  { id: "history", look: "gray" },
  { id: "import", look: "outline" },
  { id: "addSubscriber", look: "primary" },
] as const;
export const SUBSCRIBER_COLUMNS = ["email", "name", "company"] as const;
export const DETAIL_BULK = [{ id: "remove", danger: true }, { id: "removeAll", danger: true, look: "soft" }] as const;

const DETAIL_BUTTON_ICONS = { history: History, import: Upload, addSubscriber: UserPlus };
const DETAIL_BUTTON_CLASSES = {
  gray: "border border-gray-300 text-gray-600",
  outline: "border border-[#5479EE] text-[#5479EE]",
  primary: "bg-[#5479EE] text-white",
};
const MEMBER_WIDTHS = "grid-cols-[12px_1.2fr_1fr_1fr]";

/**
 * What a row opens: the list's page. Its name and number grey, the buttons
 * that add subscribers, the two tabs with Subscribers open, and the subscriber
 * list with one person ticked, so the buttons that take people out of the list
 * show above it.
 */
const ListPage = () => {
  const { t } = useT();
  const text = t.emailLists.detail;
  // "{count} subscriber di list ini.": the number is the list's own, so it is a grey bar.
  const [before, after] = text.subscriberCount.other.split("{count}");
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <HiddenValue width="55%" />
      <div className="flex items-center gap-1 text-[9.5px] leading-3 text-gray-500">
        {before.trim() && <span className="shrink-0">{before.trim()}</span>}
        <span className="h-1.5 w-4 shrink-0 rounded-full bg-gray-300" />
        {after.trim() && <span className="truncate">{after.trim()}</span>}
      </div>
      {/* One line, as on the page. */}
      <div className="mt-1.5 flex gap-1">
        {DETAIL_BUTTONS.map(({ id, look }) => {
          const Icon = DETAIL_BUTTON_ICONS[id];
          return (
            <span
              key={id}
              className={cn(
                "flex min-w-0 items-center gap-1 whitespace-nowrap rounded px-1 py-0.5 text-[9.5px] font-semibold",
                DETAIL_BUTTON_CLASSES[look],
              )}
            >
              <Icon size={10} className="shrink-0" />
              {text[id]}
            </span>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3 border-b border-gray-200 text-[10.5px] font-semibold">
        {DETAIL_TABS.map((id, i) => (
          <span
            key={id}
            className={cn("truncate pb-1", i === 0 ? "border-b-2 border-[#5479EE] text-[#5479EE]" : "text-gray-500")}
          >
            {text.tabs[id]}
          </span>
        ))}
      </div>
      <div className="mt-2 overflow-hidden rounded border border-gray-200">
        <div className="flex flex-wrap items-center gap-1 bg-[#E0E7FD] px-2 py-1 dark:bg-[#1A2340]">
          <span className="whitespace-nowrap text-[9.5px] font-semibold">{formatText(t.table.selected, { count: TICKED })}</span>
          {DETAIL_BULK.map((button) => (
            <span
              key={button.id}
              className={cn("whitespace-nowrap rounded px-1.5 py-0.5 text-[9px] font-semibold", bulkButtonClass(button))}
            >
              {formatText(text.bulk[button.id], { count: TICKED })}
            </span>
          ))}
        </div>
        <div className={cn("grid items-center gap-x-2 px-2 py-1 text-[9px] font-semibold text-gray-500", MEMBER_WIDTHS)}>
          <CheckBox />
          {SUBSCRIBER_COLUMNS.map((id) => (
            <span key={id} className="truncate">
              {text.subscriberColumns[id]}
            </span>
          ))}
        </div>
        {[0, 1].map((row) => (
          <div
            key={row}
            className={cn(
              "grid items-center gap-x-2 border-t border-gray-200 px-2 py-1",
              MEMBER_WIDTHS,
              row < TICKED && "bg-[#F1F4FE] dark:bg-[#151d36]",
            )}
          >
            <CheckBox checked={row < TICKED} />
            {SUBSCRIBER_COLUMNS.map((id, i) => (
              <HiddenValue key={id} width={["85%", "70%", "60%"][(i + row) % 3]} />
            ))}
          </div>
        ))}
      </div>
    </Panel>
  );
};

const ROW_ACTION_ICONS = { edit: Pencil, delete: Trash2 };

const RowMenu = () => {
  const { actions } = useT().t.emailLists;
  return (
    <div className="flex flex-1 justify-end">
      <MenuPreview
        items={EMAIL_MAILING_LIST_TABLE.rowActions.map((id) => ({
          label: actions[id],
          icon: ROW_ACTION_ICONS[id],
          danger: id === "delete",
        }))}
      />
    </div>
  );
};

/** The list once it has mailing lists, for who has none yet: every value grey. */
const EXAMPLE_WIDTHS = "grid-cols-[1.4fr_0.7fr_1fr_10px]";

const Example = () => {
  const { columns } = useT().t.emailLists;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-2 px-2.5 py-1.5 text-[9.5px] font-semibold text-gray-500", EXAMPLE_WIDTHS)}>
        {EMAIL_MAILING_LIST_TABLE.columns.map((id) => (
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

/** MailingListsTable turns on density and full screen. A test compares them. */
export const VIEW_OPTIONS = { density: true, fullScreen: true } as const;

const ExportAndView = () => {
  const { columns } = useT().t.emailLists;
  const names = EMAIL_MAILING_LIST_TABLE.columns.map((id) => columns[id]);
  return (
    <>
      <ExportPreview columns={names} count={EXPORTED} />
      <ViewPreview columns={names} {...VIEW_OPTIONS} />
    </>
  );
};

/** What the highlighted parts of /email-marketing/mailing-lists open or mean, by step. */
export const EMAIL_MAILING_LIST_PREVIEWS: Partial<Record<EmailMailingListTourStepId, React.ComponentType>> = {
  add: AddList,
  search: Sort,
  row: ListPage,
  actions: RowMenu,
  empty: Example,
  view: ExportAndView,
};
