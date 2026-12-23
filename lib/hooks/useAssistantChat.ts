// lib/hooks/useAssistantChat.ts
"use client";

// The assistant's conversation: sending, stopping, answering a card, and
// sending or cancelling an edit form.
// Mounted once for the whole app (AssistantWidget), so moving between pages
// keeps the chat; after a reload or a new login it comes back from the server.
// What each step does to the messages is in lib/utils/assistantChat.ts.

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AssistantApiError,
  cancelAssistantAction,
  cancelAssistantForm,
  confirmAssistantAction,
  deleteAssistantChat,
  getAssistantSession,
  getAssistantSuggestions,
  openAssistantChat,
  sendAssistantFeedback,
  sendAssistantMessage,
  startNewAssistantSession,
  submitAssistantForm,
  type AssistantActionOption,
  type AssistantAnswers,
  type AssistantRecordLink,
  type AssistantSuggestion,
} from "@/lib/api/assistant";
import { ASSISTANT_LANGUAGE } from "@/lib/constants/assistant";
import { useAuth } from "@/lib/context/AuthContext";
import { useContactChanges } from "@/lib/store/contactChanges";
import {
  addReply,
  addUserMessage,
  applyDecision,
  applyFormCancel,
  applyFormSubmit,
  buildHistory,
  canVote,
  closeNote,
  MAX_MESSAGE_LENGTH,
  patchCard,
  patchEditForm,
  refuseAnswers,
  removeForRetry,
  retryMessage,
  setUserState,
  setVote,
  showStoredChat,
  skipQuestions,
  SUGGESTIONS_TO_LOAD,
  type AssistantMessage,
  type AssistantReplyMessage,
  type NewUserMessage,
  type SendFailure,
  type SuggestionRef,
} from "@/lib/utils/assistantChat";
import {
  canSend,
  formPayload,
  formRefusal,
  pickRecord,
  typeValue,
  type EditFormState,
} from "@/lib/utils/assistantForm";
import { SALES_RELOADS } from "@/lib/utils/assistantSalesReload";
import { createSessionSync } from "@/lib/utils/assistantSession";

function sendFailure(error: unknown): SendFailure {
  if (error instanceof AssistantApiError && error.status === 401) return "session";
  return error instanceof Error && error.message === "Request timeout" ? "timeout" : "generic";
}

// What to load again once a card saved a record of this kind: its pages, and
// the pickers that keep a list of it. Another kind of record is one more line.
const RELOAD_AFTER_SAVE: Record<string, { queryKeys: string[]; markChanged?: (id: string) => void }> = {
  contact: {
    queryKeys: ["contacts", "all-contacts"],
    markChanged: (id) => useContactChanges.getState().markContactChanged(id),
  },
  ...SALES_RELOADS,
};

/** A refused request as the form understands it: the HTTP status and details. */
function refusalOf(error: unknown): [number | null, unknown] {
  return error instanceof AssistantApiError ? [error.status, error.details] : [null, null];
}

