// lib/hooks/useAssistantChat.ts
"use client";

// The assistant's conversation: sending, stopping, and answering a card.
// Mounted once for the whole app (AssistantWidget), so moving between pages
// keeps the chat; a reload or logout clears it. What each step does to the
// messages is in lib/utils/assistantChat.ts.

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AssistantApiError,
  cancelAssistantAction,
  confirmAssistantAction,
  getAssistantSuggestions,
  sendAssistantFeedback,
  sendAssistantMessage,
  type AssistantActionOption,
  type AssistantAnswers,
  type AssistantSuggestion,
} from "@/lib/api/assistant";
import { ASSISTANT_LANGUAGE } from "@/lib/constants/assistant";
import { useAuth } from "@/lib/context/AuthContext";
import { useContactChanges } from "@/lib/store/contactChanges";
import {
  addReply,
  addUserMessage,
  applyDecision,
  buildHistory,
  MAX_MESSAGE_LENGTH,
  patchCard,
  refuseAnswers,
  removeForRetry,
  retryMessage,
  setUserState,
  setVote,
  skipQuestions,
  type AssistantMessage,
  type AssistantReplyMessage,
  type NewUserMessage,
  type SendFailure,
  type SuggestionRef,
} from "@/lib/utils/assistantChat";

function sendFailure(error: unknown): SendFailure {
  if (error instanceof AssistantApiError && error.status === 401) return "session";
  return error instanceof Error && error.message === "Request timeout" ? "timeout" : "generic";
}

export function useAssistantChat(path: string) {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const markContactChanged = useContactChanges((state) => state.markContactChanged);

  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [waiting, setWaiting] = useState(false);
  // The newest messages, for callbacks that run after an await.
  const latest = useRef(messages);
  // The message being answered, and how to cancel it.
  const current = useRef<{ id: string; abort: AbortController } | null>(null);
  const lastId = useRef(0);
  const newId = () => `m${++lastId.current}`;

  const update = useCallback((change: (messages: AssistantMessage[]) => AssistantMessage[]) => {
    latest.current = change(latest.current);
    setMessages(latest.current);
  }, []);

  const token = useCallback(async () => {
    const value = await getToken();
    if (!value) throw new AssistantApiError(401, "No authentication token");
    return value;
  }, [getToken]);

  // One at a time: a message, or the answers to a question box.
  const submit = async (message: NewUserMessage) => {
    if (current.current) return;
    const { text, suggestion, answers } = message;
    const id = newId();
    const abort = new AbortController();
    const history = buildHistory(latest.current);
    current.current = { id, abort };
    update((list) => addUserMessage(list, id, message));
    setWaiting(true);
    try {
      const reply = await sendAssistantMessage(
        await token(),
        { path, locale: ASSISTANT_LANGUAGE, history, ...(answers ? { answers } : { message: text, suggestion }) },
        abort.signal,
      );
      if (abort.signal.aborted) return;
      update((list) => addReply(list, id, reply, newId(), Date.now()));
    } catch (error) {
      if (abort.signal.aborted) return;
      const refused = answers && error instanceof AssistantApiError && [404, 409].includes(error.status);
      update((list) => (refused ? refuseAnswers(list, id) : setUserState(list, id, "failed", sendFailure(error))));
    } finally {
      // Stopped: a newer message may already be on its way.
      if (current.current?.abort === abort) {
        current.current = null;
        setWaiting(false);
      }
    }
  };

  const send = async (text: string, suggestion: SuggestionRef | null = null) => {
    const message = text.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (message) await submit({ text: message, suggestion });
  };

  // "Lainnya" on a card: an ordinary message. The card is locked until the
  // reply, which usually brings a corrected one in its place.
  const sendFromCard = async (messageId: string, optionId: string, text: string) => {
    if (current.current) return;
    update((list) => patchCard(list, messageId, { busy: optionId, requestFailed: false }));
    await send(text);
    update((list) => patchCard(list, messageId, { busy: null }));
  };

  const answer = (answers: AssistantAnswers) => submit({ text: "", suggestion: null, answers });

  const skip = (messageId: string) => update((list) => skipQuestions(list, messageId));

  const cancelRequest = () => {
    const request = current.current;
    current.current = null;
    setWaiting(false);
    request?.abort.abort();
    return request;
  };

  const stop = () => {
    const request = cancelRequest();
    if (request) update((list) => setUserState(list, request.id, "stopped"));
  };

  const retry = (userMessageId: string) => {
    const message = latest.current.find((item) => item.id === userMessageId);
    if (message?.role !== "user" || current.current) return;
    update((list) => removeForRetry(list, userMessageId));
    void submit(retryMessage(message));
  };

  const newChat = () => {
    cancelRequest();
    update(() => []);
  };

  const decide = async (messageId: string, option: AssistantActionOption) => {
    const card = (latest.current.find((item) => item.id === messageId) as AssistantReplyMessage | undefined)?.card;
    if (!card || card.busy) return;
    const actionId = card.action.id;
    update((list) => patchCard(list, messageId, { busy: option.id, requestFailed: false }));
    try {
      const reply =
        option.kind === "cancel"
          ? await cancelAssistantAction(await token(), actionId)
          : await confirmAssistantAction(await token(), actionId, option.id);
      update((list) => applyDecision(list, messageId, reply, newId()));
      if (reply.action.status === "done") {
        // The contact pages, and the contact pickers that cache their list.
        markContactChanged(reply.action.result?.contact?.id ?? reply.action.target?.id ?? null);
        queryClient.invalidateQueries({ queryKey: ["contacts"] });
        queryClient.invalidateQueries({ queryKey: ["all-contacts"] });
      }
    } catch (error) {
      // 422: the card moved on without this device knowing (a lost reply), so
      // what it offers here cannot work any more.
      const gone = error instanceof AssistantApiError && [404, 422].includes(error.status);
      update((list) => patchCard(list, messageId, { busy: null, gone, requestFailed: !gone }));
    }
  };

  const vote = async (messageId: string, helpful: boolean) => {
    const message = latest.current.find((item) => item.id === messageId);
    if (message?.role !== "assistant" || !message.logId || message.vote === helpful) return;
    const before = message.vote;
    update((list) => setVote(list, messageId, helpful));
    try {
      await sendAssistantFeedback(await token(), message.logId, helpful);
    } catch {
      // Not saved: show what the server still has.
      update((list) => setVote(list, messageId, before));
    }
  };

  useEffect(() => () => current.current?.abort.abort(), []);

  return { messages, waiting, send, sendFromCard, answer, skip, stop, retry, newChat, decide, vote };
}

export type AssistantChat = ReturnType<typeof useAssistantChat>;

/** Questions for the page being viewed; nothing while loading or on an error. */
export function useAssistantSuggestions(path: string, enabled: boolean): AssistantSuggestion[] {
  const { getToken } = useAuth();
  const { data } = useQuery({
    queryKey: ["assistant-suggestions", path],
    queryFn: async () => {
      const token = await getToken();
      return token ? getAssistantSuggestions(token, { path, locale: ASSISTANT_LANGUAGE }) : [];
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return data ?? [];
}
