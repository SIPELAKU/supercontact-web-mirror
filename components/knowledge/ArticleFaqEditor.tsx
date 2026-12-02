"use client";

import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { notify } from "@/lib/notifications";
import { getErrorMessage } from "@/lib/utils/errorHandler";
import { useGenerateKbFaqAnswer, useGenerateKbFaqQuestions } from "@/lib/hooks/useKnowledge";
import type { KbFaqAiSource } from "@/lib/types/knowledge";
import {
  FAQ_ANSWER_MAX,
  FAQ_MAX_ITEMS,
  FAQ_QUESTION_MAX,
  appendFaqQuestions,
  newFaqRow,
  type FaqRow,
} from "@/lib/utils/kbFaq";

// "Questions & answers" on a KB article: as many rows as needed, each a
// question with its answer. AI can suggest questions from the article and
// write one answer at a time; nothing is saved until the article is.

const AI_BUTTON =
  "inline-flex items-center gap-1.5 rounded-lg border border-[#5479EE]/30 bg-[#5479EE]/5 px-2.5 py-1 text-[12px] font-semibold text-[#3E63D8] hover:bg-[#5479EE]/10 disabled:cursor-not-allowed disabled:opacity-60";

const notifyAiUnavailable = () =>
  notify.error("AI not available", {
    description: "This workspace doesn't have an AI provider configured yet.",
  });

interface ArticleFaqEditorProps {
  rows: FaqRow[];
  setRows: Dispatch<SetStateAction<FaqRow[]>>;
  /** Missing half of a half-filled row, by row key (shown after a Save attempt). */
  errors: Record<string, "question" | "answer">;
  /** At least one complete row is needed: the article has page URLs. */
  required: boolean;
  readOnly?: boolean;
  /** The article as currently typed: what the AI reads. */
  source: KbFaqAiSource;
}

