"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import type { PageDetectionMode } from "@/lib/utils/pageDetection";
import { useT } from "@/lib/hooks/useT";
import { richText } from "@/lib/utils/richText";

// Settings > Web Widget > Page detection. Only Off and URL for now: other
// modes are still being discussed, so none is hinted at here.
interface PageDetectionSettingsProps {
  value: PageDetectionMode;
  onChange: (mode: PageDetectionMode) => void;
}

export default function PageDetectionSettings({ value, onChange }: PageDetectionSettingsProps) {
  const { t } = useT();
  const text = t.webWidget.pageDetection;
  const options: { value: PageDetectionMode; label: string; description: string }[] = [
    { value: "off", label: text.off, description: text.offHint },
    { value: "url", label: "URL", description: text.urlHint },
  ];
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label={text.mode} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                selected ? "border-[#5479EE] bg-[#5479EE]/5" : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  selected ? "border-[#5479EE]" : "border-gray-300"
                }`}
              >
                {selected && <span className="h-2 w-2 rounded-full bg-[#5479EE]" />}
              </span>
              <span>
                <span className="block text-sm font-medium text-gray-900">{opt.label}</span>
                <span className="block text-xs text-gray-500">{opt.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      {value === "url" && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
          <div className="space-y-1.5 text-xs text-amber-800">
            <p>
              {richText(text.matchNote, {
                exactly: <strong>{text.exactly}</strong>,
                mark: <code>?</code>,
                first: <code>https://example.com/product-a</code>,
                second: <code>https://example.com/product-a?utm_source=fb</code>,
              })}
            </p>
            <Link
              href="/knowledge-base"
              className="inline-flex items-center gap-1 font-semibold text-amber-900 hover:underline"
            >
              {text.setUrls}
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
