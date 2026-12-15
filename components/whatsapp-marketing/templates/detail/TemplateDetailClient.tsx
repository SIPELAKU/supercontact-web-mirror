// components/whatsapp-marketing/templates/detail/TemplateDetailClient.tsx
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Grid, Stack, Box, CircularProgress, Typography } from '@mui/material';

import PageHeader from '@/components/ui/page-header';
import { AppButton } from '@/components/ui/app-button';
import { notify } from '@/lib/notifications';
import {
  useBroadcastTemplateDetail,
  useUpdateBroadcastTemplate,
  useRequestTemplateApproval,
} from '@/lib/hooks/useBroadcastTemplates';
import GeneralInfoDetail from './GeneralInfoDetail';
import GeneralInfoCard from '../create/GeneralInfoCard';
import TemplateFormContent from '../create/TemplateFormContent';
import MessagePreview from '../create/MessagePreview';
import AddVariableSamplesModal from '../create/AddVariableSamplesModal';
import { AppSelect } from '@/components/ui/app-select';
import { BroadcastTemplateType, BroadcastTemplateCategory } from '@/lib/types/whatsapp-marketing';
import { templatesListHref } from '@/lib/hooks/useSelectedWaAccount';
import { Send } from 'lucide-react';
import { primaryContentType } from '@/lib/utils/whatsapp-template';
import { useT } from '@/lib/hooks/useT';

// WhatsApp's own category names: not translated.
const APPROVAL_CATEGORY_OPTIONS: { value: BroadcastTemplateCategory; label: string }[] = [
  { value: 'Marketing', label: 'Marketing' },
  { value: 'Utility', label: 'Utility' },
  { value: 'Authentication', label: 'Authentication' },
];

