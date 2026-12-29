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
} from '@mui/material';
import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { useCreateBroadcast } from '@/lib/hooks/useBroadcasts';
import { useBroadcastTemplateDetail } from '@/lib/hooks/useBroadcastTemplates';
import { useAccounts } from '@/lib/hooks/useOmnichannel';
import { notify } from '@/lib/notifications';
import { WaRecipient, GroupBroadcast } from '@/lib/types/whatsapp-marketing';
import NoWhatsAppAccountNotice from '../../NoWhatsAppAccountNotice';
import { hasNoWhatsAppAccount } from '../../whatsappAccount';
import { GroupPicker, RecipientPicker, TemplatePicker } from './BroadcastPickers';
import MessagePreview from '../../templates/create/MessagePreview';
import AccountSelect from '@/components/omnichannel/AccountSelect';
import { primaryContentType } from '@/lib/utils/whatsapp-template';
import { useT } from '@/lib/hooks/useT';
import { richText } from '@/lib/utils/richText';
import { formatText } from '@/lib/utils/language';

interface AddBroadcastModalProps {
  open: boolean;
  onClose: () => void;
  /** After a successful save only - `onClose` also runs on Cancel. */
  onSaved?: () => void;
}

export default function AddBroadcastModal({ open, onClose, onSaved }: AddBroadcastModalProps) {
  const { t } = useT();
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
  const accountsQuery = useAccounts('whatsapp');
  const waAccounts = accountsQuery.data;
  const accounts = waAccounts || [];
  // Without a WhatsApp account nothing here can be sent or saved: the window
  // says so and links to where one is connected.
  const noAccount = hasNoWhatsAppAccount(accountsQuery);
  // The template list waits for a resolved account (TemplatePicker), so
  // companies with 2+ accounts don't hit the "specify account_id" 400.
  const { data: templateDetailData, isLoading: isLoadingTemplateDetail } = useBroadcastTemplateDetail(templateId);

  // Auto-pick when there's exactly one WhatsApp account, so single-account
  // companies never see an extra required step.
  useEffect(() => {
    if (accounts.length === 1 && !accountId) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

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
              {noAccount && <NoWhatsAppAccountNotice />}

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
                  <TemplatePicker
                    accountId={accountId}
                    templateId={templateId}
                    selected={selectedTemplate}
                    onChange={(id) => {
                      setTemplateId(id);
                      setValidationErrors({});
                    }}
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
                  <RecipientPicker value={selectedContacts} onChange={setSelectedContacts} />
                ) : (
                  <GroupPicker value={selectedGroups} onChange={setSelectedGroups} />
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

              {(!templateId && !noAccount) && (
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
            disabled={createMutation.isPending || noAccount}
          >
            {form.saveDraft}
          </AppButton>
          <AppButton
            variantStyle="primary"
            onClick={() => handleSubmit('send')}
            isLoading={createMutation.isPending}
            disabled={!templateId || noAccount}
          >
            {form.send}
          </AppButton>
        </Box>
      </DialogActions>
    </Dialog>
  );
}
