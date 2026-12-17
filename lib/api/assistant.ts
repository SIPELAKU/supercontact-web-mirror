// lib/api/assistant.ts
//
// The SmartSales assistant: questions about the app, and contact actions the
// user approves on a card. The server picks and runs everything; this client
// only sends messages and the answer to a card. Nothing is written to a
// contact before confirmAssistantAction().

import { fetchWithTimeout } from "./api-client";

const API_BASE = `${process.env.NEXT_PUBLIC_API_URL}/assistant`;

// One message can take the server several AI calls, so longer than the default.
export const ASSISTANT_CHAT_TIMEOUT = 60000;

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
  value: string | null;
  // Update only: what the contact has now; null = empty.
  before: string | null;
}

// A choice under the card. The server writes the label and decides which show.
export interface AssistantActionOption {
  id: string;
  label: string;
  description?: string | null;
  // other: a text box; what is typed goes out as an ordinary message.
  kind: "confirm" | "cancel" | "other";
}

export interface AssistantAction {
  id: string;
  tool: "create_contact" | "update_contact";
  status: AssistantActionStatus;
  title: string;
  // Update only: the contact being changed.
  target?: AssistantContactLink | null;
  fields: AssistantActionField[];
  duplicate?: {
    reason: string;
    existing: AssistantContactLink;
    can_create_new: boolean;
    // What changes on the existing contact if the user picks "update".
    conflicts?: { field: string; label: string; existing: string | null; incoming: string | null }[];
  } | null;
  result?: { contact?: AssistantContactLink | null; merged?: boolean } | null;
  // Empty once the card is finished.
  options: AssistantActionOption[];
  expires_at: string;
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
  action?: AssistantAction | null;
  questions?: AssistantQuestions | null;
  // Answers only: what the user answered, as text for `history`.
  user_text?: string | null;
  // Earlier cards and questions the server cancelled for this reply.
  replaced_action_ids?: string[];
  log_id?: string | null;
  error_code?: string | null;
}

export interface AssistantDecisionReply {
  answer: string;
  action: AssistantAction;
}

export class AssistantApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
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
    throw new AssistantApiError(res.status, json?.error?.message || "Assistant request failed");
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

export async function sendAssistantFeedback(token: string, logId: string, helpful: boolean): Promise<void> {
  await request(token, `/chat/${logId}/feedback`, {
    method: "POST",
    body: JSON.stringify({ helpful }),
  });
}
