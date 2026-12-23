"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { MAX_NOTE_LENGTH } from "@/lib/utils/assistantChat";
import { OUTLINE_BUTTON, PRIMARY_BUTTON } from "./buttons";
import { useUnsent } from "./unsent";

const MAX_HEIGHT = 160;

interface FeedbackNoteProps {
  messageId: string;
  onSend: (note: string) => Promise<boolean>;
  onSkip: () => void;
}

/** After a 👎: what was wrong, if the user wants to say. The 👎 is already saved. */
export const FeedbackNote = ({ messageId, onSend, onSkip }: FeedbackNoteProps) => {
  const [note, setNote] = useUnsent(`note:${messageId}`, () => "");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  // Only right after the click on 👎, not when the panel is opened again.
  useEffect(() => {
    if (box.current?.closest("[role=log]")?.contains(document.activeElement)) area.current?.focus();
  }, []);

  // Grows with the text, up to a point; then it scrolls.
  useLayoutEffect(() => {
    const element = area.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight + 2, MAX_HEIGHT)}px`;
  }, [note]);

  // This box goes away: leave the keyboard in the chat panel.
  const keepFocus = () =>
    box.current?.closest<HTMLElement>("[role=dialog]")?.focus({ preventScroll: true });

  const submit = async () => {
    if (sending || !note.trim()) return;
    setSending(true);
    setFailed(false);
    keepFocus();
    if (await onSend(note)) return;
    setSending(false);
    setFailed(true);
  };

  const skip = () => {
    keepFocus();
    onSkip();
  };

  return (
    <div ref={box} className="ml-8 space-y-3 rounded-[14px] border border-gray-200 bg-white p-4 shadow-sm">
      <label className="block text-[13px] font-semibold text-gray-900">
        <span className="mb-2.5 block">{text.feedbackNote.label}</span>
        <textarea
          ref={area}
          value={note}
          rows={2}
          maxLength={MAX_NOTE_LENGTH}
          placeholder={text.feedbackNote.placeholder}
          readOnly={sending}
          onChange={(event) => setNote(event.target.value)}
          className="block w-full resize-none overflow-y-auto rounded-[10px] border border-gray-200 bg-white px-3.5 py-2.5 text-base font-normal leading-snug text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#5479EE]/50 focus:ring-4 focus:ring-[#5479EE]/15"
        />
      </label>
      {failed && (
        <p role="alert" className="text-[11.5px] text-red-600">
          {text.feedbackNote.failed}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={skip} disabled={sending} className={OUTLINE_BUTTON}>
          {text.feedbackNote.skip}
        </button>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={sending || !note.trim()}
          className={PRIMARY_BUTTON}
        >
          {text.feedbackNote.send}
        </button>
      </div>
    </div>
  );
};