export function ArticleFaqEditor({ rows, setRows, errors, required, readOnly, source }: ArticleFaqEditorProps) {
  const questionsMutation = useGenerateKbFaqQuestions();
  const answerMutation = useGenerateKbFaqAnswer();
  const { confirm, confirmationPopup } = useConfirmationPopup();
  // Rows whose answer is being written, so only those buttons spin.
  const [answering, setAnswering] = useState<Set<string>>(new Set());

  const hasSource = !!source.title.trim() && !!source.body.trim();
  const updateRow = (key: string, patch: Partial<FaqRow>) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (index: number, by: -1 | 1) =>
    setRows((prev) => {
      const next = [...prev];
      const target = index + by;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const generateQuestions = async () => {
    try {
      const result = await questionsMutation.mutateAsync({
        ...source,
        existing_questions: rows.map((r) => r.question.trim()).filter(Boolean),
        count: 5,
      });
      if (!result.available) return notifyAiUnavailable();
      const questions = result.questions ?? [];
      // React runs a state updater later, so count on the rows as they are now;
      // the updater re-applies on the latest rows in case one was typed meanwhile.
      if (appendFaqQuestions(rows, questions).added === 0) {
        notify.info("No new questions", { description: "The AI only suggested questions this article already has." });
        return;
      }
      setRows((prev) => appendFaqQuestions(prev, questions).rows);
      notify.success("Questions added", {
        description: "Review them, add the answers, then Save the article.",
      });
    } catch (err) {
      notify.error("Error", { description: getErrorMessage(err, "Failed to generate questions") });
    }
  };

  const writeAnswer = async (row: FaqRow) => {
    setAnswering((prev) => new Set(prev).add(row.key));
    try {
      const result = await answerMutation.mutateAsync({ ...source, question: row.question.trim() });
      if (!result.available) return notifyAiUnavailable();
      const answer = (result.answer ?? "").trim();
      if (!answer || result.reason === "not_in_article") {
        notify.warning("Not in this article", {
          description: "The article doesn't cover this question yet. Add it to the Body, or write the answer yourself.",
        });
        return;
      }
      updateRow(row.key, { answer: answer.slice(0, FAQ_ANSWER_MAX) });
    } catch (err) {
      notify.error("Error", { description: getErrorMessage(err, "Failed to generate an answer") });
    } finally {
      setAnswering((prev) => {
        const next = new Set(prev);
        next.delete(row.key);
        return next;
      });
    }
  };

  const askToWriteAnswer = (row: FaqRow) => {
    if (!row.answer.trim()) return void writeAnswer(row);
    confirm({
      variant: "warning",
      title: "Replace this answer?",
      description: "The AI will write a new answer from the article in place of the one you have.",
      confirmText: "Replace",
      onConfirm: () => void writeAnswer(row),
    });
  };

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <label className="block text-sm font-medium text-gray-600">
          Questions &amp; answers{" "}
          {required ? (
            <span className="text-red-500">*</span>
          ) : (
            <span className="font-normal text-gray-400">(optional)</span>
          )}
        </label>
        {!readOnly && (
          <button
            type="button"
            onClick={generateQuestions}
            disabled={!hasSource || questionsMutation.isPending || rows.length >= FAQ_MAX_ITEMS}
            title={hasSource ? undefined : "Fill in Title and Body first"}
            className={AI_BUTTON}
          >
            {questionsMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Generate questions with AI
          </button>
        )}
      </div>
      <p className="mb-2 text-[12px] text-gray-500">
        Questions visitors often ask about this article, with their answers. They appear as buttons on the
        widget&apos;s product card in this order, and a click sends the answer as written here.
        {required && " At least one is needed because this article has page URLs."}
      </p>

      <div className="space-y-2">
        {rows.map((row, index) => {
          const error = errors[row.key];
          const busy = answering.has(row.key);
          return (
            <div key={row.key} className="space-y-2 rounded-xl border border-gray-200 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-gray-500">Question {index + 1}</span>
                {!readOnly && (
                  <div className="flex items-center gap-1 text-gray-400">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      aria-label="Move up"
                      className="rounded p-1 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-30"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === rows.length - 1}
                      aria-label="Move down"
                      className="rounded p-1 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-30"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}
                      aria-label={`Delete question ${index + 1}`}
                      className="rounded p-1 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <input
                value={row.question}
                onChange={(e) => updateRow(row.key, { question: e.target.value })}
                disabled={readOnly}
                maxLength={FAQ_QUESTION_MAX}
                placeholder="e.g. How much does it cost?"
                aria-label={`Question ${index + 1}`}
                className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#5479EE] disabled:cursor-not-allowed disabled:opacity-60 ${
                  error === "question" ? "border-red-300" : "border-gray-200"
                }`}
              />
              {error === "question" && <p className="text-[12px] text-red-600">Add the question for this answer.</p>}

              <textarea
                value={row.answer}
                onChange={(e) => updateRow(row.key, { answer: e.target.value })}
                disabled={readOnly || busy}
                maxLength={FAQ_ANSWER_MAX}
                rows={2}
                placeholder="The answer the bot sends when a visitor picks this question."
                aria-label={`Answer ${index + 1}`}
                className={`w-full resize-y rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#5479EE] disabled:cursor-not-allowed disabled:opacity-60 ${
                  error === "answer" ? "border-red-300" : "border-gray-200"
                }`}
              />
              {error === "answer" && <p className="text-[12px] text-red-600">Add the answer to this question.</p>}

              {!readOnly && (
                <button
                  type="button"
                  onClick={() => askToWriteAnswer(row)}
                  disabled={!hasSource || !row.question.trim() || busy}
                  title={
                    !hasSource ? "Fill in Title and Body first" : !row.question.trim() ? "Write the question first" : undefined
                  }
                  className={AI_BUTTON}
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Generate answer with AI
                </button>
              )}
            </div>
          );
        })}
      </div>

      {!readOnly && (
        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, newFaqRow()])}
          disabled={rows.length >= FAQ_MAX_ITEMS}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 py-2 text-[13px] font-semibold text-gray-500 hover:border-[#5479EE] hover:text-[#3E63D8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          {rows.length >= FAQ_MAX_ITEMS ? `Up to ${FAQ_MAX_ITEMS} questions` : "Add question"}
        </button>
      )}
      {confirmationPopup}
    </div>
  );
}
