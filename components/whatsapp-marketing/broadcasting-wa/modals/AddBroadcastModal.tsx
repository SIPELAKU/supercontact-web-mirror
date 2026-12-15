"use client";

import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Stack,
  Alert,
  Divider,
  Grid,
  CircularProgress,
  Chip
} from '@mui/material';
import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { AppSelect } from '@/components/ui/app-select';
import { AppAutocomplete } from '@/components/ui/app-autocomplete';
import { useCreateBroadcast } from '@/lib/hooks/useBroadcasts';
import { useBroadcastTemplates, useBroadcastTemplateDetail } from '@/lib/hooks/useBroadcastTemplates';
import { useWaRecipients } from '@/lib/hooks/useWaRecipients';
import { useGroupBroadcasts } from '@/lib/hooks/useGroupBroadcasts';
import { useAccounts } from '@/lib/hooks/useOmnichannel';
import { notify } from '@/lib/notifications';
import { BroadcastTemplate, WaRecipient, GroupBroadcast, BroadcastTemplateType } from '@/lib/types/whatsapp-marketing';
import MessagePreview from '../../templates/create/MessagePreview';
import AccountSelect from '@/components/omnichannel/AccountSelect';
import { primaryContentType } from '@/lib/utils/whatsapp-template';
import { useT } from '@/lib/hooks/useT';
import { richText } from '@/lib/utils/richText';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';

interface AddBroadcastModalProps {
  open: boolean;
  onClose: () => void;
  /** After a successful save only - `onClose` also runs on Cancel. */
  onSaved?: () => void;
}

