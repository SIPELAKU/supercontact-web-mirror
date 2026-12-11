"use client";

// components/quotation/QuotationPriceListExplainer.tsx
//
// "Applicable price lists" (Phase 3, spec I6) - the collapsible panel that
// finally gives `usePriceListsForCustomer` a consumer. The hook shipped in
// Phase 2 with ZERO call sites; the price-source chip on a line can say WHICH
// list won, but once the chain is seven levels deep it cannot say why the
// other six did not.
//
// Everything here is the SERVER's answer. `/price-lists/for-customer` re-runs
// the same loader and the same candidate chain a quote does - which is why the
// explainer can never disagree with what the customer is actually charged -
// and it DERIVES the customer type, the segments and the regions itself rather
// than accepting them as parameters (spec F1). The only dimensions this panel
// sends are the ones the user picked on the form: the contact and the channel.
//
// Gated on `sales:config:manage`, which is what the endpoint requires. A
// seller without it sees nothing rather than a panel that 403s.

import { useState } from "react";
import { ChevronDown, ChevronRight, Info } from "lucide-react";
import { usePriceListsForCustomer } from "@/lib/hooks/usePriceLists";
import { usePermission } from "@/lib/hooks/usePermission";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

interface QuotationPriceListExplainerProps {
  contactId?: string | null;
  crmCompanyId?: string | null;
  salesChannelId?: string | null;
}

/** The server sends a CODE; an untranslated one still prints, rather than "". */
function labelOf(labels: Record<string, string>, code: string): string {
  return Object.prototype.hasOwnProperty.call(labels, code) ? labels[code] : code;
}

export default function QuotationPriceListExplainer({
  contactId,
  crmCompanyId,
  salesChannelId,
}: QuotationPriceListExplainerProps) {
  const { t } = useT();
  const text = t.quotationForm.explainer;
  const { can } = usePermission();
  const allowed = can("sales:config:manage");
  const [open, setOpen] = useState(false);

  const { data, isLoading, isError } = usePriceListsForCustomer(
    {
      contact_id: contactId || undefined,
      crm_company_id: crmCompanyId || undefined,
      sales_channel_id: salesChannelId || undefined,
    },
    // Only fetch once the panel is actually opened: this is an explainer, not
    // part of pricing, and the quote path already paid for the real answer.
    { enabled: allowed && open && Boolean(contactId || crmCompanyId) }
  );

  if (!allowed || (!contactId && !crmCompanyId)) return null;

  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-gray-700"
        aria-expanded={open}
      >
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        {text.title}
        <span className="ml-auto text-xs font-normal text-gray-400">
          {text.why}
        </span>
      </button>

      {open && (
        <div className="border-t border-gray-100 px-4 py-3 text-sm">
          {isLoading && <p className="text-gray-500">{text.calculating}</p>}
          {isError && (
            <p className="text-gray-500">{text.failed}</p>
          )}
          {data && (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-xs text-sky-900">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{text.info}</p>
              </div>

              <ul className="flex flex-col gap-1.5">
                {data.candidates.map((candidate, index) => (
                  <li
                    key={`${candidate.price_list.id}-${candidate.level}-${index}`}
                    className="flex flex-wrap items-center gap-x-2 gap-y-0.5"
                  >
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-600">
                      {labelOf(text.levels, String(candidate.level))}
                    </span>
                    <span
                      className={
                        candidate.is_candidate
                          ? "font-medium text-gray-900"
                          : "text-gray-400 line-through"
                      }
                    >
                      {candidate.price_list.name}
                    </span>
                    {/* "via segmen Korporat Jawa Barat" - the named target, not
                        just the level, which is the whole point of the
                        seven-level chain being legible. */}
                    {candidate.target?.label && (
                      <span className="text-xs text-gray-500">
                        {formatText(text.via, { label: candidate.target.label })}
                        {candidate.target.secondary ? ` (${candidate.target.secondary})` : ""}
                      </span>
                    )}
                    {!candidate.is_candidate && candidate.reason && (
                      <span className="text-xs text-gray-400">
                        ({labelOf(text.reasons, String(candidate.reason))})
                      </span>
                    )}
                  </li>
                ))}
                {data.candidates.length === 0 && (
                  <li className="text-gray-500">{text.none}</li>
                )}
              </ul>

              <p className="text-xs text-gray-500">
                {data.winning_price_list
                  ? formatText(text.winner, { name: data.winning_price_list.name })
                  : text.winnerBase}{" "}
                {data.override_allowed ? text.overrideAllowed : text.overrideBlocked}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
