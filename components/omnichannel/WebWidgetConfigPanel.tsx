"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { SelectChangeEvent } from "@mui/material";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { AppSelect } from "@/components/ui/app-select";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import { useWebWidgetConfig, useUpdateWebWidgetConfig } from "@/lib/hooks/useOmnichannel";
import { useBusinessHours } from "@/lib/hooks/useBusinessHours";
import { useConversationQueues } from "@/lib/hooks/useAgents";
import type { QuickAction, UpdateWebWidgetConfigRequest } from "@/lib/types/omnichannel";
import { widgetConfigPayload } from "@/lib/utils/webWidgetConfig";
import { widgetDefaultText, type WidgetTextKey } from "@/lib/utils/widgetDefaultTexts";
import {
  WIDGET_HOME_TEXTS,
  widgetHomeSubtext,
  widgetLocale,
  type WidgetHomeTextKey,
} from "@/lib/utils/widgetHomeTexts";
import { isTitleListOnly } from "./answerBotHints";
import QuickActionsBuilder from "./QuickActionsBuilder";
import PageDetectionSettings from "./PageDetectionSettings";
import { toPageDetectionMode } from "@/lib/utils/pageDetection";
import { isHexColor, readableGradientEnd } from "@/lib/utils/widgetColors";
import { Switch } from "@/components/ui/switch";

// Gradient Color when the switch is first turned on: the logo green.
const DEFAULT_GRADIENT_COLOR = "#5BC557";

interface WebWidgetConfigPanelProps {
  accountId: string;
}

// Sensible defaults so an existing widget whose stored config predates these
// fields still renders (the backend may omit them on GET). Every key here maps
// to a real WebWidgetConfig field that round-trips on PUT.
//
// Greeting Message, Home Headline / Subtext, Response Time Label and Handoff
// Label default to "" (FE-7.2, API v1.163.0): empty = the widget's own text in
// the widget language (lib/utils/widgetHomeTexts.ts), shown as placeholders.
const DEFAULT_FORM: UpdateWebWidgetConfigRequest = {
  title: "Chat with us",
  greeting_message: "",
  brand_color: "#5479EE",
  brand_gradient_color: null,
  allowed_domains: [],
  is_widget_enabled: true,
  auto_create_ticket: true,
  enable_ai_triage: true,
  business_hours_calendar_id: null,
  offline_message: "",
  // Branding
  bot_name: "Support Assistant",
  bot_avatar_url: null,
  // Home screen
  home_headline: "",
  home_subtext: "",
  show_home_screen: true,
  // Quick actions
  quick_actions: [],
  // Widget language (null = automatic: use embed data-locale / widget default)
  default_locale: null,
  // Presence & response time
  response_time_label: "",
  show_presence: true,
  // Human handoff
  enable_human_handoff: true,
  handoff_label: "",
  handoff_queue_id: null,
  // Privacy
  privacy_footer_text: null,
  privacy_url: null,
  // AI Answer Bot
  answer_bot_enabled: false,
  answer_bot_max_articles: 3,
  answer_bot_use_llm: false,
  answer_bot_min_confidence: 0.3,
  answer_bot_intro_text: null,
  answer_bot_no_answer_text: null,
  answer_bot_greeting_text: null,
  answer_bot_closing_text: null,
  answer_bot_deflect: false,
  auto_close_idle_enabled: false,
  idle_warn_minutes: 30,
  idle_close_minutes: 30,
  idle_warn_text: null,
  // Page detection
  page_detection_mode: "off",
};

const ToggleRow: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}> = ({ label, description, checked, onChange, disabled }) => (
  <label className="flex items-start gap-3 py-3 cursor-pointer">
    <AppInput
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange((e.target as HTMLInputElement).checked)}
      disabled={disabled}
    />
    <div>
      <p className="text-sm font-medium text-gray-900">{label}</p>
      <p className="text-xs text-gray-500">{description}</p>
    </div>
  </label>
);

const Section: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <section className="space-y-4 border-t border-gray-200 pt-6">
    <div className="space-y-1">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {description && <p className="text-xs text-gray-500">{description}</p>}
    </div>
    {children}
  </section>
);

