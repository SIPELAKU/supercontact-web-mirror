import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * What a step's picture is made of: the app's own menus and windows, drawn
 * small. Drawn instead of photographed, so the words follow the language and
 * the colours follow dark mode. Plain elements on purpose: a real input or
 * button in here could be reached with Tab.
 */
export const Panel = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div
    className={cn(
      "min-w-0 self-start overflow-hidden rounded-lg bg-white py-1.5 text-[11.5px] leading-4 text-gray-800 shadow-[0_6px_20px_rgba(2,6,23,.18)] dark:ring-1 dark:ring-[#374151]",
      className,
    )}
  >
    {children}
  </div>
);

export const PanelLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="truncate px-2.5 pb-1 pt-1.5 text-[10px] font-semibold text-gray-500">{children}</div>
);

export const PanelLine = () => <div className="my-1 h-px bg-gray-200" />;

export const CheckBox = ({ checked }: { checked?: boolean }) => (
  <span
    className={cn(
      "flex h-3 w-3 shrink-0 items-center justify-center rounded-[3px] border",
      checked ? "border-[#5479EE] bg-[#5479EE] text-white" : "border-gray-400",
    )}
  >
    {checked && <Check size={9} strokeWidth={4} />}
  </span>
);

const RadioDot = ({ checked }: { checked?: boolean }) => (
  <span
    className={cn(
      "flex h-3 w-3 shrink-0 items-center justify-center rounded-full border",
      checked ? "border-[#5479EE]" : "border-gray-400",
    )}
  >
    {checked && <span className="h-1.5 w-1.5 rounded-full bg-[#5479EE]" />}
  </span>
);

interface OptionProps {
  label: string;
  mark: "radio" | "checkbox";
  checked?: boolean;
}

export const Option = ({ label, mark, checked }: OptionProps) => (
  <div className="flex items-center gap-1.5 px-2.5 py-[3px]">
    {mark === "radio" ? <RadioDot checked={checked} /> : <CheckBox checked={checked} />}
    <span className="truncate">{label}</span>
  </div>
);
