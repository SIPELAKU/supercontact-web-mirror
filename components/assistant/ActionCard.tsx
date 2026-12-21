"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import type { AssistantAction, AssistantActionOption } from "@/lib/api/assistant";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { cardStatus, isAppLink, MAX_MESSAGE_LENGTH, type ActionCardState } from "@/lib/utils/assistantChat";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { PRIMARY_BUTTON, TEXT_LINK } from "./buttons";
import { Choice, FoldButton, OtherInput, PickedChoices, ShowAllButton } from "./Choice";
import { canTakeFocus } from "./focus";
import { useUnsent } from "./unsent";
import { useExpiryClock } from "./useExpiryClock";

interface ActionCardProps {
  card: ActionCardState;
  // A reply is on its way, so no message can go out now.
  chatBusy: boolean;
  onDecide: (option: AssistantActionOption) => void;
  // "Lainnya": the user types what should be different.
  onType: (option: AssistantActionOption, message: string) => void;
  onNavigate: () => void;
}

/**
 * A record the assistant wants to create or change (a contact, for now).
 * Nothing is saved until the user picks an option here: a click, or its number
 * on the keyboard, sends it at once; only "Lainnya" opens a text box first.
 * The server sends the options, labels included. Afterwards the card shows
 * what was picked.
 */
