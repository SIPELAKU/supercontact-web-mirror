// components/whatsapp-marketing/templates/create/CreateTemplateClient.tsx
"use client";

import { useState, useCallback, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Stack, Grid, Box, Typography } from '@mui/material';
import PageHeader from '@/components/ui/page-header';
import { AppButton } from '@/components/ui/app-button';
import { notify } from '@/lib/notifications';
import { useCreateBroadcastTemplate } from '@/lib/hooks/useBroadcastTemplates';
import { useAccounts } from '@/lib/hooks/useOmnichannel';
import GeneralInfoCard from './GeneralInfoCard';
import ContentTypeSelector from './ContentTypeSelector';
import TemplateFormContent from './TemplateFormContent';
import MessagePreview from './MessagePreview';
import AddVariableSamplesModal from './AddVariableSamplesModal';
import AccountSelect from '@/components/omnichannel/AccountSelect';
import { BroadcastTemplateType, CreateBroadcastTemplateData } from '@/lib/types/whatsapp-marketing';
import { useSelectedWaAccount, templatesListHref } from '@/lib/hooks/useSelectedWaAccount';
import { useT } from '@/lib/hooks/useT';
import NoWhatsAppAccountNotice from '../../NoWhatsAppAccountNotice';
import { hasNoWhatsAppAccount } from '../../whatsappAccount';

export default function CreateTemplateClient() {
  const router = useRouter();
  const { t, nav } = useT();
  const text = t.waTemplateForm.page;
  const mutation = useCreateBroadcastTemplate();
  const accountsQuery = useAccounts('whatsapp');
  const waAccounts = accountsQuery.data;
  // Same remembered scope as the list: arriving from a sender's list pre-selects
  // that sender, and saving returns to it.
  const { accountId, setAccountId, accounts } = useSelectedWaAccount(waAccounts);
  // A template belongs to a WhatsApp account: without one the page says so
  // instead of failing on Create.
  const noAccount = hasNoWhatsAppAccount(accountsQuery);

  // Basic info state
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('en');
  const [selectedType, setSelectedType] = useState<BroadcastTemplateType>('twilio/text');

  // Dynamic form state
  const [typeData, setTypeData] = useState<Record<BroadcastTemplateType, any>>({
    'twilio/text': { body: '' },
    'twilio/media': { body: '', media: [] },
    'twilio/call-to-action': { body: '', actions: [] },
  } as any);
  const [variables, setVariables] = useState<Record<string, string>>({});

  const [isModalOpen, setIsModalOpen] = useState(false);

  const activeFormData = useMemo(() => {
    return typeData[selectedType] || {};
  }, [typeData, selectedType]);

  const hasVariables = useMemo(() => {
    const bodyStr = JSON.stringify(activeFormData);
    return /{{(\d+)}}/.test(bodyStr);
  }, [activeFormData]);

  const handleFormDataChange = (newData: any) => {
    setTypeData({
      ...typeData,
      [selectedType]: newData
    });
  };

  const handleCreate = async (samples?: Record<string, string>) => {
    if (!name) {
      notify.error(text.toasts.nameRequired);
      return;
    }
    if (!accountId) {
      notify.error(text.toasts.accountRequired);
      return;
    }

    // Capture standard variables if no samples provided
    const finalVariables: Record<string, string> = { ...variables };
    const bodyStr = JSON.stringify(activeFormData);
    const matches = bodyStr.match(/{{(\d+)}}/g);
    if (matches) {
      matches.forEach(match => {
        const num = match.replace(/[{}]/g, '');
        // The fallback is sample data sent to the API: stays English.
        finalVariables[num] = samples?.[num] || finalVariables[num] || `Variable ${num}`;
      });
    }

    const payload: CreateBroadcastTemplateData = {
      account_id: accountId,
      friendly_name: name,
      language: language,
      variables: finalVariables,
      types: {
        [selectedType]: activeFormData
      }
    };

    try {
      await mutation.mutateAsync(payload);
      notify.success(text.toasts.created);
      // Back to the list scoped to the sender this template was created for.
      router.push(templatesListHref(accountId));
    } catch (err: any) {
      notify.error(err.message || text.toasts.createFailed);
    }
  };

  const onPreCreate = () => {
    if (!name) {
      notify.error(text.toasts.nameRequired);
      return;
    }
    if (!accountId) {
      notify.error(text.toasts.accountRequired);
      return;
    }
    if (hasVariables) {
      setIsModalOpen(true);
    } else {
      handleCreate();
    }
  };

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-20 space-y-6">
      <PageHeader
        title={text.title}
        breadcrumbs={[
          { label: nav("WhatsApp Marketing") },
          { label: nav("Templates"), href: '/whatsapp-marketing/template-broadcasting' },
          { label: text.breadcrumb },
        ]}
        backHref="/whatsapp-marketing/template-broadcasting"
        backLabel={text.back}
      />

      <Grid container spacing={3}>
        {/* Left Column - Forms */}
        <Grid item xs={12} md={7} lg={8}>
          <Stack spacing={3}>
            {noAccount && <NoWhatsAppAccountNotice />}
            {accounts.length > 1 && (
              <Box sx={{ maxWidth: 360 }}>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                  {text.account} <span style={{ color: 'red' }}>*</span>
                </Typography>
                <AccountSelect
                  accounts={accounts}
                  value={accountId}
                  onChange={setAccountId}
                  placeholder={text.chooseAccount}
                />
              </Box>
            )}
            <GeneralInfoCard
              name={name}
              language={language}
              onNameChange={setName}
              onLanguageChange={setLanguage}
            />

            <ContentTypeSelector
              selectedType={selectedType}
              onChange={setSelectedType}
            />

            <TemplateFormContent
              type={selectedType}
              formData={activeFormData}
              onChange={handleFormDataChange}
              variables={variables}
              onVariablesChange={setVariables}
            />

            <Box sx={{ pt: 2, display: 'flex', gap: 2 }}>
              <AppButton
                variantStyle="primary"
                onClick={onPreCreate}
                disabled={mutation.isPending || noAccount}
              >
                {mutation.isPending ? text.creating : text.create}
              </AppButton>
              <AppButton
                variantStyle="outline"
                onClick={() => router.push('/whatsapp-marketing/template-broadcasting')}
              >
                {text.cancel}
              </AppButton>
            </Box>
          </Stack>
        </Grid>

        {/* Right Column - Preview */}
        <Grid item xs={12} md={5} lg={4}>
          <Box sx={{ position: 'sticky', top: '100px', height: 'fit-content' }}>
            <MessagePreview
              type={selectedType}
              formData={activeFormData}
            />
          </Box>
        </Grid>
      </Grid>

      <AddVariableSamplesModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        formData={activeFormData}
        initialSamples={variables}
        isSaving={mutation.isPending}
        onSave={async (samples: Record<string, string>) => {
          await handleCreate(samples);
          setIsModalOpen(false);
        }}
        onSaveWithoutSamples={async () => {
          await handleCreate();
          setIsModalOpen(false);
        }}
      />
    </div>
  );
}
