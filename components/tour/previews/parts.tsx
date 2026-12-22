import { Check, ChevronDown } from "lucide-react";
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

/**
 * A grey bar where the page has the user's own data. An invented name or phone
 * number would look like someone's real one.
 */
export const HiddenValue = ({ width, className }: { width: string; className?: string }) => (
  <span className={cn("flex h-4 min-w-0 flex-1 items-center", className)}>
    <span className="h-1.5 rounded-full bg-gray-300" style={{ width }} />
  </span>
);

const HIDDEN_WIDTHS = ["58%", "72%", "64%", "50%"];

export interface FormField {
  label: string;
  /** The app's own words: a placeholder or an option. Left out for the user's data, which shows as a grey bar. */
  value?: string;
  /** Typed in or chosen; otherwise the value is a grey placeholder. */
  filled?: boolean;
  dropdown?: boolean;
  /** Read-only, filled from somewhere else (a lead's contact fields). */
  locked?: boolean;
}

/**
 * A form window drawn small: its title, fields in two columns (or one, for
 * long labels in a narrow picture), then `children` (links, buttons).
 */
export const FormPanel = ({
  title,
  fields,
  oneColumn,
  children,
}: {
  title: string;
  fields: FormField[];
  oneColumn?: boolean;
  children?: React.ReactNode;
}) => (
  <Panel className="flex-1 px-3.5 py-3">
    <div className="text-[14px] font-semibold text-[#5479EE]">{title}</div>
    <div className={cn("mt-2 grid gap-x-3 gap-y-2", oneColumn ? "grid-cols-1" : "grid-cols-2")}>
      {fields.map(({ label, value, filled, dropdown, locked }, i) => (
        <div key={label} className="min-w-0">
          <div className="truncate text-[10.5px] font-semibold">{label}</div>
          <div
            className={cn(
              "mt-0.5 flex items-center rounded border border-gray-300 px-2 py-1 text-[10.5px]",
              locked && "bg-gray-100",
            )}
          >
            {value === undefined ? (
              <HiddenValue width={HIDDEN_WIDTHS[i % HIDDEN_WIDTHS.length]} />
            ) : (
              <span className={filled ? "truncate" : "truncate text-gray-400"}>{value}</span>
            )}
            {dropdown && <ChevronDown size={11} className="ml-auto shrink-0 text-gray-500" />}
          </div>
        </div>
      ))}
    </div>
    {children}
  </Panel>
);

/** A form's buttons, right-aligned; the last one is the main one. */
export const FormButtons = ({ labels, className }: { labels: string[]; className?: string }) => (
  <div className={cn("flex items-center justify-end gap-1.5", className)}>
    {labels.map((label, i) => (
      <span
        key={label}
        className={cn(
          "shrink-0 rounded px-2 py-1 text-[10.5px] font-medium",
          i === labels.length - 1 ? "bg-[#5479EE] text-white" : "border border-[#5479EE] text-[#5479EE]",
        )}
      >
        {label}
      </span>
    ))}
  </div>
);

/** MUI's chip colours (QuotationStatusChip, the approval queue), drawn small. */
const CHIP_COLORS = {
  default: "bg-gray-200 text-gray-800 dark:bg-white/15 dark:text-white",
  primary: "bg-[#5479EE] text-white",
  info: "bg-[#0288D1] text-white dark:bg-[#29B6F6] dark:text-black/85",
  success: "bg-[#2E7D32] text-white dark:bg-[#66BB6A] dark:text-black/85",
  warning: "bg-[#ED6C02] text-white dark:bg-[#FFA726] dark:text-black/85",
  error: "bg-[#EF4444] text-white",
};

export type ChipColor = keyof typeof CHIP_COLORS;

export const ChipPreview = ({ label, color }: { label: string; color: ChipColor }) => (
  <span
    className={cn(
      "max-w-full shrink-0 truncate rounded-full px-2 py-[3px] text-[10px] font-medium leading-3",
      CHIP_COLORS[color],
    )}
  >
    {label}
  </span>
);