export const ActionCard = ({ card, chatBusy, onDecide, onType, onNavigate }: ActionCardProps) => {
  const { action, decided } = card;
  const status = cardStatus(card, useExpiryClock(card.expiresAt));
  const waiting = status === "pending" || status === "duplicate";
  const dimmed = !waiting && status !== "done" && status !== "failed";
  const { target, duplicate } = action;
  const saved = action.result?.record;

  const options = waiting ? action.options : [];
  const primary = options.find((option) => option.kind === "confirm");
  const other = options.find((option) => option.kind === "other");

  const [typing, setTyping] = useUnsent(`correcting:${action.id}`, () => false);
  const [folded, setFolded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    if (waiting && box.current && canTakeFocus(box.current)) box.current.focus({ preventScroll: true });
  }, [waiting]);

  const pick = (option: AssistantActionOption) => {
    if (card.busy) return;
    if (option === other) return setTyping(true);
    setTyping(false);
    // The clicked row goes away: leave the keyboard on the card.
    box.current?.focus({ preventScroll: true });
    onDecide(option);
  };

  const sendTyped = (message: string) => {
    if (!other) return;
    setTyping(false);
    box.current?.focus({ preventScroll: true });
    onType(other, message);
  };

  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target instanceof HTMLInputElement) return;
    const option = options[Number(event.key) - 1];
    if (!option || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    // A key held down answers once.
    if (!event.repeat) pick(option);
  };

  return (
    <section
      ref={box}
      aria-label={action.title}
      tabIndex={-1}
      onKeyDown={handleKey}
      className={cn(
        "scroll-my-3 rounded-[14px] border bg-white p-3 text-[13px] text-gray-900 shadow-[0_6px_18px_-12px_rgba(15,23,42,.25)] outline-none",
        waiting ? "border-[#5479EE]/40" : "border-gray-200",
      )}
    >
      <div className="flex items-start gap-1">
        <p className={cn("min-w-0 flex-1 break-words font-semibold", !waiting && "py-1")}>
          {action.title}
          {target && (
            <>
              {" · "}
              {isAppLink(target.url) ? (
                <Link href={target.url} onClick={onNavigate} className={cn(TEXT_LINK, "font-semibold")}>
                  {target.name || text.noName}
                </Link>
              ) : (
                target.name || text.noName
              )}
            </>
          )}
        </p>
        {!waiting && (
          <>
            <span
              className={cn(
                "flex h-7 shrink-0 items-center gap-1 text-xs font-medium",
                status === "done" ? "text-green-700" : status === "failed" ? "text-red-600" : "text-gray-500",
              )}
            >
              {status === "done" && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}
              {status === "failed" && <XCircle className="h-3.5 w-3.5" aria-hidden />}
              {text.cardStatus[status]}
            </span>
            <FoldButton folded={folded} onToggle={() => setFolded(!folded)} />
          </>
        )}
      </div>

      {/* Only a finished card folds. */}
      {(waiting || !folded) && (
        <>
          <dl className={cn("mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1", dimmed && "opacity-50")}>
            {action.fields.map((field) => (
              <div key={field.key} className="contents">
                <dt className="text-gray-500">{field.label}</dt>
                <dd className="break-words">
                  {/* A card with a target changes it: show old → new. */}
                  {target ? (
                    <Change from={field.before} to={field.value} />
                  ) : (
                    <span className="font-medium">{field.value || text.empty}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>

          {status === "duplicate" && duplicate && <DuplicateNotice duplicate={duplicate} onNavigate={onNavigate} />}
          {waiting && card.requestFailed && (
            <p role="alert" className="mt-2 text-xs text-red-600">
              {text.decisionFailed}
            </p>
          )}

          {options.length > 0 && (
            <div className="mt-3 space-y-1">
              {options.map((option, i) => (
                <Choice
                  key={option.id}
                  number={i + 1}
                  label={option.label}
                  description={option.description}
                  picked={typing && option === other}
                  primary={!typing && option === primary}
                  busy={card.busy === option.id}
                  disabled={!!card.busy}
                  onPick={() => pick(option)}
                />
              ))}
              {typing && other && <OtherForm id={action.id} label={other.label} disabled={chatBusy} onSend={sendTyped} />}
            </div>
          )}

          {!waiting && (decided || saved) && (
            <div className="mt-2.5 space-y-2">
              {decided && (
                <PickedChoices
                  choices={decided.options.map((option) => ({ ...option, picked: option.id === decided.picked }))}
                  showAll={showAll}
                />
              )}
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                {decided && <ShowAllButton showAll={showAll} onToggle={() => setShowAll(!showAll)} />}
                {status === "done" && saved && isAppLink(saved.url) && (
                  <Link href={saved.url} onClick={onNavigate} className={cn(TEXT_LINK, "ml-auto text-xs font-semibold")}>
                    {text.buttons.viewRecord}
                    <ArrowRight className="ml-1 inline h-3 w-3" aria-hidden />
                  </Link>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};

interface OtherFormProps {
  id: string;
  label: string;
  disabled: boolean;
  onSend: (message: string) => void;
}

const OtherForm = ({ id, label, disabled, onSend }: OtherFormProps) => {
  const [draft, setDraft] = useUnsent(`correction:${id}`, () => "");
  const input = useRef<HTMLInputElement>(null);
  const ready = !disabled && draft.trim() !== "";

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
    input.current?.closest("section")?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onSend(draft);
      }}
      className="flex flex-col items-end gap-2"
    >
      <OtherInput ref={input} value={draft} maxLength={MAX_MESSAGE_LENGTH} label={label} onChange={setDraft} />
      <button type="submit" disabled={!ready} className={PRIMARY_BUTTON}>
        {text.questions.submit}
      </button>
    </form>
  );
};

interface DuplicateNoticeProps {
  duplicate: NonNullable<AssistantAction["duplicate"]>;
  onNavigate: () => void;
}

/** The contact that is already there, and what an update would change on it. */
const DuplicateNotice = ({ duplicate: { existing, conflicts = [] }, onNavigate }: DuplicateNoticeProps) => (
  <div className="mt-2 space-y-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-xs text-amber-800">
    <p className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
      <span className="min-w-0 break-words">
        {formatText(text.alreadyExists, { name: existing.name || text.noName })}
      </span>
      {isAppLink(existing.url) && (
        <Link href={existing.url} onClick={onNavigate} className={TEXT_LINK}>
          {text.buttons.openExisting}
        </Link>
      )}
    </p>
    {conflicts.length > 0 && (
      <div>
        <p>{text.ifUpdated}</p>
        <ul>
          {conflicts.map((conflict) => (
            <li key={conflict.field} className="break-words">
              {conflict.label}: <Change from={conflict.existing} to={conflict.incoming} />
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

/** "Budi → Andi" */
const Change = ({ from, to }: { from: string | null; to: string | null }) => (
  <>
    <span className="opacity-70">{from || text.empty}</span>
    <ArrowRight className="mx-1 inline h-3 w-3 opacity-60" aria-label={text.changedTo} role="img" />
    <span className="font-medium">{to || text.empty}</span>
  </>
);
