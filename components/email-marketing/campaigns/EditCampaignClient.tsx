"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert } from "@mui/material";

import CampaignComposer, { CampaignSubmitPayload } from "./CampaignComposer";
import { AppButton } from "@/components/ui/app-button";
import PageHeader from "@/components/ui/page-header";
import { useCampaignDetail, useUpdateCampaign } from "@/lib/hooks/useCampaigns";
import { canEditCampaign } from "@/lib/constants/campaign-status";
import { useT } from "@/lib/hooks/useT";
import { notify } from "@/lib/notifications";
import { richText } from "@/lib/utils/richText";

export default function EditCampaignClient() {
  const params = useParams();
  const router = useRouter();
  const campaignId = String(params.id);

  const { data, isLoading, isError } = useCampaignDetail(campaignId);
  const updateMutation = useUpdateCampaign();
  const { t, nav } = useT();
  const text = t.emailComposer;
  const [apiErrors, setApiErrors] = useState<any[] | null>(null);

  const campaign = data?.data ?? null;

  const handleSubmit = async (payload: CampaignSubmitPayload) => {
    setApiErrors(null);
    try {
      await updateMutation.mutateAsync({
        campaignId,
        data: {
          recipient_source: payload.recipientSource,
          editor_type: payload.editorType,
          subject: payload.subject.trim(),
          html_content:
            payload.action === "send"
              ? payload.htmlContent.trim()
              : payload.htmlContent?.trim() || undefined,
          action: payload.action,
          mailing_list_ids:
            payload.recipientSource === "mailing_list" && payload.mailingListIds.length > 0
              ? payload.mailingListIds
              : undefined,
          contact_ids:
            payload.recipientSource === "subscriber" && payload.subscriberIds.length > 0
              ? payload.subscriberIds
              : undefined,
          // null, not undefined: an empty choice means "follow the company
        // default", and `undefined` is dropped from the JSON, which on a PATCH
        // reads as "leave it alone" - so picking the default silently kept the
        // old server.
        mail_server_id: payload.mailServerId || null,
        },
      });

      notify.success(
        payload.action === "draft"
          ? text.toasts.draftSaved
          : text.toasts.queued
      );
      router.push("/email-marketing/campaigns");
    } catch (err: any) {
      if (err?.details && Array.isArray(err.details)) {
        setApiErrors(err.details);
        notify.error(text.toasts.rejected);
      } else {
        const message =
          typeof err?.message === "string"
            ? err.message.replace(/_/g, " ")
            : text.toasts.updateFailed;
        notify.error(message);
      }
    }
  };

  const header = (
    <PageHeader
      title={text.editTitle}
      breadcrumbs={[
        { label: nav("Email Marketing"), href: "/email-marketing" },
        { label: nav("Campaigns"), href: "/email-marketing/campaigns" },
        { label: text.editCrumb },
      ]}
    />
  );

  // Guard the route the same way the API does, so a bookmarked /edit URL for a
  // Sent campaign explains itself instead of failing on submit.
  if (!isLoading && campaign && !canEditCampaign(campaign.status)) {
    return (
      <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
        {header}
        <Alert
          severity="warning"
          action={
            <AppButton
              variantStyle="outline"
              onClick={() => router.push("/email-marketing/campaigns")}
            >
              {text.back}
            </AppButton>
          }
        >
          {richText(text.notEditable, { status: <strong>{campaign.status}</strong> })}
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
        {header}
        <Alert
          severity="error"
          action={
            <AppButton
              variantStyle="outline"
              onClick={() => router.push("/email-marketing/campaigns")}
            >
              {text.back}
            </AppButton>
          }
        >
          {text.loadFailed}
        </Alert>
      </div>
    );
  }

  return (
    <CampaignComposer
      mode="edit"
      campaign={campaign}
      isLoading={isLoading}
      isSaving={updateMutation.isPending}
      apiErrors={apiErrors}
      onSubmit={handleSubmit}
    />
  );
}
