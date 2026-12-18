import { forwardRef } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { cn } from "@/lib/utils";
import { ICON_BUTTON } from "./buttons";

// What the question box and the confirmation card share: numbered choices to
// click, and afterwards the ones that were picked.

/** A radio dot, or a check box when more than one answer is allowed. */
const ChoiceMark = ({ picked, multiple }: { picked: boolean; multiple: boolean }) => (
  <span
    className={cn(
      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-[1.5px]",
      multiple ? "rounded" : "rounded-full",
      picked ? "border-[#5479EE]" : "border-gray-400",
      picked && multiple && "bg-[#5479EE] text-white",
    )}
    aria-hidden
  >
    {picked && (multiple ? <Check className="h-3 w-3" /> : <span className="h-2 w-2 rounded-full bg-[#5479EE]" />)}
  </span>
);

const ChoiceText = ({ label, description }: { label: string; description?: string | null }) => (
  <span className="min-w-0 flex-1 break-words">
    <span className="block font-semibold">{label}</span>
    {description && <span className="block text-xs text-gray-500">{description}</span>}
  </span>
);

interface ChoiceProps {
  // Its key on the keyboard. Missing where the keys go into text boxes.
  number?: number;
  label: string;
  description?: string | null;
  // Missing: a click acts at once, so it is a plain button.
  role?: "radio" | "checkbox";
  picked?: boolean;
  // Stands out without being picked.
  primary?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onPick: () => void;
}

export const Choice = ({
  number,
  label,
  description,
  role,
  picked = false,
  primary = false,
  busy = false,
  disabled = false,
  onPick,
}: ChoiceProps) => (
  <button
    type="button"
    role={role}
    aria-checked={role && picked}
    disabled={disabled}
    onClick={onPick}
    className={cn(
      "flex w-full gap-2 rounded-[10px] border px-2.5 py-2 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]",
      picked || primary
        ? "border-[#5479EE]/50 bg-[#5479EE]/10"
        : "border-gray-200 enabled:hover:border-[#5479EE]/40 enabled:hover:bg-gray-50",
      disabled && !busy && "opacity-55",
    )}
  >
    {number !== undefined && (
      <span className="w-2.5 shrink-0 text-gray-400" aria-hidden>
        {number}
      </span>
    )}
    {busy ? (
      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-[#5479EE]" aria-hidden />
    ) : (
      <ChoiceMark picked={picked} multiple={role === "checkbox"} />
    )}
    <ChoiceText label={label} description={description} />
  </button>
);

interface OtherInputProps {
  value: string;
  maxLength: number;
  label: string;
  onChange: (value: string) => void;
}

/** The text box of "Lainnya". 16px, so iOS does not zoom the page in on focus. */
export const OtherInput = forwardRef<HTMLInputElement, OtherInputProps>(
  ({ value, maxLength, label, onChange }, ref) => (
    <input
      ref={ref}
      value={value}
      maxLength={maxLength}
      placeholder={text.questions.typeHere}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-[10px] border border-gray-200 bg-white px-3 py-2 text-base leading-tight text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#5479EE]/50 focus:ring-4 focus:ring-[#5479EE]/15"
    />
  ),
);
OtherInput.displayName = "OtherInput";

interface PickedChoicesProps {
  choices: { id: string; label: string; description?: string | null; picked: boolean }[];
  multiple?: boolean;
  showAll: boolean;
}

/** What was picked; with `showAll` also the rest, dimmed. */
export const PickedChoices = ({ choices, multiple = false, showAll }: PickedChoicesProps) => (
  <ul className="space-y-1">
    {choices
      .filter((choice) => choice.picked || showAll)
      .map((choice) => (
        <li key={choice.id} className={cn("flex gap-2", !choice.picked && "opacity-50")}>
          <ChoiceMark picked={choice.picked} multiple={multiple} />
          <ChoiceText label={choice.label} description={choice.description} />
        </li>
      ))}
  </ul>
);

export const ShowAllButton = ({ showAll, onToggle }: { showAll: boolean; onToggle: () => void }) => (
  <button
    type="button"
    onClick={onToggle}
    className="text-xs font-semibold text-[#4563C3] hover:underline dark:text-[var(--dk-accent)]"
  >
    {showAll ? text.questions.showLess : text.questions.showAll}
  </button>
);

export const FoldButton = ({ folded, onToggle }: { folded: boolean; onToggle: () => void }) => {
  const label = folded ? text.questions.unfold : text.questions.fold;
  return (
    <button
      type="button"
      aria-expanded={!folded}
      aria-label={label}
      title={label}
      onClick={onToggle}
      className={ICON_BUTTON}
    >
      <ChevronDown className={cn("h-4 w-4 transition", folded && "rotate-180")} aria-hidden />
    </button>
  );
};
