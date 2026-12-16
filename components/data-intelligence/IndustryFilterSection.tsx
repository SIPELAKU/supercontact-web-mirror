"use client";

import { AppAutocomplete } from "@/components/ui/app-autocomplete";
import { INDUSTRY_OPTIONS } from "@/lib/data/company-intelligence-options";
import { useT } from "@/lib/hooks/useT";

interface IndustryFilterSectionProps {
    selectedIndustries: string[];
    onChange: (industries: string[]) => void;
}

export default function IndustryFilterSection({
    selectedIndustries,
    onChange,
}: IndustryFilterSectionProps) {
    const text = useT().t.dataIntelligence.filters;

    return (
        <div className="space-y-3">
            <AppAutocomplete
                multiple
                label={text.industry}
                options={INDUSTRY_OPTIONS}
                value={selectedIndustries}
                onChange={(event, newValue) => {
                    onChange(newValue);
                }}
                placeholder={text.industryPlaceholder}
                isBgWhite
            />
        </div>
    );
}
