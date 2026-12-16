"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, Globe, AlertTriangle } from "lucide-react";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { richText } from "@/lib/utils/richText";
import { widgetEmbedUrls } from "@/lib/utils/widgetEmbed";

interface WebWidgetEmbedGuideProps {
  widgetKey: string;
}

// readonly-box + copy-button pattern lifted from
// components/smart-capture/detail/sections/ConfigurationInfo.tsx - the
// Connection & Embed section's core interaction, reused verbatim rather
// than the broken EmbedShareTab.tsx pattern (see plans/).
const CopyField: React.FC<{ value: string; multiline?: boolean }> = ({ value, multiline }) => {
  const { t } = useT();
  const text = t.webWidget.embed;
  const copy = useCallback(() => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    notify.success(text.copied);
  }, [value, text]);

  return (
    <div className="flex items-start gap-2">
      <div
        className={`flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 font-mono text-xs text-gray-700 overflow-x-auto ${
          multiline ? "whitespace-pre" : "truncate"
        }`}
      >
        {value}
      </div>
      <button
        type="button"
        onClick={copy}
        className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors shrink-0"
        title={text.copy}
      >
        <Copy size={16} />
      </button>
    </div>
  );
};

type Platform = "html" | "wordpress" | "shopify" | "mobile";

// WordPress and Shopify are product names; the other tabs come from the
// dictionary. Menu and button names inside those products stay in English.
const PLATFORM_TABS: Platform[] = ["html", "wordpress", "shopify", "mobile"];

const WebWidgetEmbedGuide: React.FC<WebWidgetEmbedGuideProps> = ({ widgetKey }) => {
  const { t } = useT();
  const text = t.webWidget.embed;
  const tabLabels: Record<Platform, string> = { wordpress: "WordPress", shopify: "Shopify", ...text.tabs };
  const bodyTag = <code className="bg-gray-100 px-1 rounded">&lt;/body&gt;</code>;
  const [origin, setOrigin] = useState("");
  const [tab, setTab] = useState<Platform>("html");

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  // Absolute API + WS addresses: the snippet runs on the tenant's own site,
  // where our relative "/api/proxy" would point at the wrong domain.
  const urls = widgetEmbedUrls({
    apiUrl: process.env.NEXT_PUBLIC_API_URL,
    wsUrl: process.env.NEXT_PUBLIC_WS_URL,
  });
  const apiUrl = urls?.apiUrl ?? "";
  const wsUrl = urls?.wsUrl ?? "";

  const snippet = useMemo(() => {
    if (!origin || !apiUrl) return "";
    // data-locale is optional; defaults to "id" inside widget.js when absent.
    // Shown here so a tenant can switch the widget chrome to English ("en").
    return `<script\n  src="${origin}/widget.js"\n  data-widget-key="${widgetKey}"\n  data-api-url="${apiUrl}"\n  data-ws-url="${wsUrl}"\n  data-locale="id"\n  async\n></script>`;
  }, [origin, widgetKey, apiUrl, wsUrl]);

  return (
    <div className="space-y-8">
      {!urls && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
          <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800">
            {richText(text.noApi, {
              label: <strong>{text.noApiLabel}</strong>,
              variable: <code className="bg-amber-100 px-1 rounded">NEXT_PUBLIC_WS_URL</code>,
            })}
          </p>
        </div>
      )}

      {/* Connection & Embed */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-1">{text.title}</h3>
        <p className="text-xs text-gray-500 mb-4">
          {text.intro}
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              {text.widgetKey}
            </label>
            <CopyField value={widgetKey} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              {text.snippet}
            </label>
            <CopyField value={snippet} multiline />
          </div>
        </div>
      </div>

      {/* Installation Guide */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-1 flex items-center gap-2">
          <Globe size={16} className="text-gray-400" />
          {text.guideTitle}
        </h3>
        <p className="text-xs text-gray-500 mb-4">
          {text.guideIntro}
        </p>

        <div className="flex gap-1 border-b border-gray-200 mb-4 overflow-x-auto">
          {PLATFORM_TABS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                tab === id
                  ? "border-[#5479EE] text-[#5479EE]"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tabLabels[id]}
            </button>
          ))}
        </div>

        {tab === "html" && (
          <div className="space-y-3 text-sm text-gray-700">
            <p>{richText(text.html.step, { tag: bodyTag })}</p>
            <CopyField value={snippet} multiline />
            <p className="text-xs text-gray-500">
              {text.html.note}
            </p>
          </div>
        )}

        {tab === "wordpress" && (
          <div className="space-y-3 text-sm text-gray-700">
            <p>{text.wordpress.intro}</p>
            <ol className="list-decimal list-inside space-y-2">
              <li>
                {richText(text.wordpress.plugin, { plugin: <strong>Insert Headers and Footers</strong> })}
              </li>
              <li>
                {richText(text.wordpress.theme, {
                  menu: <strong>Appearance → Theme File Editor → footer.php</strong>,
                  tag: bodyTag,
                })}
              </li>
            </ol>
            <p className="text-xs text-gray-500">
              {text.wordpress.note}
            </p>
          </div>
        )}

        {tab === "shopify" && (
          <div className="space-y-3 text-sm text-gray-700">
            <ol className="list-decimal list-inside space-y-2">
              <li>{richText(text.shopify.themes, { menu: <strong>Online Store → Themes</strong> })}</li>
              <li>{richText(text.shopify.edit, { button: <strong>Edit code</strong> })}</li>
              <li>{richText(text.shopify.open, { file: <code className="bg-gray-100 px-1 rounded">layout/theme.liquid</code> })}</li>
              <li>{richText(text.shopify.paste, { tag: bodyTag, button: <strong>Save</strong> })}</li>
            </ol>
            <p className="text-xs text-gray-500">
              {text.shopify.note}
            </p>
          </div>
        )}

        {tab === "mobile" && (
          <div className="space-y-3 text-sm text-gray-700">
            <p>
              {text.mobile.body}
            </p>
            <p className="text-xs text-gray-500">
              {text.mobile.note}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WebWidgetEmbedGuide;
