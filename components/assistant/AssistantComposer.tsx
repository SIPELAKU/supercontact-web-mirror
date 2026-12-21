"use client";

import { useEffect, type RefObject } from "react";
import { SendHorizontal, Square } from "lucide-react";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { MAX_MESSAGE_LENGTH } from "@/lib/utils/assistantChat";
import { useUnsent } from "./unsent";

// About four lines; a longer message scrolls.
const MAX_HEIGHT = 96;

interface AssistantComposerProps {
  input: RefObject<HTMLTextAreaElement>;
  waiting: boolean;
  onSend: (message: string) => void;
  onStop: () => void;
}

/** The message box. While a reply is on its way, Send is a Stop button. */
export const AssistantComposer = ({ input, waiting, onSend, onStop }: AssistantComposerProps) => {
  const [draft, setDraft] = useUnsent("message", () => "");

  useEffect(() => input.current?.focus({ preventScroll: true }), [input]);

  // Grows with the text.
  useEffect(() => {
    const box = input.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, MAX_HEIGHT)}px`;
  }, [draft, input]);

  const send = () => {
    if (waiting || !draft.trim()) return;
    onSend(draft);
    setDraft("");
  };

  return (
    <div className="border-t border-gray-100 bg-white p-3">
      <div className="flex items-end gap-0.5 rounded-[22px] border border-gray-200 bg-white p-[5px] pl-2.5 transition focus-within:border-[#5479EE]/50 focus-within:ring-4 focus-within:ring-[#5479EE]/15">
        {/* 16px, so iOS does not zoom the page in on focus. */}
        <textarea
          ref={input}
          rows={1}
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={text.placeholder}
          aria-label={text.placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Enter also picks a word in an input method (IME): not a send.
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            send();
          }}
          className="min-w-0 flex-1 resize-none bg-transparent px-1 py-[7px] text-base leading-[1.35] text-gray-900 outline-none placeholder:text-gray-400"
        />
        <button
          type="button"
          onClick={waiting ? onStop : send}
          disabled={!waiting && !draft.trim()}
          aria-label={waiting ? text.stop : text.send}
          title={waiting ? text.stop : text.send}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5479EE] text-white transition enabled:hover:scale-105 enabled:active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE] focus-visible:ring-offset-2 disabled:opacity-50"
        >
          {waiting ? (
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden />
          ) : (
            <SendHorizontal className="h-[18px] w-[18px]" aria-hidden />
          )}
        </button>
      </div>
    </div>
  );
};
