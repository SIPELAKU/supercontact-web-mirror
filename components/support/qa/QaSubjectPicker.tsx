"use client";

import { useState } from "react";
import { AppAutocomplete } from "@/components/ui/app-autocomplete";
import type { QaSubjectItem, QaSubjectType } from "@/lib/api/qa";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useQaSubjects } from "@/lib/hooks/useQa";
import { useT } from "@/lib/hooks/useT";
import { dateLocale } from "@/lib/utils/language";
import { optionsWithPicked, searchAfterInput, subjectDetails, subjectLabel, subjectTitle } from "./qaSubjects";

/**
 * Pick the ticket or conversation to review: the newest are listed, typing
 * searches the whole company (the API searches; nothing is filtered here).
 */
export function QaSubjectPicker({
    subjectType,
    value,
    onChange,
    enabled = true,
}: {
    subjectType: QaSubjectType;
    value: QaSubjectItem | null;
    onChange: (subject: QaSubjectItem | null) => void;
    enabled?: boolean;
}) {
    const { t, language } = useT();
    const text = t.qa.form;
    const [query, setQuery] = useState("");
    const search = useDebounce(query, 300);
    const { data, isFetching, isError, error } = useQaSubjects(subjectType, search, enabled);
    const options = optionsWithPicked(value, data ?? []);
    const detailOptions = { channels: t.workspace.channels, agent: text.subjectAgent, locale: dateLocale(language) };

    return (
        <AppAutocomplete<QaSubjectItem, false, false, false>
            isBgWhite
            options={options}
            value={value}
            placeholder={text.subjectSearch[subjectType]}
            getOptionLabel={(option) => subjectLabel(option, text.subjectNoTitle)}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            filterOptions={(all) => all}
            onChange={(_e, picked) => onChange(picked)}
            onInputChange={(_e, input, reason) => setQuery((current) => searchAfterInput(current, input, reason))}
            loading={isFetching}
            noOptionsText={isError ? error?.message || text.subjectLoadFailed : text.subjectNoMatch[subjectType]}
            renderOption={(props, option) => {
                const { key: _key, ...rest } = props as typeof props & { key?: string };
                const title = subjectTitle(option, text.subjectNoTitle);
                const details = subjectDetails(option, detailOptions);
                // A long title is cut (the whole of it on hover); the details wrap, so the date stays.
                return (
                    <li key={option.id} {...rest}>
                        <div className="min-w-0">
                            <p className="truncate text-sm text-gray-800" title={title}>{title}</p>
                            {details && <p className="break-words text-xs text-gray-500">{details}</p>}
                        </div>
                    </li>
                );
            }}
        />
    );
}
