// lib/utils/assistantChat.ts
//
// The assistant's conversation as data: what each message is, what goes into
// `history`, and what a card or a question box shows. No React, so it is tested on
// its own (assistantChat.test.ts). The server keeps the conversation too:
// restoreMessages() rebuilds it after a reload.
// The edit form's own rules are in assistantForm.ts.

import type {
  AssistantAction,
  AssistantActionOption,
  AssistantActionStatus,
  AssistantAnswer,
  AssistantAnswers,
  AssistantChatReply,
  AssistantContact,
  AssistantDecisionReply,
  AssistantFormCancelReply,
  AssistantHistoryItem,
  AssistantOutcome,
  AssistantQuestions,
  AssistantSessionTurn,
  AssistantSuggestion,
} from "@/lib/api/assistant";
import { newEditForm, type EditFormState } from "./assistantForm";

// Limits of POST /assistant/chat.
export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_NOTE_LENGTH = 500;
export const MAX_HISTORY_MESSAGES = 10;
export const MAX_HISTORY_CONTENT = 2000;

// How long the server keeps a card or a question box waiting for an answer.
export const ACTION_LIFETIME_MS = 10 * 60 * 1000;

// Under a chat that has messages; as many as the server sends with a reply.
const MAX_PAGE_SUGGESTIONS = 4;
const MAX_FIRST_SUGGESTIONS = 5;
// More than are shown, so some are left once the first ones were asked.
export const SUGGESTIONS_TO_LOAD = 10;

export type SuggestionRef = { article_id: string; id: string };

export type SendFailure = "generic" | "timeout" | "session";

export interface UserMessage {
  id: string;
  role: "user";
  // Empty for answers until the reply brings their text.
  text: string;
  // sending → answered, or: stopped by the user, failed (no reply came), or
  // unavailable (a reply came, saying the AI is down).
  state: "sending" | "answered" | "stopped" | "failed" | "unavailable";
  failure?: SendFailure;
  // Kept for "Coba lagi": a clicked question is sent again as a click.
  suggestion: SuggestionRef | null;
  // Answers to a question box. The box shows them, so this has no bubble.
  answers?: AssistantAnswers;
  restored?: boolean;
}

export type NewUserMessage = Pick<UserMessage, "text" | "suggestion" | "answers">;

export interface ActionCardState {
  action: AssistantAction;
  // On this device's clock.
  expiresAt: number;
  // A newer card took over (the user corrected the data).
  replaced?: boolean;
  // The server does not know this action (404).
  gone?: boolean;
  // The option that was clicked, until the server answers.
  busy?: string | null;
  // The last click got no answer; the options are back.
  requestFailed?: boolean;
  // The choice that finished the card, with the options it was made from.
  decided?: { options: AssistantActionOption[]; picked: string } | null;
}

export interface QuestionBoxState {
  questions: AssistantQuestions;
  // On this device's clock.
  expiresAt: number;
  // What was sent.
  answers: AssistantAnswer[] | null;
  // Not answered, and no longer possible: the user went on without it, or the
  // server does not take the answers any more.
  closed: "skipped" | "gone" | null;
}

export interface AssistantReplyMessage {
  id: string;
  role: "assistant";
  text: string;
  contacts: AssistantContact[];
  followUps: AssistantSuggestion[];
  // The page it was asked on.
  path?: string;
  card: ActionCardState | null;
  questionBox: QuestionBoxState | null;
  editForm: EditFormState | null;
  // null hides 👍/👎.
  logId: string | null;
  vote: boolean | null;
  // The box that asks what was wrong, after a 👎 given just now.
  noteOpen?: boolean;
  // "The AI is down": shown, but not part of the conversation.
  unavailable: boolean;
  outcome?: AssistantOutcome | null;
  restored?: boolean;
}

export type AssistantMessage = UserMessage | AssistantReplyMessage;

