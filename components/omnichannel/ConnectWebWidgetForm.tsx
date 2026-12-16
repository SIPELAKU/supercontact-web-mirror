"use client";

import React, { useState } from "react";
import { useConnectWebWidget } from "@/lib/hooks/useOmnichannel";
import { Loader2 } from "lucide-react";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { handleError } from "@/lib/utils/errorHandler";
import type { Account } from "@/lib/types/omnichannel";

interface ConnectWebWidgetFormProps {
  onSuccess?: (account: Account) => void;
}

const ConnectWebWidgetForm: React.FC<ConnectWebWidgetFormProps> = ({ onSuccess }) => {
  const { t } = useT();
  const text = t.webWidget.create;
  const common = t.ticketSettings.common;
  const [displayName, setDisplayName] = useState("");
  const connectMutation = useConnectWebWidget();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!displayName.trim()) {
      notify.warning(common.validationTitle, { description: text.nameRequired });
      return;
    }

    try {
      const account = await connectMutation.mutateAsync({ display_name: displayName.trim() });
      notify.success(text.created, { description: text.createdDescription });
      setDisplayName("");
      if (onSuccess) onSuccess(account);
    } catch (error: any) {
      const message = handleError(error, "Connect Web Widget");
      notify.error(common.errorTitle, { description: message });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">
          {text.name} <span className="text-red-500">*</span>
        </label>
        <AppInput
          fullWidth
          isBgWhite
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder={text.namePlaceholder}
          disabled={connectMutation.isPending}
        />
        <p className="text-xs text-gray-500">
          {text.nameHint}
        </p>
      </div>

      <div className="flex justify-end">
        <AppButton type="submit" disabled={connectMutation.isPending} variantStyle="primary">
          {connectMutation.isPending ? (
            <>
              <Loader2 className="animate-spin mr-2" size={16} />
              {text.creating}
            </>
          ) : (
            text.submit
          )}
        </AppButton>
      </div>
    </form>
  );
};

export default ConnectWebWidgetForm;
