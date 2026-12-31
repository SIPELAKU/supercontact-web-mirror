"use client";

import { Bell, Trash2 } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import type { NoteTourStepId } from "@/lib/tours/notes";
import { cn } from "@/lib/utils";
import { FormButtons, HiddenValue, Panel } from "./parts";

/**
 * The texts of the Add Note and Edit Note windows that differ (keys of
 * `t.notes.form`). Both have Title, Content and Set Reminder in between, then
 * Cancel. A test compares them with the windows. The picture leaves out the
 * intro line under the title, so the window fits a laptop screen's picture.
 */
export const NOTE_FORMS = {
  add: { title: "addTitle", intro: "addIntro", save: "save" },
  edit: { title: "editTitle", intro: "editIntro", save: "saveChanges" },
} as const;

/** A month's days, as grey dots with one picked: the day numbers would read as a date someone chose. */
const Calendar = () => (
  <div className="grid flex-1 grid-cols-7 gap-[3px] rounded border border-gray-200 bg-[#fafafa] p-1 dark:bg-white/5">
    {Array.from({ length: 28 }, (_, day) => (
      <span key={day} className={cn("mx-auto h-1.5 w-1.5 rounded-full", day === 10 ? "bg-[#2563eb]" : "bg-gray-300")} />
    ))}
  </div>
);

/** The 24-hour clock, its hand on no hour in particular. */
const Clock = () => (
  <div className="flex w-[52px] shrink-0 items-center justify-center rounded border border-gray-200 bg-[#fafafa] p-1 dark:bg-white/5">
    <span className="relative h-8 w-8 rounded-full bg-gray-200 dark:bg-white/10">
      <span className="absolute left-1/2 top-1/2 h-0.5 w-3 origin-left -rotate-45 rounded bg-[#5479EE]" />
      <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#5479EE]" />
    </span>
  </div>
);

/**
 * The Add Note window, or what a click on a note opens: Edit Note with the
 * note's title and content as grey bars. The reminder is a calendar and a clock.
 */
const NoteForm = ({ mode }: { mode: keyof typeof NOTE_FORMS }) => {
  const text = useT().t.notes.form;
  const form = NOTE_FORMS[mode];
  const editing = mode === "edit";
  return (
    <Panel className="flex-1 px-3.5 py-2">
      <div className="text-[14px] font-semibold text-[#5479EE]">{text[form.title]}</div>
      <div className="mt-1 text-[10.5px] font-semibold">{text.title}</div>
      <div className="mt-0.5 flex items-center rounded border border-gray-300 px-2 py-0.5 text-[10.5px]">
        {editing ? <HiddenValue width="55%" /> : <span className="truncate text-gray-400">{text.titlePlaceholder}</span>}
      </div>
      <div className="mt-1 text-[10.5px] font-semibold">{text.content}</div>
      <div className="mt-0.5 flex h-7 items-start rounded border border-gray-300 px-2 py-0.5 text-[10.5px]">
        {editing ? <HiddenValue width="80%" /> : <span className="truncate text-gray-400">{text.contentPlaceholder}</span>}
      </div>
      <div className="mt-1 text-[10.5px] font-semibold">{text.reminder}</div>
      <div className="mt-0.5 flex gap-1.5">
        <Calendar />
        <Clock />
      </div>
      <FormButtons labels={[text.cancel, text[form.save]]} className="mt-1.5" />
    </Panel>
  );
};

const AddForm = () => <NoteForm mode="add" />;
const EditForm = () => <NoteForm mode="edit" />;

/** The note cards the page draws (purple edge, yellow reminder label, bin), every value grey. */
const Example = () => (
  <div className="flex min-w-0 flex-1 flex-col gap-2">
    {[0, 1].map((note) => (
      <Panel key={note} className="flex items-center gap-2 border-l-4 border-[#6739EC] px-2.5 py-2">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className="flex w-[45%] items-center gap-1 rounded-full bg-amber-200 px-2 py-0.5 text-amber-500">
            <Bell size={10} className="shrink-0" />
            <span className="h-1.5 flex-1 rounded-full bg-amber-400/60" />
          </span>
          <HiddenValue width={["60%", "45%"][note]} />
          <HiddenValue width={["85%", "70%"][note]} className="h-3" />
        </div>
        <span className="h-1.5 w-10 shrink-0 rounded-full bg-gray-300" />
        <Trash2 size={12} className="shrink-0 text-[#d32f2f]" />
      </Panel>
    ))}
  </div>
);

/** What the highlighted parts of /notes open or mean, by step. */
export const NOTE_PREVIEWS: Partial<Record<NoteTourStepId, React.ComponentType>> = {
  add: AddForm,
  row: EditForm,
  empty: Example,
};
