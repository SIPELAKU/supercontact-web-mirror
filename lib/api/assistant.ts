// lib/api/assistant.ts
//
// The SmartSales assistant: questions about the app, and changes to data the
// user approves on a card. The server picks and runs everything; this client
// only sends messages, forms and the answer to a card. Nothing is written to
// the data before confirmAssistantAction().

import { fetchWithTimeout } from "./api-client";

const API_BASE = `${process.env.NEXT_PUBLIC_API_URL}/assistant`;

// One message can take the server several AI calls, so longer than the default.
export const ASSISTANT_CHAT_TIMEOUT = 60000;

// A message waits for these, so a slow one must not hold it up for long.
const SESSION_TIMEOUT = 10000;

// ---- Types -------------------------------------------------------------------

export interface AssistantSuggestion {
  id: string;
  question: string;
  article_id: string;
  has_answer?: boolean;
}

export interface AssistantContact {
  id: string;
  name: string | null;
  phone_number?: string | null;
  email?: string | null;
  company?: string | null;
  url: string;
}

export interface AssistantContactLink {
  id: string;
  name: string | null;
  url: string;
}

export type AssistantActionStatus = "pending" | "duplicate" | "done" | "cancelled" | "expired" | "failed";

export interface AssistantActionField {
  key: string;
  label: string;
  // "(dikosongkan)" when the change empties it.
  value: string | null;
  // Update only: what the record has now; null = empty.
  before: string | null;
}

// A choice under the card. The server writes the label and decides which show.
export interface AssistantActionOption {
  // Sent back as it is: the server decides which exist.
  id: string;
  label: string;
  description?: string | null;
  // other: a text box; what is typed goes out as an ordinary message.
  kind: "confirm" | "cancel" | "other";
}

/** The data a card saved: a contact, later a deal and so on. */
export interface AssistantRecordLink {
  entity: string;
  id: string;
  name: string | null;
  url: string | null;
}

export interface AssistantAction {
  id: string;
  // create_contact, update_contact, later others: the card does not depend on it.
  tool: string;
  status: AssistantActionStatus;
  title: string;
  // Changes only: the record being changed. Missing when a new one is made.
  target?: AssistantContactLink | null;
  fields: AssistantActionField[];
  duplicate?: {
    reason: string;
    existing: AssistantContactLink;
    can_create_new: boolean;
    // What changes on the existing contact if the user picks "update".
    conflicts?: { field: string; label: string; existing: string | null; incoming: string | null }[];
  } | null;
  // Done only: what was saved (API 1.178.0 and later).
  result?: { record?: AssistantRecordLink | null; merged?: boolean } | null;
  // Empty once the card is finished.
  options: AssistantActionOption[];
  expires_at: string;
}

export type AssistantFormStatus = "pending" | "done" | "cancelled" | "expired";

/** One record the form can edit, with what it has now. */
export interface AssistantFormRecord {
  id: string;
  // For the choice between records: "afif", with "afif@ex.com" under it.
  label: string;
  description: string | null;
  url: string | null;
  // By field key; null = empty.
  values: Record<string, string | null>;
}

export interface AssistantFormField {
  key: string;
  label: string;
  required: boolean;
  max_length: number;
  input: "text" | "email" | "tel" | "textarea";
}

/**
 * Boxes to change a record in, filled with what it has now. The server writes
 * every text and decides the boxes, so it works for any kind of record.
 */
export interface AssistantEditForm {
  id: string;
  // "contact", later "deal" and so on. Nothing here depends on it.
  entity: string;
  status: AssistantFormStatus;
  title: string;
  // 1–4: a choice shows when there is more than one.
  records: AssistantFormRecord[];
  // In the order shown.
  fields: AssistantFormField[];
  expires_at: string;
}

export interface AssistantFormSubmit {
  record_id: string;
  // Every box, as typed: an empty one clears that field.
  values: Record<string, string>;
  path: string;
}

export interface AssistantQuestion {
  id: string;
  // A few letters, for the tab.
  header: string;
  question: string;
  multi_select: boolean;
  // Empty = only "type it yourself".
  options: { id: string; label: string; description?: string | null }[];
  other_label: string;
}

/** What the assistant needs to know before it can go on. */
export interface AssistantQuestions {
  id: string;
  items: AssistantQuestion[];
  expires_at: string;
}

export interface AssistantAnswer {
  question_id: string;
  option_ids: string[];
  // "Lainnya": what the user typed.
  other_text: string | null;
}

export interface AssistantAnswers {
  questions_id: string;
  items: AssistantAnswer[];
}

export interface AssistantHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export type AssistantChatRequest = {
  path: string;
  locale: string;
  history: AssistantHistoryItem[];
  // The chat on screen; null for one that has no message yet.
  session_id: string | null;
} & (
  | {
      message: string;
      // Only when the user clicked a suggestion or a follow-up question.
      suggestion: { article_id: string; id: string } | null;
    }
  | { answers: AssistantAnswers }
);

export interface AssistantChatReply {
  answer: string;
  follow_up_questions?: AssistantSuggestion[];
  contacts?: AssistantContact[];
  // At most one of these three.
  action?: AssistantAction | null;
  questions?: AssistantQuestions | null;
  form?: AssistantEditForm | null;
  // Answers or a sent form: what the user said, as text for `history`.
  user_text?: string | null;
  // Earlier cards, questions and forms the server cancelled for this reply.
  replaced_action_ids?: string[];
  log_id?: string | null;
  session_id?: string | null;
  error_code?: string | null;
}

export type AssistantOutcome = "done" | "failed";

