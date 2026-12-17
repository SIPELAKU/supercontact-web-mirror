"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, Check, X } from "lucide-react";
import type { AssistantAnswers, AssistantQuestions } from "@/lib/api/assistant";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import {
  emptyDraft,
  isAnswered,
  MAX_OTHER_LENGTH,
  pickOption,
  pickOther,
  toAnswer,
  type AnswerDraft,
} from "@/lib/utils/assistantQuestions";
import { cn } from "@/lib/utils";
import { ICON_BUTTON, OUTLINE_BUTTON, PRIMARY_BUTTON } from "./buttons";
import { Choice, FoldButton } from "./Choice";
import { canTakeFocus } from "./focus";

interface QuestionFormProps {
  questions: AssistantQuestions;
  onAnswer: (answers: AssistantAnswers) => void;
  onSkip: () => void;
}

/**
 * The assistant's questions, one at a time: numbered options, "Lainnya" to
 * type something else, and Kirim once every question has an answer. A question
 * without options is only a text box.
 * Keyboard: 1–9 picks, ←/→ moves between questions, Enter goes on.
 */
export const QuestionForm = ({ questions, onAnswer, onSkip }: QuestionFormProps) => {
  const { items } = questions;
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState(() => items.map(emptyDraft));
  const [folded, setFolded] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const otherInput = useRef<HTMLInputElement>(null);

  const question = items[index];
  const draft = drafts[index];
  const isLast = index === items.length - 1;
  const complete = drafts.every(isAnswered);

  // The keyboard and the chat's scroll follow the question on screen.
  useEffect(() => {
    if (folded || !box.current || !canTakeFocus(box.current)) return;
    (otherInput.current ?? box.current).focus({ preventScroll: true });
    box.current.scrollIntoView({ block: "nearest" });
  }, [index, draft.other, folded]);

  const setDraft = (next: AnswerDraft) => setDrafts(drafts.map((item, i) => (i === index ? next : item)));

  // One answer is enough: straight on to the next question.
  const pick = (optionId: string) => {
    setDraft(pickOption(question, draft, optionId));
    if (!question.multi_select && !isLast) setIndex(index + 1);
  };

  // This form goes away: leave the keyboard in the chat panel.
  const leave = (then: () => void) => {
    box.current?.closest<HTMLElement>("[role=dialog]")?.focus({ preventScroll: true });
    then();
  };

  const goOn = () => {
    if (!isLast) return setIndex(index + 1);
    if (!complete) return;
    leave(() => onAnswer({ questions_id: questions.id, items: items.map((item, i) => toAnswer(item, drafts[i])) }));
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (folded || event.ctrlKey || event.altKey || event.metaKey || event.nativeEvent.isComposing) return;
    const target = event.target as HTMLElement;
    if (event.key === "Enter") {
      // On a button, Enter is a click; on the picked answer it means "go on".
      if (target.closest("button") && target.getAttribute("aria-checked") !== "true") return;
      event.preventDefault();
      if (isAnswered(draft)) goOn();
      return;
    }
    if (target === otherInput.current) return;
    if (event.key === "ArrowLeft" && index > 0) setIndex(index - 1);
    else if (event.key === "ArrowRight" && !isLast) setIndex(index + 1);
    else if (/^[1-9]$/.test(event.key)) {
      const position = Number(event.key) - 1;
      if (position < question.options.length) pick(question.options[position].id);
      else if (position === question.options.length) setDraft(pickOther(question, draft));
      else return;
    } else return;
    event.preventDefault();
  };

  const choiceRole = question.multi_select ? "checkbox" : "radio";
  const title = <p className="min-w-0 flex-1 break-words py-1 font-semibold">{question.question}</p>;

  return (
    <div
      ref={box}
      role="group"
      aria-label={question.question}
      tabIndex={-1}
      onKeyDown={handleKey}
      className="scroll-my-3 rounded-[14px] border border-[#5479EE]/40 bg-white p-3 text-[13px] text-gray-900 shadow-[0_6px_18px_-12px_rgba(15,23,42,.25)] outline-none"
    >
      <div className="flex items-start gap-1">
        {folded || items.length === 1 ? (
          title
        ) : (
          <div className="flex min-w-0 flex-1 flex-wrap gap-1">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-current={i === index ? "step" : undefined}
                onClick={() => setIndex(i)}
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]",
                  i === index
                    ? "bg-[#5479EE]/10 text-[#4563C3] dark:text-[var(--dk-accent)]"
                    : "text-gray-500 hover:bg-gray-100",
                )}
              >
                {isAnswered(drafts[i]) && <Check className="h-3 w-3" aria-label={text.questions.answered} />}
                {item.header}
              </button>
            ))}
          </div>
        )}
        <FoldButton folded={folded} onToggle={() => setFolded(!folded)} />
        <button
          type="button"
          aria-label={text.questions.skip}
          title={text.questions.skip}
          onClick={() => leave(onSkip)}
          className={ICON_BUTTON}
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {!folded && (
        <>
          {items.length > 1 && <div className="mt-1 flex">{title}</div>}
          <div
            key={question.id}
            role={question.options.length > 0 && !question.multi_select ? "radiogroup" : "group"}
            aria-label={question.question}
            className="mt-1 space-y-1"
          >
            {question.options.map((option, i) => (
              <Choice
                key={option.id}
                number={i + 1}
                label={option.label}
                description={option.description}
                role={choiceRole}
                picked={draft.optionIds.includes(option.id)}
                onPick={() => pick(option.id)}
              />
            ))}
            {question.options.length > 0 && (
              <Choice
                number={question.options.length + 1}
                label={question.other_label}
                role={choiceRole}
                picked={draft.other}
                onPick={() => setDraft(pickOther(question, draft))}
              />
            )}
            {draft.other && (
              // 16px, so iOS does not zoom the page in on focus.
              <input
                ref={otherInput}
                value={draft.otherText}
                maxLength={MAX_OTHER_LENGTH}
                placeholder={text.questions.typeHere}
                aria-label={question.question}
                onChange={(event) => setDraft({ ...draft, otherText: event.target.value })}
                className="w-full rounded-[10px] border border-gray-200 bg-white px-3 py-2 text-base leading-tight text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#5479EE]/50 focus:ring-4 focus:ring-[#5479EE]/15"
              />
            )}
          </div>
          <div className="mt-3 flex items-center gap-2">
            {index > 0 && (
              <button type="button" onClick={() => setIndex(index - 1)} className={OUTLINE_BUTTON}>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                {text.questions.previous}
              </button>
            )}
            <button
              type="button"
              onClick={goOn}
              disabled={isLast && !complete}
              className={cn(isLast ? PRIMARY_BUTTON : OUTLINE_BUTTON, "ml-auto")}
            >
              {isLast ? text.questions.submit : text.questions.next}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
