"use client";

import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Loader2,
  X,
} from "lucide-react";
import React from "react";
import { SHARED_TEXT } from "@/lib/constants/i18n/shared";
import { useLanguage } from "@/lib/context/LanguageContext";

export type AlertVariant = "success" | "failed" | "warning" | "info";

interface AppAlertProps {
  variant: AlertVariant;
  title?: string;
  description?: React.ReactNode;
  onClose?: () => void;
  className?: string;
  /**
   * A button on the alert, such as "Coba lagi": white, in the alert's colour,
   * beside the text (never squeezed into the description, which is a <p>).
   */
  action?: { label: string; onClick: () => void; loading?: boolean; disabled?: boolean };
}

const variantConfig = {
  success: {
    icon: CheckCircle2,
    bgClass: "bg-[#7BDD3E]", // Vibrant Green
    colorClass: "text-[#7BDD3E]",
  },
  failed: {
    icon: AlertCircle,
    bgClass: "bg-[#F34E4E]", // Vibrant Red
    colorClass: "text-[#F34E4E]",
  },
  warning: {
    icon: AlertTriangle,
    bgClass: "bg-[#FFB02E]", // Vibrant Orange/Yellow
    colorClass: "text-[#FFB02E]",
  },
  info: {
    icon: Info,
    bgClass: "bg-[#3AC7FF]", // Vibrant Blue
    colorClass: "text-[#3AC7FF]",
  },
};

export function AppAlert({
  variant,
  title,
  description,
  onClose,
  className,
  action,
}: AppAlertProps) {
  const text = SHARED_TEXT[useLanguage().appLanguage].alert;
  const config = variantConfig[variant];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "relative flex w-full max-w-md items-start gap-4 rounded-xl p-4 shadow-lg transition-all",
        config.bgClass,
        className,
      )}
    >
      {/* White on the coloured alert in dark mode too: `bg-white` alone turns
          into a dark surface there (app/globals.css), `dark:bg-white` keeps it. */}
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-white">
        <Icon className={cn("h-7 w-7", config.colorClass)} />
      </div>

      <div className="flex flex-1 flex-col justify-center py-1">
        <h3 className="text-xl font-bold text-white leading-tight">
          {title || text[variant]}
        </h3>
        {description && (
          <p className="mt-0.5 whitespace-pre-line text-base font-medium text-white/90">
            {description}
          </p>
        )}
      </div>

      {action && (
        <button
          type="button"
          onClick={action.onClick}
          disabled={action.disabled || action.loading}
          className={cn(
            // dark:bg-white: white on the coloured alert in dark mode too.
            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-center whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-sm font-semibold shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-white",
            config.colorClass,
          )}
        >
          {action.loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {action.label}
        </button>
      )}

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={text.close}
          className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/20 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
