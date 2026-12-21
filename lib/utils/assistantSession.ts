// lib/utils/assistantSession.ts
//
// Keeps the chat on screen in step with the one the server stores: loads it
// once, ends it on "Mulai chat baru", and switches to an older one. A message
// waits for any of these, so it never lands in the wrong chat. No React, so it
// is tested on its own (assistantSession.test.ts).

import type { AssistantSession, AssistantSessionTurn } from "@/lib/api/assistant";

interface SessionCalls {
  load: (signal: AbortSignal) => Promise<AssistantSession>;
  open: (chatId: string, signal: AbortSignal) => Promise<AssistantSession>;
  show: (turns: AssistantSessionTurn[]) => void;
  end: () => Promise<void>;
  // Which stored chat is on screen now; null for a new one.
  changed: (chatId: string | null) => void;
}

export function createSessionSync({ load, open, show, end, changed }: SessionCalls) {
  let ready: Promise<unknown> = Promise.resolve();
  let loading: AbortController | null = null;
  let settled = false;
  let unended = false;
  let chatId: string | null = null;

  const setChat = (id: string | null) => {
    if (id === chatId) return;
    chatId = id;
    changed(id);
  };

  const endOld = async () => {
    try {
      await end();
      unended = false;
    } catch {
      // Tried again before the next message.
    }
  };

  return {
    /** Shows the stored chat, once. Returns how to cancel it. */
    restore(): () => void {
      if (settled) return () => {};
      const abort = new AbortController();
      loading = abort;
      ready = (async () => {
        try {
          const stored = await load(abort.signal);
          if (!abort.signal.aborted) {
            setChat(stored.session_id);
            show(stored.turns);
          }
        } catch {
          // The chat starts empty.
        }
        if (!abort.signal.aborted) settled = true;
      })();
      return () => abort.abort();
    },

    /** Ends the stored chat; one still being loaded is not shown any more. */
    startNew(): Promise<unknown> {
      loading?.abort();
      settled = true;
      unended = true;
      setChat(null);
      ready = ready.then(endOld);
      return ready;
    },

    /**
     * Shows an older chat in place of the one on screen. False when the user
     * picked something else meanwhile; rejects when it cannot be opened, and
     * then the chat on screen stays.
     */
    open(id: string): Promise<boolean> {
      loading?.abort();
      settled = true;
      const abort = new AbortController();
      loading = abort;
      const opening = ready.then(async () => {
        if (abort.signal.aborted) return false;
        try {
          const stored = await open(id, abort.signal);
          if (abort.signal.aborted) return false;
          unended = false;
          setChat(id);
          show(stored.turns);
          return true;
        } catch (error) {
          if (abort.signal.aborted) return false;
          // The server may have opened it all the same: a new chat on screen
          // must not go on in there.
          if (chatId === null) unended = true;
          throw error;
        }
      });
      ready = opening.catch(() => {});
      return opening;
    },

    /** Done when a message can go out; the chat it belongs to, null for a new one. */
    async beforeSend(): Promise<string | null> {
      await ready;
      if (unended) await endOld();
      return chatId;
    },

    /** The chat a reply came from: a new chat gets its id with the first one. */
    replied(id: string | null | undefined): void {
      if (id) setChat(id);
    },

    /** The stored chat on screen. */
    current: (): string | null => chatId,
  };
}
