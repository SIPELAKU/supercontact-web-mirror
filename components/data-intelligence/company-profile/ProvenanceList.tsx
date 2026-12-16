"use client";

import { Info } from "lucide-react";
import { GoogleAttributionTag } from "@/components/data-intelligence/GoogleAttributionTag";
import { CompanyProfile360 } from "@/lib/types/company-intelligence";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, valueLabel } from "@/lib/utils/language";

interface ProvenanceListProps {
    fieldProvenance: CompanyProfile360["fieldProvenance"];
}

// D3: was ProvenanceDrawer (a 380px slide-out) - now the Company 360
// profile's "Sources" tab content directly, full width and one click
// closer (no longer behind a small "View data sources" text link).
export default function ProvenanceList({ fieldProvenance }: ProvenanceListProps) {
    const { t, language } = useT();
    const text = t.companyDetail.provenance;
    const tiers: Record<string, string> = t.dataIntelligence.confidence;
    const entries = Object.entries(fieldProvenance || {});

    if (entries.length === 0) {
        return (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-gray-200 bg-white py-16 text-center text-sm text-gray-400">
                <Info size={24} />
                {text.empty}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map(([field, info]) => (
                <div key={field} className="rounded-lg border border-gray-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-800">
                            {valueLabel(text.fields, field)}
                        </span>
                        {info?.confidence && tiers[info.confidence] && (
                            <span className="text-[10px] uppercase tracking-wide text-gray-400">
                                {tiers[info.confidence]}
                            </span>
                        )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-gray-500">
                        <span>{valueLabel(text.sources, info?.source) || text.unknown}</span>
                        <GoogleAttributionTag source={info?.source} />
                    </div>
                    {info?.collected_at && (
                        <p className="mt-1 text-[11px] text-gray-400">
                            {formatText(text.collected, {
                                date: new Date(info.collected_at).toLocaleDateString(dateLocale(language)),
                            })}
                        </p>
                    )}
                </div>
            ))}
        </div>
    );
}
