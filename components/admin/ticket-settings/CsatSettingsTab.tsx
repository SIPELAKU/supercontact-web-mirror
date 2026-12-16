"use client";

// Settings > Support > CSAT. Two independently permission-gated sections:
//   - Config (enable toggle + cooldown days), gated on support:csat:manage.
//   - Recent responses (avg rating + table), gated on support:csat:view.
// Mirrors the config-form + save shape of SignatureSettingsTab and the
// card styling used across the ticket-settings tabs.

import { useEffect, useMemo, useState } from "react";
import { Switch } from "@mui/material";
import { Star } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { EmptyState } from "@/components/ui/empty-state";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText } from "@/lib/utils/language";
import { usePermission } from "@/lib/hooks/usePermission";
import {
  useCsatConfig,
  useUpdateCsatConfig,
  useCsatResponses,
} from "@/lib/hooks/useCsatAdmin";
import type { CsatResponse } from "@/lib/api/csat-admin";

const RATING_FACE: Record<number, string> = { 1: "😠", 2: "😕", 3: "😐", 4: "🙂", 5: "😍" };

function formatDateTime(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString(locale);
}

function ConfigSection() {
  const { t } = useT();
  const text = t.ticketSettings.csat;
  const common = t.ticketSettings.common;
  const { data, isLoading } = useCsatConfig();
  const saveMutation = useUpdateCsatConfig();

  const [enabled, setEnabled] = useState(false);
  const [cooldown, setCooldown] = useState<string>("30");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (hydrated || isLoading || !data) return;
    setEnabled(!!data.csat_enabled);
    setCooldown(String(data.csat_cooldown_days ?? 30));
    setHydrated(true);
  }, [data, isLoading, hydrated]);

  const handleSave = async () => {
    const days = Number.parseInt(cooldown, 10);
    if (Number.isNaN(days) || days < 0) {
      notify.warning(common.validationTitle, {
        description: text.cooldownInvalid,
      });
      return;
    }
    try {
      await saveMutation.mutateAsync({ csat_enabled: enabled, csat_cooldown_days: days });
      notify.success(text.saved);
    } catch (error: any) {
      notify.error(common.errorTitle, { description: error?.message || text.saveFailed });
    }
  };

  return (
    <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <p className="text-sm text-gray-500">{text.description}</p>

      {isLoading ? (
        <p className="text-sm text-gray-400">{text.loading}</p>
      ) : (
        <div className="max-w-xl space-y-5">
          <label className="flex items-center gap-3 text-sm text-gray-700">
            <Switch
              size="small"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              inputProps={{ "aria-label": text.enable }}
            />
            {text.enable}
          </label>

          <div className="max-w-xs">
            <AppInput
              isBgWhite
              type="number"
              label={text.cooldown}
              inputProps={{ min: 0 }}
              value={cooldown}
              onChange={(e) => setCooldown(e.target.value)}
            />
            <p className="mt-1 text-xs text-gray-400">{text.cooldownHint}</p>
          </div>

          <div>
            <AppButton
              onClick={handleSave}
              disabled={saveMutation.isPending}
              isLoading={saveMutation.isPending}
            >
              {text.save}
            </AppButton>
          </div>
        </div>
      )}
    </div>
  );
}

function ResponsesSection() {
  const { t, language } = useT();
  const text = t.ticketSettings.csat.responses;
  const { data, isLoading, isError, refetch } = useCsatResponses({ limit: 50, offset: 0 });

  const items: CsatResponse[] = data?.items ?? [];
  const avg = data?.avg_rating ?? 0;
  const count = data?.count ?? 0;

  const avgLabel = useMemo(() => (avg > 0 ? avg.toFixed(2) : "-"), [avg]);

  return (
    <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900">{text.title}</h2>
          <p className="text-sm text-gray-500">{text.description}</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-indigo-50 px-4 py-2">
          <Star size={18} className="text-indigo-500" />
          <span className="text-2xl font-bold text-indigo-600">{avgLabel}</span>
          <span className="text-xs text-gray-500">
            {count > 0 ? formatText(text.averageOf, { count }) : text.average}
          </span>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-400">{text.loading}</p>
      ) : isError ? (
        <div className="space-y-3 py-6 text-center">
          <p className="text-sm text-red-500">{text.loadFailed}</p>
          <AppButton variantStyle="outline" onClick={() => refetch()}>
            {text.retry}
          </AppButton>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Star}
          title={text.empty}
          description={text.emptyDescription}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs font-medium uppercase tracking-wide text-gray-400">
                <th className="py-2 pr-4">{text.rating}</th>
                <th className="py-2 pr-4">{text.agent}</th>
                <th className="py-2 pr-4">{text.channel}</th>
                <th className="py-2 pr-4">{text.comment}</th>
                <th className="py-2 pr-4">{text.answered}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-b border-gray-50 align-top text-gray-700">
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span className="mr-1 text-lg" aria-hidden>
                      {RATING_FACE[r.rating] ?? ""}
                    </span>
                    <span className="font-medium">{r.rating}/5</span>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">{r.agent_name || "-"}</td>
                  <td className="py-3 pr-4 whitespace-nowrap capitalize">
                    {r.channel_type || "-"}
                  </td>
                  <td className="py-3 pr-4 max-w-xs">
                    {r.comment ? (
                      <span className="block whitespace-pre-wrap break-words text-gray-600">
                        {r.comment}
                      </span>
                    ) : (
                      <span className="text-gray-300">-</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap text-gray-500">
                    {formatDateTime(r.answered_at, dateLocale(language))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function CsatSettingsTab() {
  const { t } = useT();
  const { can } = usePermission();
  const canManage = can("support:csat:manage");
  const canView = can("support:csat:view");

  return (
    <div className="space-y-6">
      {canManage && <ConfigSection />}
      {canView && <ResponsesSection />}
      {!canManage && !canView && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500 shadow-sm">
          {t.ticketSettings.csat.noAccess}
        </div>
      )}
    </div>
  );
}