export interface AssistantDecisionReply {
  answer: string;
  outcome?: AssistantOutcome | null;
  action: AssistantAction;
}

/** One message of the user in the stored chat, with its reply. */
export interface AssistantSessionTurn {
  user_text: string;
  from_answers?: boolean;
  reply: AssistantChatReply;
  helpful?: boolean | null;
  question_answers?: AssistantAnswer[] | null;
  superseded?: boolean;
  decision?: { answer: string; outcome?: AssistantOutcome | null } | null;
}

/** A stored chat, oldest message first; no id when there is none. */
export interface AssistantSession {
  session_id: string | null;
  turns: AssistantSessionTurn[];
}

export interface AssistantChatItem {
  id: string;
  title: string | null;
  last_message_at: string | null;
  is_open: boolean;
}

export interface AssistantChatPage {
  sessions: AssistantChatItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface AssistantFormCancelReply {
  answer: string;
  form: AssistantEditForm;
}

export class AssistantApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    // The server's `error.details`, e.g. an error per form box.
    readonly details: unknown = null,
  ) {
    super(message);
    this.name = "AssistantApiError";
  }
}

// ---- Requests ----------------------------------------------------------------

async function request<T>(
  token: string,
  path: string,
  options: RequestInit & { timeout?: number } = {},
): Promise<T> {
  const res = await fetchWithTimeout(`${API_BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.success === false) {
    throw new AssistantApiError(
      res.status,
      json?.error?.message || "Assistant request failed",
      json?.error?.details ?? null,
    );
  }
  return (json.data ?? json) as T;
}

/** Questions worth asking on this page. */
export async function getAssistantSuggestions(
  token: string,
  query: { path: string; locale: string; limit?: number },
): Promise<AssistantSuggestion[]> {
  const params = new URLSearchParams({
    path: query.path,
    locale: query.locale,
    limit: String(query.limit ?? 5),
  });
  const data = await request<{ suggestions?: AssistantSuggestion[] }>(token, `/suggestions?${params}`);
  return data.suggestions ?? [];
}

/** Sends a message or answers; aborting `signal` is the Stop button. */
export function sendAssistantMessage(
  token: string,
  body: AssistantChatRequest,
  signal: AbortSignal,
): Promise<AssistantChatReply> {
  return request(token, "/chat", {
    method: "POST",
    body: JSON.stringify(body),
    signal,
    timeout: ASSISTANT_CHAT_TIMEOUT,
  });
}

async function requestSession(token: string, path: string, options: RequestInit): Promise<AssistantSession> {
  const data = await request<Partial<AssistantSession>>(token, path, { ...options, timeout: SESSION_TIMEOUT });
  return { session_id: data.session_id ?? null, turns: data.turns ?? [] };
}

/** The user's open chat. */
export function getAssistantSession(token: string, signal: AbortSignal): Promise<AssistantSession> {
  return requestSession(token, "/session", { signal });
}

/** Goes on with an older chat; the one that was open is ended. */
export function openAssistantChat(token: string, chatId: string, signal: AbortSignal): Promise<AssistantSession> {
  return requestSession(token, `/sessions/${chatId}/open`, { method: "POST", signal });
}

/** Ends the open chat. The next message starts a new one. */
export async function startNewAssistantSession(token: string): Promise<void> {
  await request(token, "/session/new", { method: "POST", timeout: SESSION_TIMEOUT });
}

/** The user's chats, last used first. `search` looks in their titles. */
export function getAssistantChats(
  token: string,
  query: { search: string; page: number },
  signal: AbortSignal,
): Promise<AssistantChatPage> {
  const params = new URLSearchParams({ page: String(query.page), limit: "20" });
  if (query.search) params.set("search", query.search);
  return request(token, `/sessions?${params}`, { signal });
}

export async function renameAssistantChat(token: string, chatId: string, title: string): Promise<void> {
  await request(token, `/sessions/${chatId}`, { method: "PATCH", body: JSON.stringify({ title }) });
}

export async function deleteAssistantChat(token: string, chatId: string): Promise<void> {
  await request(token, `/sessions/${chatId}`, { method: "DELETE" });
}

/** Runs the action on a card, the way the clicked option says. */
export function confirmAssistantAction(
  token: string,
  actionId: string,
  optionId: string,
): Promise<AssistantDecisionReply> {
  return request(token, `/actions/${actionId}/confirm`, {
    method: "POST",
    body: JSON.stringify({ option: optionId }),
  });
}

export function cancelAssistantAction(token: string, actionId: string): Promise<AssistantDecisionReply> {
  return request(token, `/actions/${actionId}/cancel`, { method: "POST" });
}

/**
 * Sends a filled-in form. Nothing is saved yet: the reply brings a card with
 * the changes, to approve like any other. Refused per box with a 422.
 */
export function submitAssistantForm(
  token: string,
  formId: string,
  body: AssistantFormSubmit,
): Promise<AssistantChatReply> {
  return request(token, `/forms/${formId}/submit`, { method: "POST", body: JSON.stringify(body) });
}

/** A form that was already sent or ran out comes back as it is, not as an error. */
export function cancelAssistantForm(token: string, formId: string): Promise<AssistantFormCancelReply> {
  return request(token, `/forms/${formId}/cancel`, { method: "POST" });
}

export async function sendAssistantFeedback(
  token: string,
  logId: string,
  helpful: boolean,
  note?: string,
): Promise<void> {
  await request(token, `/chat/${logId}/feedback`, {
    method: "POST",
    body: JSON.stringify({ helpful, ...(note ? { note } : {}) }),
  });
}