export function useAssistantChat(path: string) {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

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

  // The stored chat on screen, the one being opened, and how many were opened.
  const [chatId, setChatId] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [openedCount, setOpenedCount] = useState(0);
  // The messages an opened chat takes the place of.
  const left = useRef<ReadonlySet<string>>(new Set());

  const latestToken = useRef(token);
  latestToken.current = token;
  const [session] = useState(() =>
    createSessionSync({
      load: async (signal) => getAssistantSession(await latestToken.current(), signal),
      open: async (id, signal) => openAssistantChat(await latestToken.current(), id, signal),
      show: (turns) => update((list) => showStoredChat(list, turns, left.current, newId)),
      changed: setChatId,
      end: async () => {
        try {
          await startNewAssistantSession(await latestToken.current());
        } catch (error) {
          // An API without sessions has nothing to end.
          if (!(error instanceof AssistantApiError && error.status === 404)) throw error;
        }
      },
    }),
  );
  useEffect(() => session.restore(), [session]);

  // One at a time: a message, or the answers to a question box.
  const submit = async (message: NewUserMessage) => {
    if (current.current) return;
    const { text, suggestion, answers } = message;
    const id = newId();
    const abort = new AbortController();
    current.current = { id, abort };
    update((list) => addUserMessage(list, id, message));
    setWaiting(true);
    try {
      const session_id = await session.beforeSend();
      if (abort.signal.aborted) return;
      const history = buildHistory(latest.current);
      const reply = await sendAssistantMessage(
        await token(),
        {
          path,
          locale: ASSISTANT_LANGUAGE,
          history,
          session_id,
          ...(answers ? { answers } : { message: text, suggestion }),
        },
        abort.signal,
      );
      if (abort.signal.aborted) return;
      session.replied(reply.session_id);
      update((list) => addReply(list, id, reply, newId(), Date.now(), path));
    } catch (error) {
      if (abort.signal.aborted) return;
      // This chat was deleted on another tab or device: "Coba lagi" starts a new one.
      if (!answers && error instanceof AssistantApiError && error.status === 404) void session.startNew();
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
    void session.startNew();
  };

  /** True once the chat is on screen; false when another was picked meanwhile. */
  const openChat = async (id: string): Promise<boolean> => {
    if (id === session.current() && !openingId) return true;
    stop();
    left.current = new Set(latest.current.map((message) => message.id));
    setOpeningId(id);
    try {
      const opened = await session.open(id);
      if (opened) setOpenedCount((count) => count + 1);
      return opened;
    } finally {
      setOpeningId((opening) => (opening === id ? null : opening));
    }
  };

  const deleteChat = async (id: string) => {
    try {
      await deleteAssistantChat(await token(), id);
    } catch (error) {
      // Already deleted on another tab or device.
      if (!(error instanceof AssistantApiError && error.status === 404)) throw error;
    }
    if (id === session.current()) newChat();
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
      if (reply.action.status === "done") reloadSaved(reply.action.result?.record);
    } catch (error) {
      // 422: the card moved on without this device knowing (a lost reply), so
      // what it offers here cannot work any more.
      const gone = error instanceof AssistantApiError && [404, 422].includes(error.status);
      update((list) => patchCard(list, messageId, { busy: null, gone, requestFailed: !gone }));
    }
  };

  const reloadSaved = (record: AssistantRecordLink | null | undefined) => {
    const reload = record && RELOAD_AFTER_SAVE[record.entity];
    if (!reload) return;
    reload.markChanged?.(record.id);
    reload.queryKeys.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
  };

  // ---- Edit form: what is typed stays here, so closing the panel loses nothing.

  const formOf = (messageId: string) =>
    (latest.current.find((item) => item.id === messageId) as AssistantReplyMessage | undefined)?.editForm;
  const changeForm = (messageId: string, change: (state: EditFormState) => EditFormState) =>
    update((list) => patchEditForm(list, messageId, change));

  const typeInForm = (messageId: string, key: string, value: string) =>
    changeForm(messageId, (state) => typeValue(state, key, value));

  const pickFormRecord = (messageId: string, recordId: string) =>
    changeForm(messageId, (state) => pickRecord(state, recordId));

  // Lanjut. Nothing is saved yet: the reply brings the card to approve.
  const submitForm = async (messageId: string) => {
    const state = formOf(messageId);
    // A message on its way closes the form on the server.
    if (!state || state.busy || current.current || !canSend(state)) return;
    changeForm(messageId, (form) => ({ ...form, busy: "submit", notice: null }));
    try {
      const reply = await submitAssistantForm(await token(), state.form.id, {
        record_id: state.recordId,
        values: formPayload(state),
        path,
      });
      update((list) => applyFormSubmit(list, messageId, reply, newId(), newId(), Date.now()));
    } catch (error) {
      changeForm(messageId, (form) => formRefusal(form, ...refusalOf(error)));
    }
  };

  const cancelForm = async (messageId: string) => {
    const state = formOf(messageId);
    if (!state || state.busy) return;
    changeForm(messageId, (form) => ({ ...form, busy: "cancel", notice: null }));
    try {
      const reply = await cancelAssistantForm(await token(), state.form.id);
      update((list) => applyFormCancel(list, messageId, reply, newId()));
    } catch (error) {
      changeForm(messageId, (form) => formRefusal(form, ...refusalOf(error)));
    }
  };

  const vote = async (messageId: string, helpful: boolean) => {
    const message = latest.current.find((item) => item.id === messageId);
    if (!canVote(message) || !message.logId) return;
    update((list) => setVote(list, messageId, helpful));
    try {
      await sendAssistantFeedback(await token(), message.logId, helpful);
    } catch {
      // Not saved: the user can vote again.
      update((list) => setVote(list, messageId, null));
    }
  };

  /** What was wrong with a 👎 answer. False: not saved, the box stays open. */
  const sendNote = async (messageId: string, typed: string): Promise<boolean> => {
    const message = latest.current.find((item) => item.id === messageId);
    const note = typed.trim();
    if (message?.role !== "assistant" || !message.logId || !note) return false;
    try {
      await sendAssistantFeedback(await token(), message.logId, false, note);
    } catch {
      return false;
    }
    update((list) => closeNote(list, messageId));
    return true;
  };

  const skipNote = (messageId: string) => update((list) => closeNote(list, messageId));

  useEffect(() => () => current.current?.abort.abort(), []);

  return {
    messages,
    waiting,
    send,
    sendFromCard,
    answer,
    skip,
    stop,
    retry,
    newChat,
    chatId,
    openingId,
    openedCount,
    openChat,
    deleteChat,
    decide,
    vote,
    sendNote,
    skipNote,
    typeInForm,
    pickFormRecord,
    submitForm,
    cancelForm,
  };
}

export type AssistantChat = ReturnType<typeof useAssistantChat>;

const NO_SUGGESTIONS: AssistantSuggestion[] = [];

/** Questions for the page being viewed; none on an error. */
export function useAssistantSuggestions(path: string): { suggestions: AssistantSuggestion[]; loading: boolean } {
  const { getToken } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["assistant-suggestions", path],
    queryFn: async () => {
      const token = await getToken();
      // An empty list would be kept for five minutes.
      if (!token) throw new Error("Not signed in");
      return getAssistantSuggestions(token, { path, locale: ASSISTANT_LANGUAGE, limit: SUGGESTIONS_TO_LOAD });
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  return { suggestions: data ?? NO_SUGGESTIONS, loading: isLoading };
}
