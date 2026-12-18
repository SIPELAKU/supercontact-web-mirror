"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, X } from "lucide-react";
import type { AssistantFormField, AssistantFormRecord } from "@/lib/api/assistant";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { isAppLink } from "@/lib/utils/assistantChat";
import {
  boxChange,
  canSend,
  changedKeys,
  currentRecord,
  editFormStatus,
  firstError,
  type EditFormState,
  type EditFormStatus,
} from "@/lib/utils/assistantForm";
import { cn } from "@/lib/utils";
import { ICON_BUTTON, OUTLINE_BUTTON, PRIMARY_BUTTON, TEXT_LINK } from "./buttons";
import { Choice } from "./Choice";
import { canTakeFocus } from "./focus";
import { useExpiryClock } from "./useExpiryClock";

interface EditFormProps {
  state: EditFormState;
  // A message is on its way, and the server closes this form for it.
  chatBusy: boolean;
  // Came in while the chat is open, so it may take the keyboard.
  fresh: boolean;
  onType: (key: string, value: string) => void;
  onPickRecord: (recordId: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onNavigate: () => void;
}

/**
 * Boxes to change a record in, filled with what it has now. Every text and
 * every box comes from the server, so the same form serves contacts today and
 * other kinds of records later. Lanjut sends it; the reply is a card to
 * approve, so nothing is saved here. Afterwards, one line says what was sent.
 */
export const EditForm = (props: EditFormProps) => {
  const status = editFormStatus(props.state, useExpiryClock(props.state.expiresAt));
  return status === "open" ? (
    <OpenForm {...props} />
  ) : (
    <FormSummary state={props.state} status={status} />
  );
};

const OpenForm = ({ state, chatBusy, fresh, onType, onPickRecord, onSubmit, onCancel, onNavigate }: EditFormProps) => {
  const { form, values, errors = {}, busy, notice } = state;
  const record = currentRecord(state);
  const ready = canSend(state) && !busy && !chatBusy;
  // A record the user clicked while something is typed: asked first.
  const [switchTo, setSwitchTo] = useState<string | null>(null);
  const box = useRef<HTMLFormElement>(null);
  const boxes = useRef(new Map<string, HTMLInputElement | HTMLTextAreaElement>());
  const id = useId();

  // A new form takes the keyboard, in its first box; not when the chat opens again.
  const firstKey = form.fields[0]?.key;
  useEffect(() => {
    if (fresh && box.current && canTakeFocus(box.current) && firstKey) {
      boxes.current.get(firstKey)?.focus({ preventScroll: true });
    }
  }, [fresh, firstKey]);

  // Refused: the keyboard goes to the first box with a message under it.
  const errorKey = firstError(state);
  const sending = useRef(false);
  useEffect(() => {
    if (sending.current && !busy && errorKey) boxes.current.get(errorKey)?.focus();
    sending.current = busy === "submit";
  }, [busy, errorKey]);

  const choose = (recordId: string) => {
    if (recordId === state.recordId) return setSwitchTo(null);
    if (changedKeys(state).length > 0) return setSwitchTo(recordId);
    onPickRecord(recordId);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    // The boxes lock while it goes: keep the keyboard on the form.
    box.current?.focus({ preventScroll: true });
    onSubmit();
  };

  // Escape does nothing here: a stray key must not throw away what was typed.
  const handleKey = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    setSwitchTo(null);
  };