export default function TemplateDetailClient() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { t, nav } = useT();
  const text = t.waTemplates.detail;
  const { data, isLoading, isError, refetch } = useBroadcastTemplateDetail(id);
  const updateMutation = useUpdateBroadcastTemplate();
  const requestApprovalMutation = useRequestTemplateApproval();

  const [isEditing, setIsEditing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Edit State
  const [editName, setEditName] = useState('');
  const [editLanguage, setEditLanguage] = useState('');
  const [editTypeData, setEditTypeData] = useState<any>({});
  const [editVariables, setEditVariables] = useState<Record<string, string>>({});
  const [editCategory, setEditCategory] = useState<BroadcastTemplateCategory | ''>('');

  const template = data?.data;
  const activeType = primaryContentType(template?.types);

  const activeFormData = useMemo(() => {
    if (!activeType) return {};
    return editTypeData[activeType] || {};
  }, [editTypeData, activeType]);

  const hasVariables = useMemo(() => {
    const bodyStr = JSON.stringify(activeFormData);
    return /{{(\d+)}}/.test(bodyStr);
  }, [activeFormData]);

  useEffect(() => {
    if (template) {
      setEditName(template.friendly_name);
      setEditLanguage(template.language);
      setEditTypeData(template.types);
      setEditVariables(template.variables || {});
      setEditCategory(template.whatsapp_category || '');
    }
  }, [template]);

  // Submitting for approval only makes sense before it's been submitted, or
  // after WhatsApp rejected it - not while it's mid-review or already final.
  const canSubmitForApproval = template
    ? template.whatsapp_approval_status === 'Not submitted' ||
      template.whatsapp_approval_status === 'Rejected'
    : false;

  const handleFormDataChange = (newData: any) => {
    if (!activeType) return;
    setEditTypeData({
      ...editTypeData,
      [activeType]: newData
    });
  };

  const handleSave = async (samples?: Record<string, string>) => {
    try {
      // Capture variables/samples
      const finalVariables: Record<string, string> = {
        ...(samples || editVariables)
      };

      const bodyStr = JSON.stringify(editTypeData);
      const matches = bodyStr.match(/{{(\d+)}}/g);
      if (matches) {
        matches.forEach(match => {
          const num = match.replace(/[{}]/g, '');
          if (!finalVariables[num]) {
            // Sample data sent to the API: stays English like other data.
            finalVariables[num] = `Variable ${num}`;
          }
        });
      }

      await updateMutation.mutateAsync({
        id,
        data: {
          friendly_name: editName,
          language: editLanguage,
          variables: finalVariables,
          types: editTypeData,
        }
      });
      notify.success(text.toasts.updated);
      setIsEditing(false);
      refetch();
    } catch (err: any) {
      notify.error(err.message || text.toasts.updateFailed);
    }
  };

  const onPreSave = () => {
    if (hasVariables) {
      setIsModalOpen(true);
    } else {
      handleSave();
    }
  };

  const handleSubmitForApproval = async () => {
    if (!editCategory) {
      notify.error(text.toasts.chooseCategory);
      return;
    }
    try {
      await requestApprovalMutation.mutateAsync({ id, whatsapp_category: editCategory });
      notify.success(text.toasts.submitted);
      setIsEditing(false);
      refetch();
    } catch (err: any) {
      notify.error(err.message || text.toasts.submitFailed);
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !template) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6" color="error">{text.loadFailed}</Typography>
        <AppButton onClick={() => router.push(templatesListHref(template?.account_id))} sx={{ mt: 2 }}>{text.back}</AppButton>
      </Box>
    );
  }

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-20 space-y-6">
      <PageHeader
        title={isEditing ? text.titleEdit : text.titleView}
        breadcrumbs={[
          { label: nav("WhatsApp Marketing") },
          { label: nav("Templates"), href: templatesListHref(template.account_id) },
          { label: template.friendly_name },
        ]}
        backHref={templatesListHref(template.account_id)}
        backLabel={text.back}
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={7} lg={8}>
          <Stack spacing={3}>
            {isEditing ? (
              <>
                <GeneralInfoCard
                  name={editName}
                  language={editLanguage}
                  onNameChange={setEditName}
                  onLanguageChange={setEditLanguage}
                  isEdit={true}
                />

                {activeType && (
                  <TemplateFormContent
                    type={activeType}
                    formData={activeFormData}
                    onChange={handleFormDataChange}
                    variables={editVariables}
                    onVariablesChange={setEditVariables}
                  />
                )}

                {canSubmitForApproval && (
                  <Box sx={{ maxWidth: 320 }}>
                    <AppSelect
                      label={text.category}
                      placeholder={text.chooseCategory}
                      options={APPROVAL_CATEGORY_OPTIONS}
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as BroadcastTemplateCategory)}
                    />
                  </Box>
                )}

                <Box sx={{ pt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <AppButton
                    variantStyle="primary"
                    onClick={onPreSave}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? text.saving : text.save}
                  </AppButton>
                  {canSubmitForApproval && (
                    <AppButton
                      variantStyle="soft"
                      startIcon={<Send size={16} />}
                      onClick={handleSubmitForApproval}
                      disabled={requestApprovalMutation.isPending}
                    >
                      {requestApprovalMutation.isPending ? text.submitting : text.submit}
                    </AppButton>
                  )}
                  <AppButton
                    variantStyle="outline"
                    onClick={() => setIsEditing(false)}
                  >
                    {text.cancel}
                  </AppButton>
                </Box>
              </>
            ) : (
              <GeneralInfoDetail
                template={template}
                onEdit={() => setIsEditing(true)}
                onSynced={refetch}
              />
            )}

            {/* Show content detail even in read-only mode if not editing */}
            {!isEditing && activeType && (
              <TemplateFormContent
                type={activeType}
                formData={template.types[activeType]}
                onChange={() => { }} // Read-only
                variables={template.variables}
                isReadOnly={true}
              />
            )}
          </Stack>
        </Grid>

        <Grid item xs={12} md={5} lg={4}>
          <Box sx={{ position: 'sticky', top: '100px', height: 'fit-content' }}>
            <MessagePreview
              type={activeType!}
              formData={isEditing ? activeFormData : template.types[activeType!]}
            />
          </Box>
        </Grid>
      </Grid>

      <AddVariableSamplesModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        formData={activeFormData}
        initialSamples={editVariables}
        isSaving={updateMutation.isPending}
        onSave={async (samples: Record<string, string>) => {
          await handleSave(samples);
          setIsModalOpen(false);
        }}
        onSaveWithoutSamples={async () => {
          await handleSave();
          setIsModalOpen(false);
        }}
      />
    </div>
  );
}
