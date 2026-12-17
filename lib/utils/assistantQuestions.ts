// lib/utils/assistantQuestions.ts
//
// Answering the assistant's questions: what is picked so far, and what is sent.

import type { AssistantAnswer, AssistantQuestion } from "@/lib/api/assistant";

// The API's limit for "Lainnya".
export const MAX_OTHER_LENGTH = 500;

export interface AnswerDraft {
  optionIds: string[];
  // "Lainnya" is picked. Its text stays when the user picks something else.
  other: boolean;
  otherText: string;
}

/** Without options, "Lainnya" is the only answer, so it is picked already. */
export function emptyDraft(question: AssistantQuestion): AnswerDraft {
  return { optionIds: [], other: question.options.length === 0, otherText: "" };
}

export function pickOption(question: AssistantQuestion, draft: AnswerDraft, optionId: string): AnswerDraft {
  if (!question.multi_select) return { ...draft, optionIds: [optionId], other: false };
  const picked = draft.optionIds.includes(optionId);
  return {
    ...draft,
    optionIds: picked ? draft.optionIds.filter((id) => id !== optionId) : [...draft.optionIds, optionId],
  };
}

export function pickOther(question: AssistantQuestion, draft: AnswerDraft): AnswerDraft {
  if (!question.multi_select) return { ...draft, optionIds: [], other: true };
  return { ...draft, other: question.options.length === 0 || !draft.other };
}

export function isAnswered(draft: AnswerDraft): boolean {
  return draft.optionIds.length > 0 || (draft.other && draft.otherText.trim() !== "");
}

export function toAnswer(question: AssistantQuestion, draft: AnswerDraft): AssistantAnswer {
  return {
    question_id: question.id,
    option_ids: draft.optionIds,
    other_text: (draft.other && draft.otherText.trim().slice(0, MAX_OTHER_LENGTH)) || null,
  };
}