/** The earlier messages sent along, so the AI follows "ganti emailnya". */
export function buildHistory(messages: AssistantMessage[]): AssistantHistoryItem[] {
  return messages
    .filter(
      (message) =>
        message.text !== "" &&
        // A question that got no answer would look answered to the AI.
        (message.role === "user" ? message.state === "answered" : !message.unavailable),
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((message) => ({ role: message.role, content: message.text.slice(0, MAX_HISTORY_CONTENT) }));
}

/**
 * When a card or question box stops being clickable. Never earlier than its
 * lifetime from now: on a device whose clock runs fast, `expires_at` alone
 * would show a new one as expired. A late click is fine, the server refuses it.
 */
export function localExpiry(expiresAt: string, receivedAt: number): number {
  const fromServer = Date.parse(expiresAt);
  const fromNow = receivedAt + ACTION_LIFETIME_MS;
  return Number.isNaN(fromServer) ? fromNow : Math.max(fromServer, fromNow);
}

function patchMessage<T extends AssistantMessage>(
  messages: AssistantMessage[],
  id: string,
  role: T["role"],
  patch: (message: T) => T,
): AssistantMessage[] {
  return messages.map((message) =>
    message.id === id && message.role === role ? patch(message as T) : message,
  );
}

export function setUserState(
  messages: AssistantMessage[],
  id: string,
  state: UserMessage["state"],
  failure?: SendFailure,
): AssistantMessage[] {
  return patchMessage<UserMessage>(messages, id, "user", (message) => ({ ...message, state, failure }));
}

function patchQuestionBoxes(
  messages: AssistantMessage[],
  patch: (box: QuestionBoxState) => QuestionBoxState,
): AssistantMessage[] {
  return messages.map((message) =>
    message.role === "assistant" && message.questionBox
      ? { ...message, questionBox: patch(message.questionBox) }
      : message,
  );
}

function patchEditForms(
  messages: AssistantMessage[],
  patch: (state: EditFormState) => EditFormState,
): AssistantMessage[] {
  return messages.map((message) =>
    message.role === "assistant" && message.editForm ? { ...message, editForm: patch(message.editForm) } : message,
  );
}

/** Still waiting to be sent, as far as the server goes (the clock aside). */
const isOpenForm = (state: EditFormState) => state.form.status === "pending" && !state.replaced && !state.gone;

/**
 * Adds a message on its way to the server. Answers go into their question box;
 * any other message leaves an open box or form behind, as it does on the server.
 */
export function addUserMessage(messages: AssistantMessage[], id: string, message: NewUserMessage): AssistantMessage[] {
  const { text, suggestion, answers } = message;
  const earlier = patchQuestionBoxes(messages, (box) => {
    if (box.questions.id === answers?.questions_id) return { ...box, answers: answers.items };
    return box.answers || box.closed || answers ? box : { ...box, closed: "skipped" };
  });
  const left = answers
    ? earlier
    : patchEditForms(earlier, (state) => (isOpenForm(state) ? { ...state, replaced: true } : state));
  return [...left, { id, role: "user", text, suggestion, answers, state: "sending" }];
}

/** The server does not take these answers: too late, or already answered. */
export function refuseAnswers(messages: AssistantMessage[], userMessageId: string): AssistantMessage[] {
  const refused = messages.find((message) => message.id === userMessageId);
  if (refused?.role !== "user" || !refused.answers) return messages;
  const questionsId = refused.answers.questions_id;
  return patchQuestionBoxes(
    messages.filter((message) => message !== refused),
    (box) => (box.questions.id === questionsId ? { ...box, answers: null, closed: "gone" } : box),
  );
}

export function skipQuestions(messages: AssistantMessage[], messageId: string): AssistantMessage[] {
  return patchMessage<AssistantReplyMessage>(messages, messageId, "assistant", (message) =>
    message.questionBox ? { ...message, questionBox: { ...message.questionBox, closed: "skipped" } } : message,
  );
}

/** The reply to a user message: adds it, and retires what it replaces. */
export function addReply(
  messages: AssistantMessage[],
  userMessageId: string,
  reply: AssistantChatReply,
  replyId: string,
  now: number,
  path?: string,
): AssistantMessage[] {
  const unavailable = reply.error_code === "AI_UNAVAILABLE";
  const replaced = new Set(reply.replaced_action_ids ?? []);
  const answered = patchMessage<UserMessage>(messages, userMessageId, "user", (message) => ({
    ...message,
    state: unavailable ? "unavailable" : "answered",
    text: (message.answers && reply.user_text) || message.text,
  }));
  const earlier = answered.map((message) =>
    message.role === "assistant" && message.card && replaced.has(message.card.action.id)
      ? { ...message, card: { ...message.card, replaced: true } }
      : message,
  );
  const withoutBoxes = patchQuestionBoxes(earlier, (box) =>
    !box.answers && replaced.has(box.questions.id) ? { ...box, closed: "skipped" } : box,
  );
  const { questions, form } = reply;
  return [
    ...patchEditForms(withoutBoxes, (state) =>
      isOpenForm(state) && replaced.has(state.form.id) ? { ...state, replaced: true } : state,
    ),
    {
      id: replyId,
      role: "assistant",
      text: reply.answer ?? "",
      contacts: reply.contacts ?? [],
      followUps: reply.follow_up_questions ?? [],
      path,
      card: reply.action ? { action: reply.action, expiresAt: localExpiry(reply.action.expires_at, now) } : null,
      questionBox: questions?.items.length
        ? { questions, expiresAt: localExpiry(questions.expires_at, now), answers: null, closed: null }
        : null,
      editForm: form ? newEditForm(form, localExpiry(form.expires_at, now)) : null,
      logId: reply.log_id ?? null,
      vote: null,
      unavailable,
    },
  ];
}

/**
 * What "Coba lagi" sends. Answers that did get a reply, "the AI is down", were
 * already taken by the server, which refuses them a second time: their text
 * goes instead.
 */
export function retryMessage({ text, suggestion, answers }: UserMessage): NewUserMessage {
  return answers && !text ? { text, suggestion, answers } : { text: text.slice(0, MAX_MESSAGE_LENGTH), suggestion };
}

/** Before "Coba lagi": the message goes, with the "AI is down" reply after it. */
export function removeForRetry(messages: AssistantMessage[], userMessageId: string): AssistantMessage[] {
  const index = messages.findIndex((message) => message.id === userMessageId);
  if (index < 0) return messages;
  const next = messages[index + 1];
  const count = next?.role === "assistant" && next.unavailable ? 2 : 1;
  return [...messages.slice(0, index), ...messages.slice(index + count)];
}

export function patchCard(
  messages: AssistantMessage[],
  messageId: string,
  patch: Partial<ActionCardState>,
): AssistantMessage[] {
  return patchMessage<AssistantReplyMessage>(messages, messageId, "assistant", (message) =>
    message.card ? { ...message, card: { ...message.card, ...patch } } : message,
  );
}

/** Empty when the answer does not fit the click, like "already done" to a Batal. */
function decidedBy(card: ActionCardState, next: AssistantAction): ActionCardState["decided"] {
  const { options } = card.action;
  const clicked = options.find((option) => option.id === card.busy);
  if (!clicked || next.options.length > 0) return null;
  return (clicked.kind === "cancel") === (next.status === "cancelled") ? { options, picked: clicked.id } : null;
}

/**
 * The server's answer to a card: the same card in its new status, and the
 * sentence as a new message. Nothing when the card is gone (new chat).
 */
export function applyDecision(
  messages: AssistantMessage[],
  messageId: string,
  reply: AssistantDecisionReply,
  replyId: string,
): AssistantMessage[] {
  const message = messages.find((item) => item.id === messageId);
  if (message?.role !== "assistant" || !message.card) return messages;
  const { action } = reply;
  return [
    ...patchCard(messages, messageId, {
      action,
      busy: null,
      requestFailed: false,
      decided: decidedBy(message.card, action),
    }),
    { ...plainReply(replyId, reply.answer), outcome: reply.outcome ?? null },
  ];
}

/** A sentence from the assistant with nothing under it. */
function plainReply(id: string, text: string | null | undefined): AssistantReplyMessage {
  return {
    id,
    role: "assistant",
    text: text ?? "",
    contacts: [],
    followUps: [],
    card: null,
    questionBox: null,
    editForm: null,
    logId: null,
    vote: null,
    unavailable: false,
  };
}

export function patchEditForm(
  messages: AssistantMessage[],
  messageId: string,
  change: (state: EditFormState) => EditFormState,
): AssistantMessage[] {
  return patchMessage<AssistantReplyMessage>(messages, messageId, "assistant", (message) =>
    message.editForm ? { ...message, editForm: change(message.editForm) } : message,
  );
}

/**
 * A form the server took: it is done, what the user said ("Ubah kontak afif:
 * Nomor HP, Perusahaan") follows as their message, then the reply with the
 * card to approve. The boxes stay out of `history`; that sentence goes in.
 */
export function applyFormSubmit(
  messages: AssistantMessage[],
  messageId: string,
  reply: AssistantChatReply,
  userMessageId: string,
  replyId: string,
  now: number,
): AssistantMessage[] {
  // Gone with a new chat: the reply has nowhere to go.
  const message = messages.find((item) => item.id === messageId);
  if (message?.role !== "assistant" || !message.editForm) return messages;
  const said = reply.user_text?.trim() ?? "";
  const sent = patchEditForm(messages, messageId, (state) => ({
    ...state,
    form: reply.form ?? { ...state.form, status: "done" },
    // A message typed meanwhile did not get there first.
    replaced: false,
    busy: null,
    errors: {},
    notice: null,
    sentText: said || null,
  }));
  const withUser: AssistantMessage[] = said
    ? [...sent, { id: userMessageId, role: "user", text: said, suggestion: null, state: "sending" }]
    : sent;
  // The form in this reply is the one just sent, not a new one.
  return addReply(withUser, userMessageId, { ...reply, form: null }, replyId, now);
}

/** The server's answer to Batal: the form as it is now, and its sentence. */
export function applyFormCancel(
  messages: AssistantMessage[],
  messageId: string,
  reply: AssistantFormCancelReply,
  replyId: string,
): AssistantMessage[] {
  const message = messages.find((item) => item.id === messageId);
  if (message?.role !== "assistant" || !message.editForm) return messages;
  return [
    ...patchEditForm(messages, messageId, (state) => ({ ...state, form: reply.form, busy: null, notice: null })),
    plainReply(replyId, reply.answer),
  ];
}

/** One 👍 or 👎 per reply, and it stays. A vote that was not saved is null again. */
export function canVote(message: AssistantMessage | undefined): message is AssistantReplyMessage {
  return message?.role === "assistant" && !!message.logId && message.vote === null;
}

export function setVote(messages: AssistantMessage[], messageId: string, vote: boolean | null): AssistantMessage[] {
  return patchMessage<AssistantReplyMessage>(messages, messageId, "assistant", (message) => ({
    ...message,
    vote,
    noteOpen: vote === false,
  }));
}

/** The note was sent, or the user does not want to write one. The 👎 stays. */
export function closeNote(messages: AssistantMessage[], messageId: string): AssistantMessage[] {
  return patchMessage<AssistantReplyMessage>(messages, messageId, "assistant", (message) => ({
    ...message,
    noteOpen: false,
  }));
}

/** What the user sent with a form, on the last sent form that does not show it yet. */
function setSentText(messages: AssistantMessage[], sentText: string): AssistantMessage[] {
  const sent = messages.filter(
    (message) =>
      message.role === "assistant" && message.editForm?.form.status === "done" && !message.editForm.sentText,
  );
  const last = sent[sent.length - 1];
  return last ? patchEditForm(messages, last.id, (state) => ({ ...state, sentText })) : messages;
}

/** The stored chat as messages, the way they looked before the reload. */
export function restoreMessages(turns: AssistantSessionTurn[], newId: () => string): AssistantMessage[] {
  let messages: AssistantMessage[] = [];
  for (const turn of turns) {
    const { user_text: text, from_answers: fromAnswers, reply, superseded, decision } = turn;
    if (reply.user_text && !fromAnswers) messages = setSentText(messages, reply.user_text);
    const userId = newId();
    if (text) {
      const answers = fromAnswers ? { questions_id: "", items: [] } : undefined;
      messages = [...messages, { id: userId, role: "user", text, suggestion: null, answers, state: "sending" }];
    }
    const replyId = newId();
    // Received at 0: what is left of the card's time is what the server says,
    // not another ten minutes from now.
    messages = addReply(messages, userId, reply, replyId, 0);
    messages = patchMessage<AssistantReplyMessage>(messages, replyId, "assistant", (message) => ({
      ...message,
      vote: turn.helpful ?? null,
      card: message.card && { ...message.card, replaced: superseded },
      questionBox: message.questionBox && {
        ...message.questionBox,
        answers: turn.question_answers ?? null,
        closed: superseded ? "skipped" : null,
      },
      editForm: message.editForm && { ...message.editForm, replaced: superseded },
    }));
    if (decision) {
      messages = [...messages, { ...plainReply(newId(), decision.answer), outcome: decision.outcome ?? null }];
    }
  }
  return messages.map((message) => ({ ...message, restored: true }));
}

/**
 * A stored chat takes the place of the messages in `left`. One sent while it
 * was being loaded belongs to it, so it stays, below the stored ones.
 */
export function showStoredChat(
  messages: AssistantMessage[],
  turns: AssistantSessionTurn[],
  left: ReadonlySet<string>,
  newId: () => string,
): AssistantMessage[] {
  return [...restoreMessages(turns, newId), ...messages.filter((message) => !left.has(message.id))];
}

/**
 * The page's own questions, shown under the chat: more of them while it is
 * empty, later a few, the ones not asked yet first. None when the last reply
 * brought its own on this same page or waits for something.
 */
export function pageSuggestions(
  messages: AssistantMessage[],
  suggestions: AssistantSuggestion[],
  path?: string,
): AssistantSuggestion[] {
  const last = messages[messages.length - 1];
  if (!last) return suggestions.slice(0, MAX_FIRST_SUGGESTIONS);
  if (last.role === "user" || last.unavailable) return [];
  if (last.followUps.length > 0 && last.path === path) return [];
  if (last.card || last.questionBox || last.editForm) return [];
  const asked = new Set(messages.map((message) => message.text.trim().toLowerCase()));
  const wasAsked = ({ question }: AssistantSuggestion) => asked.has(question.trim().toLowerCase());
  return [...suggestions.filter((item) => !wasAsked(item)), ...suggestions.filter(wasAsked)].slice(
    0,
    MAX_PAGE_SUGGESTIONS,
  );
}

/**
 * The questions under one reply. Only the last message shows its own, so old
 * ones go as soon as the user sends something. The page's questions, when
 * there are any, take their place.
 */
export function replyFollowUps(
  messages: AssistantMessage[],
  reply: AssistantReplyMessage,
  pageQuestions: AssistantSuggestion[],
): AssistantSuggestion[] {
  const isLast = messages[messages.length - 1]?.id === reply.id;
  return isLast && pageQuestions.length === 0 ? reply.followUps : [];
}

/** Replies that came in on this page, not the ones shown again after a reload. */
export function countNewReplies(messages: AssistantMessage[]): number {
  return messages.filter((message) => message.role === "assistant" && !message.restored).length;
}

export type ActionCardStatus = AssistantActionStatus | "replaced" | "gone";

export function cardStatus(card: ActionCardState, now: number): ActionCardStatus {
  if (card.replaced) return "replaced";
  if (card.gone) return "gone";
  const { status } = card.action;
  const waiting = status === "pending" || status === "duplicate";
  return waiting && now >= card.expiresAt ? "expired" : status;
}

export type QuestionBoxStatus = "open" | "answered" | "skipped" | "expired" | "gone";

export function questionBoxStatus(box: QuestionBoxState, now: number): QuestionBoxStatus {
  if (box.closed) return box.closed;
  if (box.answers) return "answered";
  return now >= box.expiresAt ? "expired" : "open";
}

/** A page of this app ("/contact"), not another site ("//host", "https:"). */
export function isAppLink(url: string | null | undefined): url is string {
  return !!url && /^\/(?![/\\])/.test(url);
}