const WebWidgetConfigPanel: React.FC<WebWidgetConfigPanelProps> = ({ accountId }) => {
  const { data: config, isLoading } = useWebWidgetConfig(accountId);
  const updateMutation = useUpdateWebWidgetConfig(accountId);
  const { data: calendarsData } = useBusinessHours();
  const calendars = calendarsData?.data?.data || [];
  const { data: queues } = useConversationQueues();

  const activeQueueOptions = (queues || [])
    .filter((q) => q.is_active)
    .map((q) => ({ value: q.id, label: q.name }));
  // Quick-action cards may be intentionally unrouted; handoff simply "none".
  const quickActionQueueOptions = [
    { value: "", label: "None (unrouted)" },
    ...activeQueueOptions,
  ];
  const handoffQueueOptions = [{ value: "", label: "None" }, ...activeQueueOptions];

  const [form, setForm] = useState<UpdateWebWidgetConfigRequest>(DEFAULT_FORM);
  const [domainsInput, setDomainsInput] = useState("");
  // The last Gradient Color, so switching the gradient off and on again
  // brings the same colour back (off saves null).
  const lastGradientRef = useRef(DEFAULT_GRADIENT_COLOR);
  const gradientColor = form.brand_gradient_color ?? null;
  // Only once the BE returns the field: an older API drops it on save.
  const gradientSupported = config?.brand_gradient_color !== undefined;

  useEffect(() => {
    if (!config) return;
    // Coalesce every possibly-missing field to its default so partial configs
    // (widgets created before these fields existed) don't blank the form.
    setForm({
      title: config.title ?? DEFAULT_FORM.title,
      greeting_message: config.greeting_message ?? DEFAULT_FORM.greeting_message,
      brand_color: config.brand_color ?? DEFAULT_FORM.brand_color,
      brand_gradient_color: isHexColor(config.brand_gradient_color) ? config.brand_gradient_color : null,
      allowed_domains: config.allowed_domains || [],
      is_widget_enabled: config.is_widget_enabled ?? DEFAULT_FORM.is_widget_enabled,
      auto_create_ticket: config.auto_create_ticket ?? DEFAULT_FORM.auto_create_ticket,
      enable_ai_triage: config.enable_ai_triage ?? DEFAULT_FORM.enable_ai_triage,
      business_hours_calendar_id: config.business_hours_calendar_id ?? null,
      offline_message: config.offline_message ?? "",
      bot_name: config.bot_name ?? DEFAULT_FORM.bot_name,
      bot_avatar_url: config.bot_avatar_url ?? null,
      home_headline: config.home_headline ?? DEFAULT_FORM.home_headline,
      home_subtext: config.home_subtext ?? DEFAULT_FORM.home_subtext,
      show_home_screen: config.show_home_screen ?? DEFAULT_FORM.show_home_screen,
      quick_actions: Array.isArray(config.quick_actions) ? config.quick_actions : [],
      default_locale: config.default_locale ?? null,
      response_time_label: config.response_time_label ?? DEFAULT_FORM.response_time_label,
      show_presence: config.show_presence ?? DEFAULT_FORM.show_presence,
      enable_human_handoff: config.enable_human_handoff ?? DEFAULT_FORM.enable_human_handoff,
      handoff_label: config.handoff_label ?? DEFAULT_FORM.handoff_label,
      handoff_queue_id: config.handoff_queue_id ?? null,
      privacy_footer_text: config.privacy_footer_text ?? null,
      privacy_url: config.privacy_url ?? null,
      answer_bot_enabled: config.answer_bot_enabled ?? DEFAULT_FORM.answer_bot_enabled,
      answer_bot_max_articles: config.answer_bot_max_articles ?? DEFAULT_FORM.answer_bot_max_articles,
      answer_bot_use_llm: config.answer_bot_use_llm ?? DEFAULT_FORM.answer_bot_use_llm,
      answer_bot_min_confidence: config.answer_bot_min_confidence ?? DEFAULT_FORM.answer_bot_min_confidence,
      answer_bot_intro_text: config.answer_bot_intro_text ?? null,
      answer_bot_no_answer_text: config.answer_bot_no_answer_text ?? null,
      answer_bot_greeting_text: config.answer_bot_greeting_text ?? null,
      answer_bot_closing_text: config.answer_bot_closing_text ?? null,
      answer_bot_deflect: config.answer_bot_deflect ?? false,
      auto_close_idle_enabled:
        config.auto_close_idle_enabled ?? DEFAULT_FORM.auto_close_idle_enabled,
      idle_warn_minutes: config.idle_warn_minutes ?? DEFAULT_FORM.idle_warn_minutes,
      idle_close_minutes:
        config.idle_close_minutes ?? DEFAULT_FORM.idle_close_minutes,
      idle_warn_text: config.idle_warn_text ?? null,
      page_detection_mode: toPageDetectionMode(config.page_detection_mode),
    });
    setDomainsInput((config.allowed_domains || []).join(", "));
    if (isHexColor(config.brand_gradient_color)) lastGradientRef.current = config.brand_gradient_color;
  }, [config]);

  const setField = <K extends keyof UpdateWebWidgetConfigRequest>(
    key: K,
    value: UpdateWebWidgetConfigRequest[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  // Placeholder = what the bot sends when the field is blank, in the language
  // picked above (the unsaved choice, so switching it previews right away).
  const defaultText = (key: WidgetTextKey) =>
    widgetDefaultText(key, form.default_locale, config?.default_texts);
  // Same for the widget's own texts (FE-7.2): what the widget shows when the
  // field is blank. Home Subtext falls back to the Greeting Message first.
  const homeLocale = widgetLocale(form.default_locale);
  const homeDefault = (key: WidgetHomeTextKey) => WIDGET_HOME_TEXTS[homeLocale][key];

  const setQuickActions = (quick_actions: QuickAction[]) =>
    setForm((prev) => ({ ...prev, quick_actions }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const allowed_domains = domainsInput
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean);

    if (gradientColor !== null && !isHexColor(gradientColor)) {
      notify.error("Invalid gradient color", { description: "Pick a color in the #RRGGBB form." });
      return;
    }

    try {
      // On top of the stored config, so fields this form doesn't show (Shadow
      // mode, allow_native_apps) aren't reset to their defaults.
      await updateMutation.mutateAsync(widgetConfigPayload(config, { ...form, allowed_domains }));
      notify.success("Settings Saved", { description: "Your Web Widget configuration has been updated." });
    } catch (error: any) {
      const message = handleError(error, "Update Web Widget Config");
      notify.error("Error", { description: message });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gray-400" size={28} />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Branding */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Widget Title</label>
          <AppInput
            fullWidth
            isBgWhite
            value={form.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="Chat with us"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Brand Color</label>
          <div className="flex items-center gap-2 h-10">
            <input
              type="color"
              value={form.brand_color}
              onChange={(e) => setField("brand_color", e.target.value)}
              className="h-10 w-14 rounded-md border border-gray-200 cursor-pointer bg-white"
            />
            <span className="text-sm text-gray-500 font-mono">{form.brand_color}</span>
          </div>

          {gradientSupported && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <Switch
                  checked={gradientColor !== null}
                  onCheckedChange={(on) =>
                    setField("brand_gradient_color", on ? lastGradientRef.current : null)
                  }
                />
                <span className="text-sm font-medium text-gray-700">Gradient</span>
                {gradientColor !== null && (
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Gradient Color"
                      value={gradientColor}
                      onChange={(e) => {
                        const color = e.target.value.toUpperCase();
                        lastGradientRef.current = color;
                        setField("brand_gradient_color", color);
                      }}
                      className="h-8 w-12 rounded-md border border-gray-200 cursor-pointer bg-white"
                    />
                    <span className="text-sm text-gray-500 font-mono">{gradientColor}</span>
                  </div>
                )}
              </div>
              {gradientColor !== null && isHexColor(gradientColor) && (
                <div
                  aria-label="Gradient preview"
                  className="h-7 w-full rounded-full"
                  style={{
                    background: `linear-gradient(135deg, ${form.brand_color} 0%, ${readableGradientEnd(gradientColor)} 100%)`,
                  }}
                />
              )}
              <p className="text-xs text-gray-500">
                {gradientColor !== null
                  ? "The widget's gradient (header, chat button, visitor messages, send button) runs from Brand Color to this color. A very light color is darkened a little so white text stays readable."
                  : "Off: the widget uses Brand Color as one solid color."}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Bot Name</label>
          <AppInput
            fullWidth
            isBgWhite
            value={form.bot_name}
            onChange={(e) => setField("bot_name", e.target.value)}
            placeholder="Support Assistant"
          />
          <p className="text-xs text-gray-500">Name shown for automated / assistant replies.</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Bot Avatar URL</label>
          <div className="flex items-center gap-3">
            {form.bot_avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.bot_avatar_url}
                alt="Bot avatar preview"
                className="h-10 w-10 shrink-0 rounded-full border border-gray-200 object-cover bg-white"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.visibility = "hidden";
                }}
              />
            ) : (
              <span className="h-10 w-10 shrink-0 rounded-full border border-dashed border-gray-200 bg-gray-50" />
            )}
            <AppInput
              fullWidth
              isBgWhite
              value={form.bot_avatar_url ?? ""}
              onChange={(e) => setField("bot_avatar_url", e.target.value || null)}
              placeholder="https://example.com/avatar.png"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Greeting Message</label>
        <AppInput
          fullWidth
          isBgWhite
          value={form.greeting_message}
          onChange={(e) => setField("greeting_message", e.target.value)}
          placeholder={homeDefault("greeting_message")}
        />
        <p className="text-xs text-gray-500">
          Shown to visitors before they send their first message. Leave blank for the default in the widget&apos;s
          language.
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Allowed Domains</label>
        <AppInput
          fullWidth
          isBgWhite
          value={domainsInput}
          onChange={(e) => setDomainsInput(e.target.value)}
          placeholder="example.com, shop.example.com"
        />
        <p className="text-xs text-gray-500">
          Comma-separated. Optional deterrence only, not a hard security boundary — leave blank to allow any site.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Business Hours</label>
          <select
            value={form.business_hours_calendar_id || ""}
            onChange={(e) => setField("business_hours_calendar_id", e.target.value || null)}
            className="w-full h-10 rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-700"
          >
            <option value="">Always online</option>
            {calendars.map((cal: { id: string; name: string }) => (
              <option key={cal.id} value={cal.id}>
                {cal.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500">
            This schedule decides when your team counts as available. Outside these hours, visitors who ask for an agent are told the team is offline.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Offline Message</label>
          <AppInput
            fullWidth
            isBgWhite
            value={form.offline_message || ""}
            onChange={(e) => setField("offline_message", e.target.value)}
            placeholder="We're offline right now — leave a message and we'll reply by email."
            disabled={!form.business_hours_calendar_id}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Widget Language</label>
          <select
            value={form.default_locale ?? ""}
            onChange={(e) => setField("default_locale", e.target.value || null)}
            className="w-full h-10 rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-700"
          >
            {/* The widget never reads the browser language: embed data-locale,
                else Indonesian. */}
            <option value="">Automatic (embed code, default Indonesian)</option>
            <option value="id">Bahasa Indonesia</option>
            <option value="en">English</option>
          </select>
          <p className="text-xs text-gray-500">
            Automatic uses the language set on your embed code, or falls back to the widget default. This changes the
            widget&apos;s buttons and default messages, not your articles: they stay in the language they were written in.
          </p>
        </div>
      </div>

      {/* Home screen */}
      <Section
        title="Home screen"
        description="The visitor's first view when they open the widget, before starting a conversation."
      >
        <div className="border-t border-gray-100">
          <ToggleRow
            label="Show home screen"
            description="Show a welcome screen with quick actions. When off, visitors go straight to the chat composer."
            checked={form.show_home_screen}
            onChange={(checked) => setField("show_home_screen", checked)}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Home Headline</label>
            <AppInput
              fullWidth
              isBgWhite
              value={form.home_headline}
              onChange={(e) => setField("home_headline", e.target.value)}
              placeholder={homeDefault("home_headline")}
              disabled={!form.show_home_screen}
            />
            <p className="text-xs text-gray-500">Leave blank for the default in the widget&apos;s language.</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Home Subtext</label>
            <AppInput
              fullWidth
              isBgWhite
              value={form.home_subtext}
              onChange={(e) => setField("home_subtext", e.target.value)}
              placeholder={widgetHomeSubtext("", form.greeting_message, homeLocale)}
              disabled={!form.show_home_screen}
            />
            <p className="text-xs text-gray-500">
              Leave blank to show the Greeting Message, or the default in the widget&apos;s language.
            </p>
          </div>
        </div>
      </Section>

      {/* Quick actions */}
      <Section
        title="Quick actions"
        description="Option cards on the home screen. Each can route a new conversation to a specific queue and prefill the composer."
      >
        <QuickActionsBuilder
          actions={form.quick_actions}
          onChange={setQuickActions}
          queueOptions={quickActionQueueOptions}
          disabled={!form.show_home_screen}
        />
        {!form.show_home_screen && (
          <p className="text-xs text-gray-400">
            Quick actions only appear when the home screen is enabled.
          </p>
        )}
      </Section>

      {/* Page detection. Only once the BE returns the field: an older API
          drops it on save, so a choice made here would silently revert. */}
      {config?.page_detection_mode !== undefined && (
        <Section
          title="Page detection"
          description="When the widget recognises the product or service page the visitor is on, its home screen introduces that product from the Knowledge Base, with its top questions as buttons."
        >
          <PageDetectionSettings
            value={toPageDetectionMode(form.page_detection_mode)}
            onChange={(mode) => setField("page_detection_mode", mode)}
          />
        </Section>
      )}

      {/* Presence & response time */}
      <Section
        title="Presence & response time"
        description="Set expectations for how quickly visitors hear back."
      >
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Response Time Label</label>
          <AppInput
            fullWidth
            isBgWhite
            value={form.response_time_label}
            onChange={(e) => setField("response_time_label", e.target.value)}
            placeholder={homeDefault("response_time_label")}
          />
          <p className="text-xs text-gray-500">Leave blank for the default in the widget&apos;s language.</p>
        </div>
        <div className="border-t border-gray-100">
          <ToggleRow
            label="Show presence"
            description="Show whether agents are online/offline on the widget."
            checked={form.show_presence}
            onChange={(checked) => setField("show_presence", checked)}
          />
        </div>
      </Section>

      {/* Human handoff */}
      <Section
        title="Human handoff"
        description="Give visitors a way to escalate from self-serve to a live agent."
      >
        <div className="border-t border-gray-100">
          <ToggleRow
            label="Enable human handoff"
            description='Show a "Talk to a human" action that routes the visitor to a live agent queue.'
            checked={form.enable_human_handoff}
            onChange={(checked) => setField("enable_human_handoff", checked)}
          />
        </div>
        {form.enable_human_handoff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Handoff Label</label>
              <AppInput
                fullWidth
                isBgWhite
                value={form.handoff_label}
                onChange={(e) => setField("handoff_label", e.target.value)}
                placeholder={homeDefault("handoff_label")}
              />
              <p className="text-xs text-gray-500">Leave blank for the default in the widget&apos;s language.</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Handoff Queue</label>
              <AppSelect
                isBgWhite
                value={form.handoff_queue_id ?? ""}
                options={handoffQueueOptions}
                onChange={(e: SelectChangeEvent<unknown>) =>
                  setField("handoff_queue_id", (e.target.value as string) || null)
                }
              />
              <p className="text-xs text-gray-500">
                Which queue a handoff routes to. Leave as None to use default routing.
              </p>
            </div>
          </div>
        )}
      </Section>

      {/* Privacy */}
      <Section
        title="Privacy"
        description="Optional footer note and link shown at the bottom of the widget."
      >
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Privacy Footer Text</label>
          <AppInput
            fullWidth
            isBgWhite
            value={form.privacy_footer_text ?? ""}
            onChange={(e) => setField("privacy_footer_text", e.target.value || null)}
            placeholder="By chatting you agree to our privacy policy."
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Privacy Policy URL</label>
          <AppInput
            fullWidth
            isBgWhite
            value={form.privacy_url ?? ""}
            onChange={(e) => setField("privacy_url", e.target.value || null)}
            placeholder="https://example.com/privacy"
          />
        </div>
      </Section>

      {/* Idle auto-close */}
      <Section
        title="Tutup otomatis saat tidak ada balasan"
        description="Chat widget adalah sesi, bukan kotak masuk. Pengunjung yang pergi meninggalkan percakapan terbuka selamanya — memakan kuota agen dan tidak pernah menghasilkan survei CSAT."
      >
        <div className="border-t border-gray-100">
          <ToggleRow
            label="Aktifkan tutup otomatis"
            description="Bot menanyakan apakah pengunjung masih ada, lalu menandai percakapan selesai bila tidak ada jawaban. Jam diam dihitung dari pesan MANUSIA terakhir — pesan bot tidak mereset hitungannya."
            checked={form.auto_close_idle_enabled}
            onChange={(checked) => setField("auto_close_idle_enabled", checked)}
          />
        </div>

        {form.auto_close_idle_enabled && (
          <>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Pesan &quot;masih di sana?&quot;
              </label>
              <AppInput
                fullWidth
                isBgWhite
                value={form.idle_warn_text ?? ""}
                onChange={(e) => setField("idle_warn_text", e.target.value || null)}
                placeholder={defaultText("idle_warn")}
              />
              <p className="text-xs text-gray-500">
                Boleh dikosongkan: bot memakai teks bawaan yang tampil samar di
                kolom, dalam bahasa widget.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Diam berapa menit sebelum ditanya
                </label>
                <AppInput
                  fullWidth
                  isBgWhite
                  type="number"
                  value={String(form.idle_warn_minutes)}
                  inputProps={{ min: 1, max: 1440 }}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isFinite(n)) return;
                    setField("idle_warn_minutes", Math.min(1440, Math.max(1, n)));
                  }}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Menit setelah ditanya sebelum ditutup
                </label>
                <AppInput
                  fullWidth
                  isBgWhite
                  type="number"
                  value={String(form.idle_close_minutes)}
                  inputProps={{ min: 1, max: 1440 }}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isFinite(n)) return;
                    setField("idle_close_minutes", Math.min(1440, Math.max(1, n)));
                  }}
                />
              </div>
            </div>
            <p className="text-xs text-gray-500">
              Percakapan ditandai <strong>Selesai</strong>, bukan dihapus, sehingga
              survei CSAT tetap terkirim. Pengunjung yang membalas setelah
              ditanya membatalkan penutupan.
            </p>
          </>
        )}
      </Section>

      {/* AI Answer Bot */}
      <Section
        title="AI Answer Bot"
        description="Automatically answer a visitor's first message from your published Knowledge Base before an agent picks it up. The reply arrives as a normal message in the conversation."
      >
        <div className="border-t border-gray-100">
          <ToggleRow
            label="Enable answer bot"
            description="Search the published Knowledge Base on the visitor's first message and post a suggested answer. Agents and routing are unaffected."
            checked={form.answer_bot_enabled}
            onChange={(checked) => setField("answer_bot_enabled", checked)}
          />
        </div>

        {/* Deliberately OUTSIDE the answer_bot_enabled gate: this switch also
            governs the KB step inside a conversation flow, which runs whether
            or not the answer bot is on. Hiding it there left tenants unable to
            reach the switch that controls their flow's answers. */}
        <div className="border-t border-gray-100">
          <ToggleRow
            label="Use AI to compose an answer"
            description="Let AI write a grounded reply from the matched articles. Applies to the answer bot and to Knowledge Base steps in your conversation flows. When off, the bot only sends a list of matching article titles."
            checked={form.answer_bot_use_llm}
            onChange={(checked) => setField("answer_bot_use_llm", checked)}
          />
        </div>

        {isTitleListOnly(form) && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
            <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800">
              AI writing is off, so visitors only get a list of matching article titles, not an
              answer. Turn on <strong>Use AI to compose an answer</strong> to reply in full sentences.
            </p>
          </div>
        )}

        <div className="border-t border-gray-100">
          <ToggleRow
            label="Hold the ticket until the visitor asks (true deflection)"
            description="When the bot answers from the Knowledge Base, no ticket is created and agents are not notified yet. The visitor sees 'For more details, talk to an agent? Yes / No' under the answer, at most once every 5 minutes; a ticket is opened and agents are notified only when they choose Yes or ask for an agent. Off = a ticket is always created alongside the bot's answer and every message notifies agents."
            checked={form.answer_bot_deflect ?? false}
            onChange={(checked) => setField("answer_bot_deflect", checked)}
            disabled={!form.answer_bot_enabled || !form.answer_bot_use_llm}
          />
        </div>

        {form.answer_bot_enabled && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Max Articles</label>
                <AppInput
                  fullWidth
                  isBgWhite
                  type="number"
                  value={String(form.answer_bot_max_articles)}
                  inputProps={{ min: 1, max: 5, step: 1 }}
                  onChange={(e) => {
                    const n = Math.round(Number(e.target.value));
                    if (!Number.isFinite(n)) return;
                    setField("answer_bot_max_articles", Math.min(5, Math.max(1, n)));
                  }}
                />
                <p className="text-xs text-gray-500">
                  How many top Knowledge Base articles to ground the answer on (1–5).
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Minimum Confidence</label>
                <AppInput
                  fullWidth
                  isBgWhite
                  type="number"
                  value={String(form.answer_bot_min_confidence)}
                  inputProps={{ min: 0, max: 1, step: 0.05 }}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isFinite(n)) return;
                    setField("answer_bot_min_confidence", Math.min(1, Math.max(0, n)));
                  }}
                />
                <p className="text-xs text-gray-500">
                  Suppress answers below this match score (0.0–1.0). Higher is stricter.
                </p>
              </div>
            </div>


            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Greeting Reply (optional)</label>
              <AppInput
                fullWidth
                isBgWhite
                value={form.answer_bot_greeting_text ?? ""}
                onChange={(e) => setField("answer_bot_greeting_text", e.target.value || null)}
                placeholder={defaultText("greeting")}
              />
              <p className="text-xs text-gray-500">
                Sent when a visitor opens with just a greeting (&quot;halo&quot;, &quot;selamat pagi&quot;).
                Leave blank for the default in the widget&apos;s language.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Closing Reply (optional)</label>
              <AppInput
                fullWidth
                isBgWhite
                value={form.answer_bot_closing_text ?? ""}
                onChange={(e) => setField("answer_bot_closing_text", e.target.value || null)}
                placeholder={defaultText("closing")}
              />
              <p className="text-xs text-gray-500">
                Sent when a visitor wraps up (&quot;sudah cukup&quot;, &quot;terima kasih&quot;,
                &quot;saya tunggu follow up-nya&quot;). Leave blank for the default in the
                widget&apos;s language.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Intro Text (optional)</label>
              <AppInput
                fullWidth
                isBgWhite
                value={form.answer_bot_intro_text ?? ""}
                onChange={(e) => setField("answer_bot_intro_text", e.target.value || null)}
                placeholder={defaultText("intro")}
              />
              <p className="text-xs text-gray-500">
                Shown above the article list when AI doesn&apos;t write an answer. Leave blank for the
                default in the widget&apos;s language.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">No-Answer Text (optional)</label>
              <AppInput
                fullWidth
                isBgWhite
                value={form.answer_bot_no_answer_text ?? ""}
                onChange={(e) => setField("answer_bot_no_answer_text", e.target.value || null)}
                placeholder={defaultText("no_answer")}
              />
              <p className="text-xs text-gray-500">
                Sent when the bot finds no answer. Leave blank for the default in the widget&apos;s
                language (the text shown in the field).
              </p>
            </div>
          </>
        )}
      </Section>

      {/* Behaviour toggles */}
      <div className="border-t border-gray-200 divide-y divide-gray-100">
        <ToggleRow
          label="Widget Enabled"
          description="Turn off to immediately stop accepting new messages (kill switch)."
          checked={form.is_widget_enabled}
          onChange={(checked) => setField("is_widget_enabled", checked)}
        />
        <ToggleRow
          label="Auto-create Ticket"
          description="Automatically open a support ticket on the visitor's first message. When off, agents convert conversations to tickets manually."
          checked={form.auto_create_ticket}
          onChange={(checked) => setField("auto_create_ticket", checked)}
        />
        <ToggleRow
          label="Smart Triage (AI)"
          description="Suggest a priority, category, and draft reply as an internal note on every new widget ticket. Never sent to the visitor automatically."
          checked={form.enable_ai_triage}
          onChange={(checked) => setField("enable_ai_triage", checked)}
          disabled={!form.auto_create_ticket}
        />
      </div>

      {/* Stays at the bottom of the screen while the form is in view, so a
          long form saves without scrolling to its end. -mx-6/-mb-6 span the
          card's p-6 (settings/web-widget page). Sticks inside the settings
          content column, which scrolls on its own on desktop (SettingsLayout);
          sticky stops at that column's padding (md:p-8), so lg:-bottom-8 goes
          past it to the screen's edge. */}
      <div className="sticky bottom-0 lg:-bottom-8 z-10 -mx-6 -mb-6 flex justify-end rounded-b-2xl border-t border-gray-200 bg-white/95 px-6 py-3 backdrop-blur">
        <AppButton type="submit" disabled={updateMutation.isPending} variantStyle="primary">
          {updateMutation.isPending ? (
            <>
              <Loader2 className="animate-spin mr-2" size={16} />
              Saving...
            </>
          ) : (
            "Save Settings"
          )}
        </AppButton>
      </div>
    </form>
  );
};

export default WebWidgetConfigPanel;
