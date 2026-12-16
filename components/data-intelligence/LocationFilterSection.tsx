"use client";

import { AppAutocomplete } from "@/components/ui/app-autocomplete";
import { LOCATION_OPTIONS } from "@/lib/data/company-intelligence-options";
import { useT } from "@/lib/hooks/useT";

interface LocationFilterSectionProps {
    selectedLocations: string[];
    onChange: (locations: string[]) => void;
}

export default function LocationFilterSection({
    selectedLocations,
    onChange,
}: LocationFilterSectionProps) {
    const text = useT().t.dataIntelligence.filters;

    return (
        <div className="space-y-3">
            <AppAutocomplete
                multiple
                label={text.location}
                options={LOCATION_OPTIONS}
                value={selectedLocations}
                onChange={(event, newValue) => {
                    onChange(newValue);
                }}
                placeholder={text.locationPlaceholder}
                isBgWhite
            />
        </div>
    );
}
