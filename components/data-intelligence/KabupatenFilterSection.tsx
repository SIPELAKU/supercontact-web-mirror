"use client";

import { AppAutocomplete } from "@/components/ui/app-autocomplete";
import { useT } from "@/lib/hooks/useT";

interface KabupatenFilterSectionProps {
    selectedKabupaten: string[];
    onChange: (kabupaten: string[]) => void;
}

// Free text, unlike LocationFilterSection's fixed province list - there is
// no bounded set of kabupaten/kota to offer as options. Typing a name here
// also narrows the live Google Maps search to that place (not just the
// province), so this doubles as "search Maps for this specific kabupaten"
// alongside filtering companies already saved with it.
export default function KabupatenFilterSection({
    selectedKabupaten,
    onChange,
}: KabupatenFilterSectionProps) {
    const text = useT().t.dataIntelligence.filters;

    return (
        <div className="space-y-3">
            <AppAutocomplete
                multiple
                freeSolo
                options={[]}
                label={text.regency}
                value={selectedKabupaten}
                onChange={(event, newValue) => {
                    onChange(newValue as string[]);
                }}
                placeholder={text.regencyPlaceholder}
                helperText={text.regencyHelp}
                isBgWhite
            />
        </div>
    );
}