export default function AddBroadcastModal({ open, onClose, onSaved }: AddBroadcastModalProps) {
  const { t, language } = useT();
  const form = t.waBroadcasts.form;
  // Form State
  const [name, setName] = useState('');
  const [accountId, setAccountId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [recipientSource, setRecipientSource] = useState<'recipient' | 'broadcast_group'>('recipient');
  const [selectedContacts, setSelectedContacts] = useState<WaRecipient[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<GroupBroadcast[]>([]);
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, any>>({});

  // API Hooks
  const createMutation = useCreateBroadcast();
  const { data: waAccounts } = useAccounts('whatsapp');
  const accounts = waAccounts || [];
  // Templates belong to a specific WhatsApp account - wait for a resolved
  // account before fetching so companies with 2+ accounts don't hit the
  // backend's "specify account_id" 400 with an empty picker still showing.
  const { data: templatesData, isLoading: isLoadingTemplates } = useBroadcastTemplates(
    { page: 1, limit: 100, account_id: accountId || undefined },
    { enabled: !!accountId }
  );
  const { data: templateDetailData, isLoading: isLoadingTemplateDetail } = useBroadcastTemplateDetail(templateId);
  const { data: recipientsData, isLoading: isLoadingRecipients } = useWaRecipients({ recipient_type: 'whatsapp', page: 1, limit: 1000 });
  const { data: groupsData, isLoading: isLoadingGroups } = useGroupBroadcasts({ page: 1, limit: 1000 });

  // Auto-pick when there's exactly one WhatsApp account, so single-account
  // companies never see an extra required step.
  useEffect(() => {
    if (accounts.length === 1 && !accountId) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  const templates = templatesData?.data?.templates || [];
  const allContacts = recipientsData?.data?.recipients || [];
  const allGroups = groupsData?.data?.broadcast_groups || [];
  const selectedTemplate = templateDetailData?.data;

  // Identify variables from template content
  const templateVariables = useMemo(() => {
    if (!selectedTemplate) return [];
    const bodyStr = JSON.stringify(selectedTemplate.types);
    const matches = bodyStr.match(/{{(\d+)}}/g);
    if (!matches) return [];
    return Array.from(new Set(matches.map(m => m.replace(/[{}]/g, '')))).sort((a, b) => parseInt(a) - parseInt(b));
  }, [selectedTemplate]);

  // Reset variables when template changes
  useEffect(() => {
    const nextVars: Record<string, string> = {};
    templateVariables.forEach(v => {
      nextVars[v] = variables[v] || '';
    });
    setVariables(nextVars);
  }, [templateVariables]);

  const handleClose = () => {
    setName('');
    setAccountId(accounts.length === 1 ? accounts[0].id : '');
    setTemplateId('');
    setRecipientSource('recipient');
    setSelectedContacts([]);
    setSelectedGroups([]);
    setVariables({});
    setError(null);
    setValidationErrors({});
    onClose();
  };

  const validateForm = (action: 'send' | 'draft') => {
    if (!name.trim()) return form.errors.nameRequired;
    if (accounts.length > 1 && !accountId) return form.errors.accountRequired;
    if (recipientSource === 'recipient' && selectedContacts.length === 0) return form.errors.contactsRequired;
    if (recipientSource === 'broadcast_group' && selectedGroups.length === 0) return form.errors.groupsRequired;

    if (action === 'send') {
      if (!templateId) return form.errors.templateRequired;
      if (selectedTemplate && selectedTemplate.whatsapp_approval_status !== 'Approved') {
        return formatText(form.errors.notApproved, { status: selectedTemplate.whatsapp_approval_status });
      }

      // Check for missing variables
      for (const v of templateVariables) {
        if (!variables[v]?.trim()) {
          return formatText(form.errors.variableRequired, { n: v });
        }
        // Placeholder validation: check for ||Default if it contains {{...}}
        if (variables[v].includes('{{') && !variables[v].includes('||')) {
          return formatText(form.errors.variableDefault, { n: v });
        }
      }
    }
    return null;
  };

  const handleSubmit = async (action: 'send' | 'draft') => {
    const errorMsg = validateForm(action);
    if (errorMsg) {
      setError(errorMsg);
      return;
    }

    setError(null);
    setValidationErrors({});

    const payload = {
      name: name.trim(),
      account_id: accountId || undefined,
      template_id: templateId || null,
      action,
      recipient_source: recipientSource,
      contact_ids: recipientSource === 'recipient' ? selectedContacts.map(c => c.id) : undefined,
      broadcast_group_ids: recipientSource === 'broadcast_group' ? selectedGroups.map(g => g.id) : undefined,
      variables: variables,
    };

    try {
      await createMutation.mutateAsync(payload);
      notify.success(formatText(action === 'send' ? form.toasts.queued : form.toasts.savedDraft, { name }));
      handleClose();
      onSaved?.();
    } catch (err: any) {
      if (err.data?.error?.code === 'TEMPLATE_VARIABLES_INVALID') {
        const details = err.data.error.details;
        setValidationErrors(details);
        setError(form.errors.invalidVariables);
      } else {
        setError(err.message || form.errors.createFailed);
      }
    }
  };

  const activeType = primaryContentType(selectedTemplate?.types) ?? null;
  const activeTemplateData = selectedTemplate && activeType ? selectedTemplate.types[activeType] : null;

  const previewData = useMemo(() => {
    if (!activeTemplateData) return null;

    // Deep clone to avoid mutating the original
    const data = JSON.parse(JSON.stringify(activeTemplateData));

    const replaceVars = (text: string) => {
      if (!text || typeof text !== 'string') return text;
      let result = text;
      templateVariables.forEach(v => {
        const val = variables[v]?.trim();
        if (val) {
          // We wrap it in a span-like structure or just replace it?
          // MessagePreview.tsx splits by {{n}}, so if we replace it, it will just show the text.
          result = result.split(`{{${v}}}`).join(val);
        }
      });
      return result;
    };

    if (data.body) data.body = replaceVars(data.body);
    if (data.media && data.media[0]) data.media[0] = replaceVars(data.media[0]);
    if (data.actions) {
      data.actions = data.actions.map((act: any) => ({
        ...act,
        title: replaceVars(act.title),
        url: replaceVars(act.url)
      }));
    }
    if (data.fallback_text) data.fallback_text = replaceVars(data.fallback_text);

    return data;
  }, [activeTemplateData, variables, templateVariables]);

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
      <DialogTitle>{form.createTitle}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={4} sx={{ mt: 0 }}>
          <Grid item xs={12} lg={selectedTemplate ? 7 : 12}>
            <Stack spacing={3}>
              {error && <Alert severity="error">{error}</Alert>}

              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <AppInput
                    label={form.name}
                    required
                    isBgWhite
                    fullWidth
                    placeholder={form.namePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Grid>
                {accounts.length > 1 && (
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                      {form.sendFrom} <span className="text-red-500">*</span>
                    </Typography>
                    <AccountSelect
                      accounts={accounts}
                      value={accountId}
                      onChange={(id) => {
                        setAccountId(id);
                        setTemplateId('');
                      }}
                      placeholder={form.chooseAccount}
                    />
                  </Grid>
                )}
                <Grid item xs={12} md={6}>
                  <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                    {form.template} {createMutation.isPending && <CircularProgress size={16} sx={{ ml: 1 }} />}
                  </Typography>
                  <AppSelect
                    isBgWhite
                    fullWidth
                    value={templateId}
                    onChange={(e) => {
                      setTemplateId(e.target.value as string);
                      setValidationErrors({});
                    }}
                    options={templates.map(t => ({
                      value: t.id,
                      label: t.whatsapp_approval_status === 'Approved'
                        ? `${t.friendly_name} (${t.language})`
                        : `${t.friendly_name} (${t.language}) — ${t.whatsapp_approval_status}`,
                      disabled: t.whatsapp_approval_status !== 'Approved',
                    }))}
                    placeholder={
                      !accountId
                        ? form.chooseAccountFirst
                        : isLoadingTemplates ? form.loadingTemplates : form.chooseTemplate
                    }
                    disabled={isLoadingTemplates || !accountId}
                  />
                </Grid>
              </Grid>

              <Divider />

              <Box>
                <Typography variant="body2" sx={{ mb: 2, fontWeight: 500 }}>
                  {form.audience} <span className="text-red-500">*</span>
                </Typography>
                <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
                  <AppButton
                    variantStyle={recipientSource === 'recipient' ? 'primary' : 'outline'}
                    onClick={() => setRecipientSource('recipient')}
                    size="small"
                  >
                    {form.individual}
                  </AppButton>
                  <AppButton
                    variantStyle={recipientSource === 'broadcast_group' ? 'primary' : 'outline'}
                    onClick={() => setRecipientSource('broadcast_group')}
                    size="small"
                  >
                    {form.groups}
                  </AppButton>
                </Stack>

                {recipientSource === 'recipient' ? (
                  <AppAutocomplete
                    multiple
                    options={allContacts}
                    getOptionLabel={(option: string | WaRecipient) => typeof option === 'string' ? option : `${option.name} (${option.phone_number})`}
                    value={selectedContacts}
                    onChange={(_, newValue) => setSelectedContacts(newValue as WaRecipient[])}
                    placeholder={isLoadingRecipients ? form.loadingContacts : form.searchContacts}
                    isBgWhite
                    renderTags={(value, getTagProps) =>
                      value.map((option, index) => (
                        <Chip
                          variant="outlined"
                          label={typeof option === 'string' ? option : (option as WaRecipient).name}
                          {...getTagProps({ index })}
                          size="small"
                        />
                      ))
                    }
                  />
                ) : (
                  <AppAutocomplete
                    multiple
                    options={allGroups}
                    getOptionLabel={(option: string | GroupBroadcast) =>
                      typeof option === 'string'
                        ? option
                        : pluralText(form.groupOption, option.recipient_count, dateLocale(language), { name: option.name })
                    }
                    value={selectedGroups}
                    onChange={(_, newValue) => setSelectedGroups(newValue as GroupBroadcast[])}
                    placeholder={isLoadingGroups ? form.loadingGroups : form.searchGroups}
                    isBgWhite
                    renderTags={(value, getTagProps) =>
                      value.map((option, index) => (
                        <Chip
                          variant="outlined"
                          label={typeof option === 'string' ? option : (option as GroupBroadcast).name}
                          {...getTagProps({ index })}
                          size="small"
                        />
                      ))
                    }
                  />
                )}
              </Box>

              {(templateId && templateVariables.length > 0) && (
                <>
                  <Divider />
                  <Box>
                    <Typography variant="body2" sx={{ mb: 2, fontWeight: 500 }}>
                      {form.variablesTitle}
                    </Typography>
                    {isLoadingTemplateDetail ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CircularProgress size={20} />
                        <Typography variant="caption">{form.fetchingVariables}</Typography>
                      </Box>
                    ) : (
                      <Grid container spacing={2}>
                        {templateVariables.map(v => (
                          <Grid item xs={12} key={v}>
                            <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                              {formatText(form.variable, { n: v })}
                            </Typography>
                            <AppInput
                              fullWidth
                              size="small"
                              placeholder={form.variablePlaceholder}
                              value={variables[v] || ''}
                              onChange={(e) => setVariables({ ...variables, [v]: e.target.value })}
                              error={!!validationErrors[v]}
                              helperText={validationErrors[v]?.message}
                            />
                          </Grid>
                        ))}
                      </Grid>
                    )}
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="caption" color="text.secondary">
                        {richText(form.placeholdersHint, {
                          examples: (
                            <>
                              <code>&#123;&#123;contact.name||Default&#125;&#125;</code>,{' '}
                              <code>&#123;&#123;user.fullname||Default&#125;&#125;</code>
                            </>
                          ),
                          default: <code>||Default</code>,
                        })}
                      </Typography>
                    </Box>
                  </Box>
                </>
              )}

              {(!templateId && !isLoadingTemplates) && (
                <Alert severity="warning">
                  {form.noTemplate}
                </Alert>
              )}
            </Stack>
          </Grid>

          {selectedTemplate && activeType && previewData && (
            <Grid
              item
              xs={12}
              lg={5}
              sx={{
                borderLeft: { lg: '1px solid #E5E7EB' },
                pl: { lg: 4 }
              }}
            >
              <Box sx={{ position: 'sticky', top: 0 }}>
                <MessagePreview
                  type={activeType}
                  formData={previewData}
                />
              </Box>
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
        <AppButton variantStyle="outline" onClick={handleClose}>
          {form.cancel}
        </AppButton>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <AppButton
            variantStyle="outline"
            onClick={() => handleSubmit('draft')}
            disabled={createMutation.isPending}
          >
            {form.saveDraft}
          </AppButton>
          <AppButton
            variantStyle="primary"
            onClick={() => handleSubmit('send')}
            isLoading={createMutation.isPending}
            disabled={!templateId}
          >
            {form.send}
          </AppButton>
        </Box>
      </DialogActions>
    </Dialog>
  );
}
