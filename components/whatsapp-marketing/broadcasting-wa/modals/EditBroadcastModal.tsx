"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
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
import { useUpdateBroadcast } from '@/lib/hooks/useBroadcasts';
import { useBroadcastTemplateDetail } from '@/lib/hooks/useBroadcastTemplates';
import { useAccounts } from '@/lib/hooks/useOmnichannel';
import { notify } from '@/lib/notifications';
import { BroadcastCampaign, WaRecipient, GroupBroadcast, UpdateBroadcastData } from '@/lib/types/whatsapp-marketing';
import { GroupPicker, RecipientPicker, TemplatePicker } from './BroadcastPickers';
import { useChosenGroups, useChosenRecipients } from './useChosenAudience';
import MessagePreview from '../../templates/create/MessagePreview';
import AccountSelect from '@/components/omnichannel/AccountSelect';
import { primaryContentType } from '@/lib/utils/whatsapp-template';
import { useT } from '@/lib/hooks/useT';
import { formatText } from '@/lib/utils/language';

interface EditBroadcastModalProps {
  open: boolean;
  onClose: () => void;
  broadcast: BroadcastCampaign | null;
  /** After a successful save only - `onClose` also runs on Cancel. */
  onSaved?: () => void;
}

export default function EditBroadcastModal({ open, onClose, broadcast, onSaved }: EditBroadcastModalProps) {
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
  const updateMutation = useUpdateBroadcast();
  const { data: waAccounts } = useAccounts('whatsapp');
  const accounts = waAccounts || [];
  // The template list waits for a resolved account (TemplatePicker), so
  // companies with 2+ accounts don't hit the "specify account_id" 400.
  const { data: templateDetailData, isLoading: isLoadingTemplateDetail } = useBroadcastTemplateDetail(templateId);
  const selectedTemplate = templateDetailData?.data;

  // Everything the draft is sent to, loaded in full: saving replaces the
  // draft's list with what the pickers hold, so nothing may be missing. Only
  // its own source: for a group draft, contact_ids holds every group member.
  const savedSource = broadcast?.recipient_source || 'recipient';
  const chosenContactIds = savedSource === 'recipient' ? broadcast?.contact_ids ?? [] : [];
  const chosenGroupIds = savedSource === 'broadcast_group' ? broadcast?.broadcast_group_ids ?? [] : [];
  const chosenRecipients = useChosenRecipients(broadcast?.id, broadcast?.updated_at, open && chosenContactIds.length > 0);
  const chosenGroups = useChosenGroups(chosenGroupIds, broadcast?.updated_at, open && chosenGroupIds.length > 0);
  const loadingChosen =
    (chosenContactIds.length > 0 && chosenRecipients.isPending) ||
    (chosenGroupIds.length > 0 && chosenGroups.isPending);
  const chosenFailed =
    (chosenContactIds.length > 0 && chosenRecipients.isError) ||
    (chosenGroupIds.length > 0 && chosenGroups.isError);

  // Fill the form once per opening. The chosen rows are put in once they
  // have loaded, and only once, so the user's changes are never replaced.
  useEffect(() => {
    if (open && broadcast) {
      setName(broadcast.name || '');
      setAccountId(broadcast.account_id || '');
      setTemplateId(broadcast.template_id || '');
      setRecipientSource(broadcast.recipient_source || 'recipient');
      setVariables(broadcast.variables || {});
      setSelectedContacts([]);
      setSelectedGroups([]);
    }
  }, [open, broadcast]);

  const filledContacts = useRef(false);
  const filledGroups = useRef(false);
  useEffect(() => {
    if (!open) {
      filledContacts.current = false;
      filledGroups.current = false;
    }
  }, [open]);
  useEffect(() => {
    if (open && chosenRecipients.data && !filledContacts.current) {
      filledContacts.current = true;
      setSelectedContacts(chosenRecipients.data);
    }
  }, [open, chosenRecipients.data]);
  useEffect(() => {
    if (open && chosenGroups.data && !filledGroups.current) {
      filledGroups.current = true;
      setSelectedGroups(chosenGroups.data);
    }
  }, [open, chosenGroups.data]);

  // Identify variables from template content
  const templateVariables = useMemo(() => {
    if (!selectedTemplate) return [];
    const bodyStr = JSON.stringify(selectedTemplate.types);
    const matches = bodyStr.match(/{{(\d+)}}/g);
    if (!matches) return [];
    return Array.from(new Set(matches.map(m => m.replace(/[{}]/g, '')))).sort((a, b) => parseInt(a) - parseInt(b));
  }, [selectedTemplate]);

  // Sync variables state with template requirements
  useEffect(() => {
    if (templateVariables.length > 0) {
      setVariables(prev => {
        const nextVars = { ...prev };
        templateVariables.forEach(v => {
          if (nextVars[v] === undefined) {
            nextVars[v] = '';
          }
        });
        return nextVars;
      });
    }
  }, [templateVariables]);

  const handleClose = () => {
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
      for (const v of templateVariables) {
        if (!variables[v]?.trim()) {
          return formatText(form.errors.variableRequired, { n: v });
        }
        if (variables[v].includes('{{') && !variables[v].includes('||')) {
          return formatText(form.errors.variableDefault, { n: v });
        }
      }
    }
    return null;
  };

  const handleSubmit = async (action: 'send' | 'draft') => {
    // Saving before every chosen row is in would drop the missing ones.
    if (!broadcast || loadingChosen || chosenFailed) return;

    const errorMsg = validateForm(action);
    if (errorMsg) {
      setError(errorMsg);
      return;
    }

    setError(null);
    setValidationErrors({});

    const payload: UpdateBroadcastData = {
      name: name.trim(),
      account_id: accountId || undefined,
      template_id: templateId || null,
      action,
      recipient_source: recipientSource,
      contact_ids: recipientSource === 'recipient' ? selectedContacts.map(c => c.id) : [],
      broadcast_group_ids: recipientSource === 'broadcast_group' ? selectedGroups.map(g => g.id) : [],
      variables: variables,
    };

    try {
      await updateMutation.mutateAsync({ id: broadcast.id, data: payload });
      notify.success(formatText(form.toasts.updated, { name }));
      handleClose();
      onSaved?.();
    } catch (err: any) {
      if (err.data?.error?.code === 'TEMPLATE_VARIABLES_INVALID') {
        setValidationErrors(err.data.error.details || {});
        setError(form.errors.invalidVariables);
      } else {
        setError(err.message || form.errors.updateFailed);
      }
    }
  };

  const activeType = primaryContentType(selectedTemplate?.types) ?? null;
  const activeTemplateData = selectedTemplate && activeType ? selectedTemplate.types[activeType] : null;

  const previewData = useMemo(() => {
    if (!activeTemplateData) return null;
    const data = JSON.parse(JSON.stringify(activeTemplateData));

    const replaceVars = (text: string) => {
      if (!text || typeof text !== 'string') return text;
      let result = text;
      templateVariables.forEach(v => {
        const val = variables[v]?.trim();
        if (val) {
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

  if (!broadcast) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
      <DialogTitle>{form.editTitle}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={4} sx={{ mt: 0 }}>
          <Grid item xs={12} lg={selectedTemplate ? 7 : 12}>
            <Stack spacing={3}>
              {error && <Alert severity="error">{error}</Alert>}
              {chosenFailed && (
                <Alert
                  severity="error"
                  action={
                    <AppButton
                      variantStyle="outline"
                      size="small"
                      onClick={() => {
                        if (chosenRecipients.isError) chosenRecipients.refetch();
                        if (chosenGroups.isError) chosenGroups.refetch();
                      }}
                    >
                      {form.retry}
                    </AppButton>
                  }
                >
                  {form.chosenLoadFailed}
                </Alert>
              )}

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
                    {form.template} {isLoadingTemplateDetail && <CircularProgress size={16} sx={{ ml: 1 }} />}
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
                  <RecipientPicker
                    value={selectedContacts}
                    onChange={setSelectedContacts}
                    disabled={loadingChosen || chosenFailed}
                    placeholder={loadingChosen ? form.loadingChosen : undefined}
                  />
                ) : (
                  <GroupPicker
                    value={selectedGroups}
                    onChange={setSelectedGroups}
                    disabled={loadingChosen || chosenFailed}
                    placeholder={loadingChosen ? form.loadingChosen : undefined}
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
                  </Box>
                </>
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
            isLoading={updateMutation.isPending}
            disabled={loadingChosen || chosenFailed}
          >
            {form.updateDraft}
          </AppButton>
          <AppButton
            variantStyle="primary"
            onClick={() => handleSubmit('send')}
            isLoading={updateMutation.isPending}
            disabled={!templateId || loadingChosen || chosenFailed}
          >
            {form.updateSend}
          </AppButton>
        </Box>
      </DialogActions>
    </Dialog>
  );
}
