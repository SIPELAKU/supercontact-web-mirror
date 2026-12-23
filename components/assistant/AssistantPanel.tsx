"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { EllipsisVertical, Menu, X } from "lucide-react";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { useAssistantSuggestions, type AssistantChat } from "@/lib/hooks/useAssistantChat";
import { cn } from "@/lib/utils";
import { FULL_SCREEN_WIDTH, type Point } from "@/lib/utils/assistantPosition";
import { AssistantComposer } from "./AssistantComposer";
import { AssistantMessages } from "./AssistantMessages";
import { ChatList } from "./ChatList";
import { RobotIcon } from "./icons";

const HEADER_BUTTON =
  "flex h-8 w-8 items-center justify-center rounded-[10px] transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/85";

// How long the chat list's closing animation runs (assistant-list-out).
const LIST_CLOSE_MS = 200;

interface AssistantPanelProps {
  chat: AssistantChat;
  path: string;
  closing: boolean;
  // null: the default corner.
  position: Point | null;
  // Any press in the panel, or in a dialog it opened.
  onPress: () => void;
  onClose: () => void;
}

export const AssistantPanel = ({ chat, path, closing, position, onPress, onClose }: AssistantPanelProps) => {
  const { suggestions, loading } = useAssistantSuggestions(path);
  const composer = useRef<HTMLTextAreaElement>(null);
  const [listOpen, setListOpen] = useState(false);
  const listButton = useRef<HTMLButtonElement>(null);

  // Stays rendered while it closes, for the animation.
  const [listRendered, setListRendered] = useState(false);
  useEffect(() => {
    if (listOpen) {
      setListRendered(true);
      return;
    }
    const timer = setTimeout(() => setListRendered(false), LIST_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [listOpen]);

  // The list had the focus: give it back, so the keyboard keeps its place.
  const closeList = () => {
    setListOpen(false);
    listButton.current?.focus({ preventScroll: true });
  };

  // On a phone the panel covers the page a link just opened.
  const closeIfFullScreen = () => {
    if (window.innerWidth <= FULL_SCREEN_WIDTH) onClose();
  };

  return (
    <div
      role="dialog"
      aria-label={text.name}
      tabIndex={-1}
      onPointerDownCapture={onPress}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          if (listOpen) closeList();
          else onClose();
        }
        // A card may have the keyboard; what the user types is still a message.
        else if (!listOpen && isTyping(event)) composer.current?.focus({ preventScroll: true });
      }}
      style={position ?? undefined}
      className={cn(
        "scrollbar-hover-zone fixed z-[46] flex h-[720px] max-h-[calc(100dvh-108px)] w-[440px] max-w-[calc(100vw-40px)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white outline-none",
        "shadow-[0_24px_64px_-16px_rgba(15,23,42,.34),0_8px_24px_-8px_rgba(15,23,42,.12)]",
        "max-[480px]:inset-0 max-[480px]:h-full max-[480px]:max-h-none max-[480px]:w-full max-[480px]:max-w-none max-[480px]:rounded-none max-[480px]:border-0",
        !position && "bottom-[88px] right-5",
        closing ? "assistant-panel-out pointer-events-none" : "assistant-panel-in",
      )}
    >
      <header className="flex items-center gap-2 bg-[#5479EE] py-3.5 pl-2.5 pr-3 text-white">
        <button
          ref={listButton}
          type="button"
          onClick={() => (listOpen ? closeList() : setListOpen(true))}
          aria-label={text.chats.title}
          title={text.chats.title}
          aria-expanded={listOpen}
          aria-controls={listOpen ? "assistant-chat-list" : undefined}
          className={cn(HEADER_BUTTON, "shrink-0")}
        >
          <Menu className="h-[18px] w-[18px]" aria-hidden />
        </button>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/35 bg-white/20 max-[400px]:hidden">
          <RobotIcon className="h-[22px] w-[22px]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[15.5px] font-bold leading-tight">{text.name}</span>
            <span className="shrink-0 rounded-full border border-white/40 bg-white/20 px-2 py-0.5 text-[10.5px] font-bold leading-tight">
              {text.botBadge}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/90">
            <span className="h-2 w-2 rounded-full bg-green-400 ring-2 ring-white/30" aria-hidden />
            {text.status}
          </p>
        </div>
        <div className="flex gap-0.5">
          <HeaderMenu
            onNewChat={() => {
              chat.newChat();
              setListOpen(false);
            }}
          />
          <button type="button" onClick={onClose} aria-label={text.close} title={text.close} className={HEADER_BUTTON}>
            <X className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* Another chat opened: it starts at its newest message, without sliding in. */}
        <AssistantMessages
          key={chat.openedCount}
          chat={chat}
          path={path}
          suggestions={suggestions}
          suggestionsLoading={loading}
          onNavigate={closeIfFullScreen}
        />
        <AssistantComposer
          input={composer}
          waiting={chat.waiting}
          onSend={(message) => void chat.send(message)}
          onStop={chat.stop}
        />
        {listRendered && <ChatList chat={chat} closing={!listOpen} onClose={closeList} />}
      </div>
    </div>
  );
};

/** A character that no field, button or card has used. */
function isTyping(event: KeyboardEvent<HTMLElement>): boolean {
  const inField = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
  const shortcut = event.ctrlKey || event.altKey || event.metaKey;
  return event.key.length === 1 && event.key !== " " && !shortcut && !inField && !event.defaultPrevented;
}

/** ⋮ in the header. Its only item starts a new chat. */
const HeaderMenu = ({ onNewChat }: { onNewChat: () => void }) => {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div
      ref={menu}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        // Closes the menu only, not the whole panel.
        event.stopPropagation();
        setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label={text.menu}
        title={text.menu}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={HEADER_BUTTON}
      >
        <EllipsisVertical className="h-[18px] w-[18px]" aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          className="assistant-rise absolute right-0 top-[38px] z-20 min-w-[170px] rounded-xl border border-gray-200 bg-white p-[5px] shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onNewChat();
            }}
            className="w-full rounded-lg px-2.5 py-2 text-left text-[13px] text-gray-900 hover:bg-gray-100 focus:outline-none focus-visible:bg-gray-100"
          >
            {text.newChat}
          </button>
        </div>
      )}
    </div>
  );
};
