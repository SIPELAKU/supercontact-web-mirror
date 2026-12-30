"use client";

import React, { useState } from "react";
import { AppButton } from "@/components/ui/app-button";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppInput } from "@/components/ui/app-input";
import { useUpdateAccountCredentials } from "@/lib/hooks/useOmnichannel";
import { useT } from "@/lib/hooks/useT";
import { notify } from "@/lib/notifications";
import type { Account } from "@/lib/types/omnichannel";
import { newTokenRequest, tokenKind } from "@/lib/utils/channelAccounts";
import { getErrorMessage } from "@/lib/utils/errorHandler";
import { formatText } from "@/lib/utils/language";

interface ReplaceTokenDialogProps {
  account: Account;
  onClose: () => void;
}

// A new token for an account that is already connected. The account stays the
// same one, so its conversations and WhatsApp templates stay with it.
export function ReplaceTokenDialog({ account, onClose }: ReplaceTokenDialogProps) {
  const { t } = useT();
  const text = t.channelSettings.accounts.token;
  const common = t.ticketSettings.common;
  const [form, setForm] = useState({ accountSid: "", token: "" });
  const [error, setError] = useState<string | null>(null);
  const mutation = useUpdateAccountCredentials();
  const isTwilio = tokenKind(account.channel_type) === "twilio";
  const tokenLabel = isTwilio ? "Twilio Auth Token" : "Page Access Token";

  const close = () => {
    if (!mutation.isPending) onClose();
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (mutation.isPending) return;
    const data = newTokenRequest(account.channel_type, form);
    if (!data) {
      setError(text.required);
      return;
    }
    setError(null);
    try {
      await mutation.mutateAsync({ accountId: account.id, data });
      notify.success(text.saved, { description: text.savedDescription });
      onClose();
    } catch (failure) {
      setError(getErrorMessage(failure));
    }
  };

  return (
    <AppDialog
      open
      onClose={close}
      title={text.title}
      description={formatText(text.description, { name: account.display_name })}
      maxWidth="xs"
      actions={
        <>
          <AppButton variantStyle="outline" color="gray" onClick={close} disabled={mutation.isPending}>
            {common.cancel}
          </AppButton>
          <AppButton type="submit" form="replace-token-form" disabled={mutation.isPending} isLoading={mutation.isPending}>
            {common.save}
          </AppButton>
        </>
      }
    >
      <form id="replace-token-form" noValidate onSubmit={save} className="flex flex-col gap-4">
        <AppInput
          isBgWhite
          autoFocus
          required
          type="password"
          label={tokenLabel}
          autoComplete="new-password"
          inputProps={{ "aria-label": tokenLabel }}
          value={form.token}
          onChange={(e) => setForm((prev) => ({ ...prev, token: e.target.value }))}
          error={!!error}
          helperText={error ?? (isTwilio ? text.twilioHint : text.metaHint)}
          disabled={mutation.isPending}
        />
        {isTwilio && (
          <AppInput
            isBgWhite
            label="Twilio Account SID"
            autoComplete="off"
            inputProps={{ "aria-label": "Twilio Account SID", maxLength: 64 }}
            value={form.accountSid}
            onChange={(e) => setForm((prev) => ({ ...prev, accountSid: e.target.value }))}
            placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            helperText={text.accountSidHint}
            disabled={mutation.isPending}
          />
        )}
      </form>
    </AppDialog>
  );
}
