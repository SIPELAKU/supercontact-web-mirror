"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { isFeatureHidden } from "@/lib/config/featureFlags";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { useAssistantChat, useAssistantSuggestions } from "@/lib/hooks/useAssistantChat";
import { useAssistantPanel } from "@/lib/store/assistantPanel";
import { countNewReplies } from "@/lib/utils/assistantChat";
import { assistantOutsideClick } from "@/lib/utils/assistantOutsideClick";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { RobotIcon } from "./icons";
import { TrashZone } from "./TrashZone";
import { UnsentContext } from "./unsent";
import { useLauncherPosition } from "./useLauncherPosition";

// Loaded on the first click, so pages do not get heavier for a chat nobody opened.
const AssistantPanel = dynamic(() => import("./AssistantPanel").then((m) => m.AssistantPanel), { ssr: false });

// How long the panel's closing animation runs (assistant-panel-out).
const CLOSE_MS = 160;

// Over the trash the button is pulled to its X.
const IN_TRASH = { left: "calc(50% - 28px)", top: "calc(100% - 66px)" };

/**
 * The SmartSales Assistant: a chat button on every app page. Mounted once in
 * AuthenticatedLayout, so the conversation survives moving between pages. It
 * only looks like the web widget; it shares none of its settings or APIs.
 */
export const AssistantWidget = () => (isFeatureHidden("aiAssistant") ? null : <Assistant />);

const Assistant = () => {
  const pathname = usePathname() ?? "/";
  const chat = useAssistantChat(pathname);
  // Asked for with the page, so they are there when the panel opens.
  useAssistantSuggestions(pathname);
  const open = useAssistantPanel((state) => state.open);
  const setOpen = useAssistantPanel((state) => state.setOpen);
  const hidden = useAssistantPanel((state) => state.hidden);
  const setHidden = useAssistantPanel((state) => state.setHidden);
  const setUnread = useAssistantPanel((state) => state.setUnread);
  // Stays rendered while it closes, for the animation.
  const [rendered, setRendered] = useState(open);
  const { launcher, panel, dragging, overTrash, wasDragged, handlers } = useLauncherPosition(() => {
    setHidden(true);
    setOpen(false);
    // At once: the place it would close at went with the button.
    setRendered(false);
  });
  const button = useRef<HTMLButtonElement>(null);

  // The panel had the focus: give it back, so the keyboard keeps its place.
  const close = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  // A click anywhere else closes it too, and still does its own work there: the
  // focus stays with what was clicked.
  useEffect(() => {
    if (!open) return;
    const handleClick = (event: MouseEvent) => {
      if (assistantOutsideClick.click(event.detail)) setOpen(false);
    };
    window.addEventListener("pointerdown", assistantOutsideClick.press, true);
    window.addEventListener("click", handleClick, true);
    return () => {
      window.removeEventListener("pointerdown", assistantOutsideClick.press, true);
      window.removeEventListener("click", handleClick, true);
    };
  }, [open, setOpen]);

  const [unsent] = useState(() => new Map<string, unknown>());

  useEffect(() => {
    if (open) {
      setRendered(true);
      return;
    }
    const timer = setTimeout(() => setRendered(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  // Replies that came in while the panel was closed.
  const replies = countNewReplies(chat.messages);
  const [seenReplies, setSeenReplies] = useState(0);
  useEffect(() => {
    if (open || replies === 0) setSeenReplies(replies);
  }, [open, replies]);
  const unread = open ? 0 : Math.max(0, replies - seenReplies);
  useEffect(() => setUnread(unread), [unread, setUnread]);

  const label = open ? text.close : unread > 0 ? formatText(text.openUnread, { count: unread }) : text.open;

  return (
    <>
      {rendered && (
        <UnsentContext.Provider value={unsent}>
          <AssistantPanel
            chat={chat}
            path={pathname}
            closing={!open}
            position={panel}
            onPress={assistantOutsideClick.pressInside}
            onClose={close}
          />
        </UnsentContext.Provider>
      )}

      <TrashZone shown={dragging} active={overTrash} taken={hidden} />

      {/* Above the page and the sidebar (z-40), below every dialog (z-50 and up). */}
      {!hidden && (
        <button
          ref={button}
          type="button"
          aria-label={label}
          title={label}
          aria-expanded={open}
          onPointerDownCapture={assistantOutsideClick.pressInside}
          onClick={() => {
            if (!wasDragged()) setOpen(!open);
          }}
          {...handlers}
          style={overTrash ? IN_TRASH : launcher ? { left: launcher.left, top: launcher.top } : undefined}
          // No scaling on hover: at 125% zoom it nudges the icon a pixel sideways.
          className={cn(
            "fixed z-[45] flex h-14 w-14 touch-none items-center justify-center rounded-full bg-[#5479EE] text-white",
            "shadow-[0_10px_26px_-6px_rgba(84,121,238,.45),0_2px_6px_rgba(15,23,42,.16),inset_0_1px_0_rgba(255,255,255,.28)]",
            "focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#5479EE]/40 focus-visible:ring-offset-2",
            !launcher && "bottom-5 right-5",
            overTrash && "scale-[.35] opacity-0 transition-[left,top,scale,opacity] duration-300 ease-in motion-reduce:transition-none",
            dragging && !overTrash && "transition-[scale,opacity] duration-200 ease-out motion-reduce:transition-none",
            dragging ? "cursor-grabbing" : "cursor-pointer transition-[left,top,background-color] duration-200 ease-out hover:bg-[#4368d9] motion-reduce:transition-none",
          )}
        >
          {!open && <span className="assistant-halo absolute inset-0 -z-10 rounded-full bg-[#5479EE]" aria-hidden />}
          <RobotIcon className={cn("absolute h-7 w-7 transition duration-200", open && "rotate-90 scale-50 opacity-0")} />
          <ChevronDown
            className={cn("absolute h-7 w-7 transition duration-200", !open && "-rotate-90 scale-50 opacity-0")}
            aria-hidden
          />
          {unread > 0 && (
            <span
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold ring-2 ring-white"
              aria-hidden
            >
              {unread}
            </span>
          )}
        </button>
      )}
    </>
  );
};
