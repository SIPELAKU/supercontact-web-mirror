"use client";

// components/whatsapp-marketing/broadcasting-wa/modals/BroadcastPickers.tsx
//
// The recipient, group and template pickers of the broadcast Create and Edit
// windows. Each searches on the server after a typing pause (`search`), so
// every recipient, group and template can be found, not only the first page
// that used to be loaded once and filtered in the browser.

import React, { useMemo, useState } from 'react';
import { Chip, type AutocompleteRenderGetTagProps } from '@mui/material';
import { AppAutocomplete } from '@/components/ui/app-autocomplete';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useWaRecipients } from '@/lib/hooks/useWaRecipients';
import { useGroupBroadcasts } from '@/lib/hooks/useGroupBroadcasts';
import { useBroadcastTemplates } from '@/lib/hooks/useBroadcastTemplates';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';
import type { BroadcastTemplate, GroupBroadcast, WaRecipient } from '@/lib/types/whatsapp-marketing';
import {
  PICKER_PAGE_SIZE,
  PICKER_SEARCH_DELAY,
  TEMPLATE_PAGE_SIZE,
  onlyResults,
  pickerOptions,
  visibleChips,
} from './broadcastAudience';

/** The typed text and the search sent, after the typing pause. */
function usePickerSearch() {
  const [search, setSearch] = useState('');
  const query = useDebounce(search.trim(), PICKER_SEARCH_DELAY);
  return { setSearch, query: query || undefined };
}

/** Chips for the first chosen rows, then one "+N more" chip. */
function useChosenChips<T>(label: (row: T) => string) {
  const { t, language } = useT();
  const form = t.waBroadcasts.form;
  return (value: T[], getTagProps: AutocompleteRenderGetTagProps) => {
    const { shown, hidden } = visibleChips(value);
    const chips: React.ReactNode[] = shown.map((row, index) => {
      const { key, ...tagProps } = getTagProps({ index });
      return <Chip key={key} variant="outlined" size="small" label={label(row)} {...tagProps} />;
    });
    if (hidden > 0) {
      chips.push(
        <Chip
          key="more"
          size="small"
          label={formatText(form.moreChosen, { count: hidden.toLocaleString(dateLocale(language)) })}
        />
      );
    }
    return chips;
  };
}

interface MultiPickerProps<T> {
  value: T[];
  onChange: (next: T[]) => void;
  /** While the chosen rows of a draft are still loading. */
  disabled?: boolean;
  placeholder?: string;
}

/** WhatsApp recipients, picked one by one. */
export function RecipientPicker({ value, onChange, disabled, placeholder }: MultiPickerProps<WaRecipient>) {
  const { t } = useT();
  const form = t.waBroadcasts.form;
  const { setSearch, query } = usePickerSearch();
  const { data, isFetching } = useWaRecipients({
    recipient_type: 'whatsapp',
    page: 1,
    limit: PICKER_PAGE_SIZE,
    search: query,
  });
  const results = useMemo(() => data?.data?.recipients ?? [], [data]);
  const options = useMemo(() => pickerOptions(results, value), [results, value]);
  const renderTags = useChosenChips<WaRecipient>((row) => row.name);

  return (
    <AppAutocomplete<WaRecipient, true, false, false>
      multiple
      isBgWhite
      disabled={disabled}
      loading={isFetching}
      options={options}
      filterOptions={onlyResults(results)}
      value={value}
      isOptionEqualToValue={(option, chosen) => option.id === chosen.id}
      getOptionLabel={(option) => (typeof option === 'string' ? option : `${option.name} (${option.phone_number})`)}
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          {`${option.name} (${option.phone_number})`}
        </li>
      )}
      onInputChange={(_event, next) => setSearch(next)}
      onChange={(_event, next) => onChange(next)}
      placeholder={placeholder ?? form.searchContacts}
      renderTags={renderTags}
    />
  );
}

/** Broadcast groups. */
export function GroupPicker({ value, onChange, disabled, placeholder }: MultiPickerProps<GroupBroadcast>) {
  const { t, language } = useT();
  const form = t.waBroadcasts.form;
  const { setSearch, query } = usePickerSearch();
  const { data, isFetching } = useGroupBroadcasts({ page: 1, limit: PICKER_PAGE_SIZE, search: query });
  const results = useMemo(() => data?.data?.broadcast_groups ?? [], [data]);
  const options = useMemo(() => pickerOptions(results, value), [results, value]);
  const renderTags = useChosenChips<GroupBroadcast>((row) => row.name);
  const label = (option: GroupBroadcast) =>
    pluralText(form.groupOption, option.recipient_count, dateLocale(language), { name: option.name });

  return (
    <AppAutocomplete<GroupBroadcast, true, false, false>
      multiple
      isBgWhite
      disabled={disabled}
      loading={isFetching}
      options={options}
      filterOptions={onlyResults(results)}
      value={value}
      isOptionEqualToValue={(option, chosen) => option.id === chosen.id}
      getOptionLabel={(option) => (typeof option === 'string' ? option : label(option))}
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          {label(option)}
        </li>
      )}
      onInputChange={(_event, next) => setSearch(next)}
      onChange={(_event, next) => onChange(next)}
      placeholder={placeholder ?? form.searchGroups}
      renderTags={renderTags}
    />
  );
}

/** A template's option text; one that is not Approved shows its status. */
export function templateLabel(template: Pick<BroadcastTemplate, 'friendly_name' | 'language' | 'whatsapp_approval_status'>): string {
  const base = `${template.friendly_name} (${template.language})`;
  return template.whatsapp_approval_status === 'Approved' ? base : `${base} — ${template.whatsapp_approval_status}`;
}

interface TemplatePickerProps {
  /** Templates belong to one WhatsApp account; nothing is listed without it. */
  accountId: string;
  templateId: string;
  /** The chosen template's detail, shown even when the search leaves it out. */
  selected?: BroadcastTemplate;
  onChange: (templateId: string) => void;
  disabled?: boolean;
}

/** One template of the sending account; only Approved ones can be chosen. */
export function TemplatePicker({ accountId, templateId, selected, onChange, disabled }: TemplatePickerProps) {
  const { t } = useT();
  const form = t.waBroadcasts.form;
  const { setSearch, query } = usePickerSearch();
  const { data, isFetching } = useBroadcastTemplates(
    { page: 1, limit: TEMPLATE_PAGE_SIZE, account_id: accountId || undefined, search: query },
    { enabled: !!accountId }
  );
  const results = useMemo(() => data?.data?.templates ?? [], [data]);
  const value =
    results.find((template) => template.id === templateId) ??
    (selected && selected.id === templateId ? selected : null);
  const options = value && !results.some((template) => template.id === value.id) ? [value, ...results] : results;

  return (
    <AppAutocomplete<BroadcastTemplate, false, false, false>
      isBgWhite
      disabled={disabled || !accountId}
      loading={isFetching}
      options={options}
      filterOptions={(all) => all}
      value={value}
      isOptionEqualToValue={(option, chosen) => option.id === chosen.id}
      getOptionLabel={(option) => (typeof option === 'string' ? option : templateLabel(option))}
      getOptionDisabled={(option) => option.whatsapp_approval_status !== 'Approved'}
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          {templateLabel(option)}
        </li>
      )}
      // A pick fills the box with the template's name: that is not a search.
      onInputChange={(_event, next, reason) => {
        if (reason === 'input' || reason === 'clear') setSearch(next);
      }}
      onClose={() => setSearch('')}
      onChange={(_event, next) => onChange(next?.id ?? '')}
      placeholder={!accountId ? form.chooseAccountFirst : form.chooseTemplate}
    />
  );
}
