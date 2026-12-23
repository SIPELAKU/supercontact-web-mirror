"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { AssistantApiError, type AssistantChatItem } from "@/lib/api/assistant";
import { ASSISTANT_TEXT } from "@/lib/constants/assistant";
import type { AssistantChat } from "@/lib/hooks/useAssistantChat";
import { useAssistantChatList } from "@/lib/hooks/useAssistantChatList";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { notify } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { createChatClicks, MAX_CHAT_TITLE, newTitle } from "@/lib/utils/assistantChatList";
import { ICON_BUTTON, OUTLINE_BUTTON, PRIMARY_BUTTON } from "./buttons";

const text = ASSISTANT_TEXT.chats;

interface ChatListProps {
  chat: AssistantChat;
  closing: boolean;
  onClose: () => void;
}

/** ☰: the user's chats over the conversation, to open, rename or delete one. */
export const ChatList = ({ chat, closing, onClose }: ChatListProps) => {
  const [typed, setTyped] = useState("");
  const search = useDebounce(typed.trim());
  const list = useAssistantChatList(search);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AssistantChatItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const box = useRef<HTMLDivElement>(null);
  const focusBox = () => box.current?.focus({ preventScroll: true });
  useEffect(() => box.current?.focus({ preventScroll: true }), []);

  // The next page, once the end of the list comes into view.
  const end = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = list;
  const loadMore = hasNextPage && !isFetching && !isFetchNextPageError;
  useEffect(() => {
    if (!loadMore || !end.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void fetchNextPage();
    });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [loadMore, fetchNextPage]);

  const open = async (id: string) => {
    try {
      if (await chat.openChat(id)) onClose();
    } catch (error) {
      const gone = error instanceof AssistantApiError && error.status === 404;
      notify.error(gone ? text.gone : text.openFailed);
      if (gone) list.remove(id);
    }
  };

  const [clicks] = useState(createChatClicks);
  useEffect(() => clicks.cancel, [clicks]);

  const stopEditing = () => {
    setEditing(null);
    focusBox();
  };

  const rename = async (item: AssistantChatItem, name: string) => {
    stopEditing();
    const title = newTitle(name, item.title);
    if (!title) return;
    try {
      await list.rename(item.id, title, item.title);
    } catch {
      notify.error(text.renameFailed);
    }
  };

  const closeDelete = () => {
    if (deleteBusy) return;
    setDeleting(null);
    focusBox();
  };

  const remove = async () => {
    if (!deleting || deleteBusy) return;
    setDeleteBusy(true);
    try {
      await chat.deleteChat(deleting.id);
      list.remove(deleting.id);
      setDeleting(null);
      focusBox();
    } catch {
      notify.error(text.deleteFailed);
    } finally {
      setDeleteBusy(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // The panel would close, or move the typing to the message box.
    event.stopPropagation();
    if (event.key !== "Escape") return;
    if (deleting) closeDelete();
    else if (editing) stopEditing();
    else onClose();
  };

  return (
    <div className={cn("absolute inset-0 z-10", closing && "pointer-events-none")} onKeyDown={onKeyDown}>
      <div
        className={cn("absolute inset-0 bg-gray-500/10 backdrop-blur-[3px]", closing ? "assistant-fade-out" : "assistant-fade-in")}
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={box}
        id="assistant-chat-list"
        role="region"
        aria-label={text.title}
        tabIndex={-1}
        className={cn(
          "relative flex h-full w-[310px] max-w-[85%] flex-col border-r border-gray-200 bg-white text-[13px] text-gray-900 shadow-lg outline-none",
          closing ? "assistant-list-out" : "assistant-list-in",
        )}
      >
        <div className="space-y-2 p-3">
          <button
            type="button"
            onClick={() => {
              clicks.cancel();
              chat.newChat();
              onClose();
            }}
            className={cn(PRIMARY_BUTTON, "w-full")}
          >
            <Plus className="h-4 w-4" aria-hidden />
            {ASSISTANT_TEXT.newChat}
          </button>
          <div className="flex items-center gap-2 rounded-[10px] border border-gray-200 px-2.5 focus-within:border-[#5479EE]/50 focus-within:ring-2 focus-within:ring-[#5479EE]/15">
            <Search className="h-4 w-4 shrink-0 text-gray-400" aria-hidden />
            {/* 16px, so iOS does not zoom the page in on focus. */}
            <input
              type="search"
              value={typed}
              maxLength={MAX_CHAT_TITLE}
              placeholder={text.search}
              aria-label={text.search}
              onChange={(event) => setTyped(event.target.value)}
              className="min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="scrollbar-on-hover min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3" aria-busy={isFetching}>
          {list.isPending ? (
            <Waiting />
          ) : list.isError && list.chats.length === 0 ? (
            <Failed onRetry={() => void list.refetch()} />
          ) : list.chats.length === 0 ? (
            <p className="px-2 py-6 text-center text-gray-500">{search ? text.noMatch : text.empty}</p>
          ) : (
            <ul className="space-y-0.5">
              {list.chats.map((item) =>
                editing === item.id ? (
                  <RenameRow
                    key={item.id}
                    title={item.title ?? ""}
                    onSave={(name) => void rename(item, name)}
                    onCancel={stopEditing}
                  />
                ) : (
                  <ChatRow
                    key={item.id}
                    title={item.title || text.untitled}
                    current={item.id === chat.chatId}
                    opening={item.id === chat.openingId}
                    onClick={(count) => clicks.click(count, () => void open(item.id), () => setEditing(item.id))}
                    onRename={() => {
                      clicks.cancel();
                      setEditing(item.id);
                    }}
                    onDelete={() => {
                      clicks.cancel();
                      setDeleting(item);
                    }}
                  />
                ),
              )}
            </ul>
          )}
          {isFetchingNextPage && <Waiting />}
          {isFetchNextPageError && !isFetchingNextPage && <Failed onRetry={() => void fetchNextPage()} />}
          <div ref={end} className="h-px" aria-hidden />
        </div>
      </div>

      <ConfirmationPopup
        isOpen={deleting !== null}
        onClose={closeDelete}
        onConfirm={() => void remove()}
        title={text.deleteTitle}
        description={text.deleteText}
        confirmText={text.deleteYes}
        cancelText={text.cancel}
        isLoading={deleteBusy}
      />
    </div>
  );
};

interface ChatRowProps {
  title: string;
  current: boolean;
  opening: boolean;
  // How many clicks in a row; 0 for the keyboard.
  onClick: (count: number) => void;
  onRename: () => void;
  onDelete: () => void;
}

const ChatRow = ({ title, current, opening, onClick, onRename, onDelete }: ChatRowProps) => (
  <li
    className={cn(
      "group flex items-center rounded-lg pr-1 transition-colors",
      current ? "bg-[#5479EE]/15 font-semibold" : "hover:bg-gray-100",
    )}
  >
    <button
      type="button"
      onClick={(event) => onClick(event.detail)}
      title={title}
      aria-current={current || undefined}
      className="min-w-0 flex-1 select-none truncate rounded-lg px-2.5 py-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5479EE]"
    >
      {title}
    </button>
    {opening ? (
      <Loader2 className="mx-1.5 h-4 w-4 shrink-0 animate-spin text-gray-400" aria-label={text.loading} />
    ) : (
      // Always there on a touch screen, which has no hover.
      <span className="flex shrink-0 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
        <button
          type="button"
          onClick={onRename}
          aria-label={`${text.rename}: ${title}`}
          title={text.rename}
          className={ICON_BUTTON}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`${text.delete}: ${title}`}
          title={text.delete}
          className={ICON_BUTTON}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
        </button>
      </span>
    )}
  </li>
);

interface RenameRowProps {
  title: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}

const RenameRow = ({ title, onSave, onCancel }: RenameRowProps) => {
  const [name, setName] = useState(title);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.select(), []);

  return (
    <li className="flex items-center rounded-lg bg-gray-100 pr-1">
      <input
        ref={input}
        value={name}
        maxLength={MAX_CHAT_TITLE}
        aria-label={text.rename}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          // Enter also picks a word in an input method (IME): not a save.
          if (event.key === "Enter" && !event.nativeEvent.isComposing) onSave(name);
        }}
        className="min-w-0 flex-1 rounded-lg bg-transparent px-2.5 py-1.5 text-base outline-none ring-inset focus:ring-2 focus:ring-[#5479EE]"
      />
      <button type="button" onClick={() => onSave(name)} aria-label={text.save} title={text.save} className={ICON_BUTTON}>
        <Check className="h-4 w-4" aria-hidden />
      </button>
      <button type="button" onClick={onCancel} aria-label={text.cancel} title={text.cancel} className={ICON_BUTTON}>
        <X className="h-4 w-4" aria-hidden />
      </button>
    </li>
  );
};

const Waiting = () => (
  <p role="status" className="flex items-center justify-center gap-2 py-6 text-gray-500">
    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
    {text.loading}
  </p>
);

const Failed = ({ onRetry }: { onRetry: () => void }) => (
  <div role="alert" className="space-y-2 px-2 py-6 text-center text-gray-500">
    <p>{text.failed}</p>
    <button type="button" onClick={onRetry} className={OUTLINE_BUTTON}>
      {ASSISTANT_TEXT.retry}
    </button>
  </div>
);
