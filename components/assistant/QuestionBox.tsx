"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { AssistantAnswers, AssistantQuestion } from "@/lib/api/assistant";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { questionBoxStatus, type QuestionBoxState, type QuestionBoxStatus } from "@/lib/utils/assistantChat";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { PickedChoices, ShowAllButton } from "./Choice";
import { QuestionForm } from "./QuestionForm";
import { useExpiryClock } from "./useExpiryClock";

interface QuestionBoxProps {
  box: QuestionBoxState;
  onAnswer: (answers: AssistantAnswers) => void;
  onSkip: () => void;
}

/** What the assistant asks before it can go on; afterwards, what was answered. */
export const QuestionBox = ({ box, onAnswer, onSkip }: QuestionBoxProps) => {
  const status = questionBoxStatus(box, useExpiryClock(box.expiresAt));
  return status === "open" ? (
    <QuestionForm questions={box.questions} onAnswer={onAnswer} onSkip={onSkip} />
  ) : (
    <QuestionSummary box={box} status={status} />
  );
};

const STATUS_TEXT: Record<Exclude<QuestionBoxStatus, "open">, string> = {
  answered: text.questions.answered,
  skipped: text.questions.skipped,
  expired: text.cardStatus.expired,
  gone: text.cardStatus.gone,
};

interface QuestionSummaryProps {
  box: QuestionBoxState;
  status: Exclude<QuestionBoxStatus, "open">;
}

const QuestionSummary = ({ box, status }: QuestionSummaryProps) => {
  const [open, setOpen] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const { items } = box.questions;
  const answers = status === "answered" ? (box.answers ?? []) : [];
  const choicesOf = (question: AssistantQuestion) => {
    const answer = answers.find((item) => item.question_id === question.id);
    if (!answer) return [];
    const choices = question.options.map((option) => ({ ...option, picked: answer.option_ids.includes(option.id) }));
    const typed = answer.other_text;
    return typed ? [...choices, { id: "other", label: typed, picked: true }] : choices;
  };
  const moreChoices = items.some((question) => choicesOf(question).some((choice) => !choice.picked));

  return (
    <section
      aria-label={formatText(text.questions.count, { count: items.length })}
      className="rounded-[14px] border border-gray-200 bg-white p-3 text-[13px] text-gray-900 shadow-sm"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]"
      >
        <span className="min-w-0 flex-1 truncate font-semibold">
          {items.length === 1 ? items[0].header : formatText(text.questions.count, { count: items.length })}
        </span>
        <span className={cn("text-xs font-medium", status === "answered" ? "text-green-700" : "text-gray-500")}>
          {STATUS_TEXT[status]}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-gray-400 transition", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className={cn("mt-2 space-y-2", status !== "answered" && "opacity-50")}>
          {items.map((question) => (
            <div key={question.id} className="space-y-1">
              <p className="break-words text-gray-500">{question.question}</p>
              <PickedChoices choices={choicesOf(question)} multiple={question.multi_select} showAll={showAll} />
            </div>
          ))}
          {moreChoices && <ShowAllButton showAll={showAll} onToggle={() => setShowAll(!showAll)} />}
        </div>
      )}
    </section>
  );
};
