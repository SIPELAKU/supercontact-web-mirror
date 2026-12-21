"use client";

import { Calendar, GripVertical, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { DEFAULT_STAGES, isLockedOutcome, isPinned, stageColor, stageTint } from "@/components/pipeline/stage-editor/stageRules";
import { useT } from "@/lib/hooks/useT";
import type { PipelineTourStepId } from "@/lib/tours/pipeline";
import { cn } from "@/lib/utils";
import { FormButtons, FormPanel, HiddenValue, Panel } from "./parts";
import { DropdownPreview, MenuPreview } from "./TablePreviews";

// Stage names are grey bars too: every company can give them its own.

const Filters = () => {
  const { filters } = useT().t.pipeline;
  return (
    <>
      <DropdownPreview
        options={[filters.all, filters.today, filters.thisWeek, filters.lastWeek, filters.thisMonth, filters.lastMonth]}
      />
      <DropdownPreview options={[filters.all, filters.active, filters.expired]} />
    </>
  );
};

/** The window the gear opens. The first and the last two stages stay where they are, so they have no grip. */
const ManageStages = () => {
  const text = useT().t.stageEditor;
  return (
    <Panel className="flex-1 px-3.5 py-3">
      <div className="text-[14px] font-semibold text-[#5479EE]">{text.manage.title}</div>
      <div className="mt-2 grid gap-1">
        {DEFAULT_STAGES.map(({ name, outcome, color }, i) => (
          <div key={name} className="flex h-[25px] items-center gap-2 rounded-md border border-gray-200 px-2">
            <GripVertical size={11} className={cn("shrink-0 text-gray-400", isPinned({ outcome }) && "invisible")} />
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: stageColor(color) }} />
            <HiddenValue width={["42%", "50%", "58%"][i % 3]} />
            {isLockedOutcome(outcome) && (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-gray-100 px-1.5 text-[9.5px] text-gray-600">
                <Lock size={8} />
                {text.required}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1 text-[10.5px] font-semibold text-[#5479EE]">
          <Plus size={11} className="shrink-0" />
          <span className="truncate">{text.addStage}</span>
        </span>
        <FormButtons labels={[text.manage.cancel, text.manage.save]} />
      </div>
    </Panel>
  );
};

/** The first of the two steps of Add Deal: the client, then the products. */
const AddForm = () => {
  const text = useT().t.dealForm;
  return (
    <FormPanel
      title={text.add.title}
      fields={[
        { label: text.fields.client, value: text.placeholders.client, dropdown: true },
        { label: text.fields.assignTo, value: text.placeholders.clientFirst, locked: true },
      ]}
    >
      <p className="mt-2.5 text-[10px] leading-[14px] text-gray-500">{text.add.sharedNote}</p>
      <FormButtons labels={[text.cancel, text.add.nextStep]} className="mt-2.5" />
    </FormPanel>
  );
};

const ColumnMenu = () => {
  const { menu } = useT().t.stageEditor;
  return (
    <MenuPreview
      items={[
        { label: menu.edit, icon: Pencil },
        { label: menu.delete, icon: Trash2, danger: true },
      ]}
    />
  );
};

/**
 * What a click on a card opens, in short. Without the assignee: only an Admin
 * or Manager can change that.
 */
const UpdateForm = () => {
  const text = useT().t.dealForm;
  const { fields } = text;
  return (
    <FormPanel
      title={text.update.title}
      fields={[
        { label: fields.productName, locked: true },
        { label: fields.client, locked: true },
        { label: fields.dealStage, dropdown: true },
        { label: fields.closeDate },
        { label: fields.quantity },
        { label: fields.probability },
      ]}
    >
      <FormButtons labels={[text.cancel, text.update.submit]} className="mt-2.5" />
    </FormPanel>
  );
};

const BOARD_COLORS = DEFAULT_STAGES.slice(0, 3).map((stage) => stage.color);

/** A column of the board, in its stage's colour. */
const Column = ({ color, isTarget, children }: { color: string; isTarget?: boolean; children?: React.ReactNode }) => (
  <div
    className={cn("min-h-[150px] min-w-0 flex-1 self-stretch rounded-lg px-1.5 pb-2 pt-1.5", isTarget && "ring-2 ring-[#5479EE]")}
    style={{ backgroundColor: stageTint(color, 0.22) }}
  >
    <HiddenValue width="60%" className="mb-1 h-3 px-0.5" />
    <div className="grid gap-1.5">{children}</div>
  </div>
);

/** A deal's card. It says what is where; the values are the user's own. */
const Deal = ({ color, className }: { color: string; className?: string }) => {
  const { fields } = useT().t.dealForm;
  return (
    <Panel className={cn("px-1.5 py-2", className)}>
      <span
        className="inline-block max-w-full truncate rounded px-1 text-[9px] font-semibold leading-[15px] text-gray-800"
        style={{ backgroundColor: stageTint(color, 0.3) }}
      >
        {fields.productName}
      </span>
      <div className="truncate text-[9.5px] leading-[13px] text-gray-500">{fields.client}</div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="h-2 w-1/2 rounded-full bg-gray-400" />
        <span className="h-2.5 w-5 rounded-full bg-green-200" />
      </div>
      <div className="mt-1.5 flex items-center gap-1 text-gray-400">
        <Calendar size={9} className="shrink-0" />
        <span className="h-1.5 w-2/5 rounded-full bg-gray-300" />
      </div>
    </Panel>
  );
};

/** A card on its way to the next column. */
const Move = () => {
  const [from, to, last] = BOARD_COLORS;
  return (
    <>
      <Column color={from}>
        <Deal color={from} className="opacity-35" />
      </Column>
      <Column color={to} isTarget>
        <Deal color={from} className="-ml-4 mr-2 mt-2 rotate-3 ring-2 ring-[#5479EE] dark:ring-[#5479EE]" />
      </Column>
      <Column color={last} />
    </>
  );
};

/** The board once it has deals, for who has none yet. */
const Example = () => {
  const [first, second] = BOARD_COLORS;
  return (
    <>
      <Column color={first}>
        <Deal color={first} />
        <Deal color={first} />
      </Column>
      <Column color={second}>
        <Deal color={second} />
      </Column>
    </>
  );
};

/** What the highlighted parts of /sales/pipeline open or look like, by step. */
export const PIPELINE_PREVIEWS: Partial<Record<PipelineTourStepId, React.ComponentType>> = {
  filters: Filters,
  stages: ManageStages,
  add: AddForm,
  stageMenu: ColumnMenu,
  card: UpdateForm,
  move: Move,
  empty: Example,
};