  return (
    <form
      ref={box}
      role="group"
      aria-label={form.title}
      tabIndex={-1}
      noValidate
      onSubmit={submit}
      onKeyDown={handleKey}
      className="scroll-my-3 rounded-[14px] border border-[#5479EE]/40 bg-white p-3 text-[13px] text-gray-900 shadow-[0_6px_18px_-12px_rgba(15,23,42,.25)] outline-none"
    >
      <fieldset disabled={!!busy} className="min-w-0">
        <div className="flex items-start gap-1">
          <p className="min-w-0 flex-1 break-words py-1 font-semibold">
            {form.title}
            {form.records.length === 1 && record && (
              <>
                {" · "}
                <RecordName record={record} onNavigate={onNavigate} />
              </>
            )}
          </p>
          <button
            type="button"
            aria-label={text.form.cancel}
            title={text.form.cancel}
            onClick={onCancel}
            className={ICON_BUTTON}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {form.records.length > 1 && (
          <div role="radiogroup" aria-label={text.form.records} className="mt-1 space-y-1">
            {form.records.map((item) => (
              <Choice
                key={item.id}
                role="radio"
                label={item.label}
                description={item.description}
                picked={item.id === state.recordId}
                onPick={() => choose(item.id)}
              />
            ))}
          </div>
        )}
        {switchTo && (
          <div className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-xs text-amber-800">
            <p role="alert">{text.form.switchRecord}</p>
            <div className="mt-1.5 flex justify-end gap-2">
              <button type="button" onClick={() => setSwitchTo(null)} className={OUTLINE_BUTTON}>
                {text.form.switchNo}
              </button>
              <button
                type="button"
                onClick={() => {
                  onPickRecord(switchTo);
                  setSwitchTo(null);
                }}
                className={PRIMARY_BUTTON}
              >
                {text.form.switchYes}
              </button>
            </div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-2">
          {form.fields.map((field) => {
            const boxId = `${id}-${field.key}`;
            const change = boxChange(record?.values[field.key], values[field.key]);
            const error = errors[field.key];
            const note = error ?? (change === "cleared" ? text.form.willClear : null);
            return (
              <div key={field.key} className="contents">
                <label htmlFor={boxId} className="max-w-30 break-words pt-2 text-gray-500">
                  {field.label}
                  {field.required && (
                    <span className="text-red-500" aria-hidden>
                      {" *"}
                    </span>
                  )}
                  {change !== "same" && <span className="sr-only">{`, ${text.form.changed}`}</span>}
                </label>
                <div className="min-w-0">
                  <FieldBox
                    field={field}
                    id={boxId}
                    value={values[field.key] ?? ""}
                    changed={change !== "same"}
                    error={!!error}
                    noteId={note ? `${boxId}-note` : undefined}
                    register={(element) => {
                      if (element) boxes.current.set(field.key, element);
                      else boxes.current.delete(field.key);
                    }}
                    onChange={(value) => onType(field.key, value)}
                  />
                  {note && (
                    <p id={`${boxId}-note`} className={cn("mt-0.5 text-xs", error ? "text-red-600" : "text-gray-500")}>
                      {note}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {notice && (
          <p role="alert" className={cn("mt-3 text-xs", notice === "failed" ? "text-red-600" : "text-amber-700")}>
            {notice === "failed" ? text.decisionFailed : text.form.noChanges}
          </p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={onCancel} className={OUTLINE_BUTTON}>
            {busy === "cancel" && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
            {text.form.cancel}
          </button>
          <button type="submit" disabled={!ready} className={cn(PRIMARY_BUTTON, "ml-auto")}>
            {busy === "submit" && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
            {text.form.next}
          </button>
        </div>
      </fieldset>
    </form>
  );
};

const RecordName = ({ record, onNavigate }: { record: AssistantFormRecord; onNavigate: () => void }) =>
  isAppLink(record.url) ? (
    <Link href={record.url} onClick={onNavigate} className={cn(TEXT_LINK, "font-semibold")}>
      {record.label || text.noName}
    </Link>
  ) : (
    <>{record.label || text.noName}</>
  );

const TEXTAREA_MAX_HEIGHT = 160;

interface FieldBoxProps {
  field: AssistantFormField;
  id: string;
  value: string;
  changed: boolean;
  error: boolean;
  // The message or note under the box.
  noteId?: string;
  register: (element: HTMLInputElement | HTMLTextAreaElement | null) => void;
  onChange: (value: string) => void;
}

/**
 * One box, the kind the field asks for. 16px text, so iOS does not zoom the
 * page in on focus. A changed box gets a blue bar on its left.
 */
const FieldBox = ({ field, id, value, changed, error, noteId, register, onChange }: FieldBoxProps) => {
  const area = useRef<HTMLTextAreaElement | null>(null);

  // A long address: the box grows with it, up to a point.
  useLayoutEffect(() => {
    const element = area.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight + 2, TEXTAREA_MAX_HEIGHT)}px`;
  }, [value]);

  const shared = {
    id,
    value,
    maxLength: field.max_length,
    required: field.required,
    // Someone else's data: the browser must not fill in the user's own.
    autoComplete: "off",
    "aria-invalid": error || undefined,
    "aria-describedby": noteId,
    className: cn(
      "block w-full rounded-[10px] border bg-white px-2.5 py-1.5 text-base leading-snug text-gray-900 outline-none transition",
      "placeholder:text-gray-400 focus:ring-4 disabled:opacity-60",
      error
        ? "border-red-400 focus:border-red-400 focus:ring-red-500/15"
        : "border-gray-200 focus:border-[#5479EE]/50 focus:ring-[#5479EE]/15",
      changed && "border-l-[3px] border-l-[#5479EE] focus:border-l-[#5479EE]",
    ),
  };

  if (field.input === "textarea") {
    return (
      <textarea
        {...shared}
        ref={(element) => {
          area.current = element;
          register(element);
        }}
        rows={2}
        onChange={(event) => onChange(event.target.value)}
        className={cn(shared.className, "resize-none overflow-y-auto")}
      />
    );
  }
  return (
    <input
      {...shared}
      ref={register}
      type={field.input === "email" ? "email" : field.input === "tel" ? "tel" : "text"}
      inputMode={field.input === "tel" ? "tel" : undefined}
      onChange={(event) => onChange(event.target.value)}
    />
  );
};

const SUMMARY_TEXT: Record<Exclude<EditFormStatus, "open" | "pending" | "done">, string> = {
  cancelled: text.form.cancelled,
  replaced: text.form.replaced,
  expired: text.form.expired,
  gone: text.cardStatus.gone,
};

interface FormSummaryProps {
  state: EditFormState;
  status: Exclude<EditFormStatus, "open" | "pending">;
}

/** A form that can no longer be filled in: what was sent, or why not. */
const FormSummary = ({ state, status }: FormSummaryProps) => {
  const record = currentRecord(state);
  const name = [state.form.title, record?.label].filter(Boolean).join(" · ");
  return (
    <section
      aria-label={state.form.title}
      className="rounded-[14px] border border-gray-200 bg-white px-3 py-2.5 text-[13px] text-gray-900 shadow-sm"
    >
      {status === "done" ? (
        <p className="flex items-start gap-1.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-700" role="img" aria-label={text.form.sent} />
          <span className="min-w-0 break-words font-semibold">{state.sentText || name}</span>
        </p>
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-gray-500">
          <p className="min-w-0 break-words font-semibold">{name}</p>
          <p className="text-xs">{SUMMARY_TEXT[status]}</p>
        </div>
      )}
    </section>
  );
};
