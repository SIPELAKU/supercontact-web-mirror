"use client";

import React, { useMemo } from "react";
import {
  MessageCircle,
  FileText,
  ShoppingCart,
  TrendingUp,
  LifeBuoy,
  Info,
  Calendar,
  Star,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import type { SelectChangeEvent } from "@mui/material";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { AppSelect } from "@/components/ui/app-select";
import { useKbCategories } from "@/lib/hooks/useKnowledge";
import { useT } from "@/lib/hooks/useT";
import type { Dictionary } from "@/lib/constants/i18n/en";
import { formatText } from "@/lib/utils/language";
import type { QuickAction } from "@/lib/types/omnichannel";
import {
  WIDGET_QUICK_ACTION_ICON_KEYS,
  quickActionEmoji,
  quickActionIconKey,
  type WidgetQuickActionIconKey,
} from "@/lib/utils/widgetQuickActionIcon";

// The icon keys' glyphs. The widget (widget/src/widget.ts) draws the same
// lucide glyphs on its cards, so this preview is what visitors see.
const ICON_GLYPHS: Record<WidgetQuickActionIconKey, LucideIcon> = {
  chat: MessageCircle,
  quote: FileText,
  order: ShoppingCart,
  sales: TrendingUp,
  help: LifeBuoy,
  info: Info,
  calendar: Calendar,
  star: Star,
};

type QuickActionTexts = Dictionary["webWidget"]["quickActions"];
type IconOption = { value: string; label: React.ReactNode };

function iconKeyOptions(labels: QuickActionTexts["icons"]): IconOption[] {
  return WIDGET_QUICK_ACTION_ICON_KEYS.map((key) => {
    const Glyph = ICON_GLYPHS[key];
    return {
      value: key,
      label: (
        <span className="flex items-center gap-2">
          <Glyph size={16} />
          <span>{labels[key]}</span>
        </span>
      ),
    };
  });
}

// The keys, plus the action's emoji while it has one from a Setup Cepat
// template, so the select shows it and the admin can keep or replace it.
function iconOptions(icon: string, keyOptions: IconOption[], fromTemplateLabel: string): IconOption[] {
  const emoji = quickActionEmoji(icon);
  if (!emoji) return keyOptions;
  const fromTemplate = {
    value: icon,
    label: (
      <span className="flex items-center gap-2">
        <span className="text-base leading-none">{emoji}</span>
        <span>{fromTemplateLabel}</span>
      </span>
    ),
  };
  return [fromTemplate, ...keyOptions];
}

// Small live preview of the selected icon, so admins see what the card shows:
// a template's emoji as it is, otherwise the key's glyph.
const IconPreview: React.FC<{ icon: string }> = ({ icon }) => {
  const emoji = quickActionEmoji(icon);
  const key = quickActionIconKey(icon);
  const Glyph = key ? ICON_GLYPHS[key] : MessageCircle;
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600"
      aria-hidden
    >
      {emoji ? <span className="text-lg leading-none">{emoji}</span> : <Glyph size={18} />}
    </span>
  );
};

function makeActionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `qa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function makeEmptyQuickAction(): QuickAction {
  return {
    id: makeActionId(),
    label: "",
    description: "",
    icon: "chat",
    target_queue_id: null,
    prefill: null,
    kb_category_ids: null,
  };
}

interface QuickActionsBuilderProps {
  actions: QuickAction[];
  onChange: (actions: QuickAction[]) => void;
  /** Active-queue options plus a leading "None (unrouted)" entry (value ""). */
  queueOptions: { value: string; label: React.ReactNode }[];
  disabled?: boolean;
}

const QuickActionsBuilder: React.FC<QuickActionsBuilderProps> = ({
  actions,
  onChange,
  queueOptions,
  disabled,
}) => {
  const { t } = useT();
  const text = t.webWidget.quickActions;
  const keyOptions = useMemo(() => iconKeyOptions(text.icons), [text]);
  // B3k: per-button KB scoping - a Billing button answers from billing
  // articles instead of whatever shares its wording. Max 10 per button.
  const { data: kbCategories } = useKbCategories();
  const categoryOptions = (kbCategories ?? []).map((c) => ({
    value: c.id,
    label: c.name,
  }));
  const patch = (index: number, changes: Partial<QuickAction>) => {
    onChange(actions.map((a, i) => (i === index ? { ...a, ...changes } : a)));
  };

  const remove = (index: number) => {
    onChange(actions.filter((_, i) => i !== index));
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= actions.length) return;
    const next = [...actions];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = () => {
    onChange([...actions, makeEmptyQuickAction()]);
  };

  return (
    <div className="space-y-3">
      {actions.length === 0 && (
        <p className="rounded-md border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
          {text.empty}
        </p>
      )}

      {actions.map((action, index) => (
        <div
          key={action.id}
          className="rounded-lg border border-gray-200 bg-white p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <IconPreview icon={action.icon} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                {formatText(text.action, { number: index + 1 })}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={disabled || index === 0}
                aria-label={formatText(text.moveUp, { number: index + 1 })}
                className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronUp size={16} />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={disabled || index === actions.length - 1}
                aria-label={formatText(text.moveDown, { number: index + 1 })}
                className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronDown size={16} />
              </button>
              <button
                type="button"
                onClick={() => remove(index)}
                disabled={disabled}
                aria-label={formatText(text.remove, { number: index + 1 })}
                className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">{text.label}</label>
              <AppInput
                fullWidth
                isBgWhite
                value={action.label}
                disabled={disabled}
                onChange={(e) => patch(index, { label: e.target.value })}
                placeholder={text.labelPlaceholder}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">{text.icon}</label>
              <AppSelect
                isBgWhite
                value={action.icon}
                disabled={disabled}
                options={iconOptions(action.icon, keyOptions, text.fromTemplate)}
                onChange={(e: SelectChangeEvent<unknown>) =>
                  patch(index, { icon: e.target.value as string })
                }
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">{text.description}</label>
            <AppInput
              fullWidth
              isBgWhite
              value={action.description}
              disabled={disabled}
              onChange={(e) => patch(index, { description: e.target.value })}
              placeholder={text.descriptionPlaceholder}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">{text.queue}</label>
              <AppSelect
                isBgWhite
                value={action.target_queue_id ?? ""}
                disabled={disabled}
                options={queueOptions}
                onChange={(e: SelectChangeEvent<unknown>) =>
                  patch(index, { target_queue_id: (e.target.value as string) || null })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">
                {text.categories}
              </label>
              <AppSelect
                isBgWhite
                multiple
                value={action.kb_category_ids ?? []}
                disabled={disabled || categoryOptions.length === 0}
                options={categoryOptions}
                onChange={(e: SelectChangeEvent<unknown>) => {
                  const picked = (e.target.value as string[]).slice(0, 10);
                  patch(index, {
                    kb_category_ids: picked.length ? picked : null,
                  });
                }}
              />
              {action.kb_category_ids?.length ? (
                <p className="text-[11px] text-gray-400">
                  {text.categoriesHint}
                </p>
              ) : (
                <p className="text-[11px] text-amber-700">
                  {text.noCategory}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">{text.prefill}</label>
              <AppInput
                fullWidth
                isBgWhite
                value={action.prefill ?? ""}
                disabled={disabled}
                onChange={(e) => patch(index, { prefill: e.target.value || null })}
                placeholder={text.prefillPlaceholder}
              />
            </div>
          </div>
        </div>
      ))}

      <AppButton
        type="button"
        onClick={add}
        disabled={disabled}
        variantStyle="outline"
      >
        <Plus size={16} className="mr-2" />
        {text.add}
      </AppButton>
    </div>
  );
};

export default QuickActionsBuilder;
