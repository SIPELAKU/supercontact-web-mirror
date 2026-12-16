"use client";

import React, { useState } from "react";
import { useConnectMessenger } from "@/lib/hooks/useOmnichannel";
import { Loader2 } from "lucide-react";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { richText } from "@/lib/utils/richText";
import { handleError } from "@/lib/utils/errorHandler";

interface ConnectMessengerFormProps {
  onSuccess?: () => void;
}

// Phase 9 Inc B: connect a Facebook Page for Messenger. Clone of
// ConnectSmsForm with the Meta envelope - {display_name, page_id,
// page_access_token}. The backend verifies the token against the Graph API
// before storing it encrypted; a page can be actively connected to only ONE
// company platform-wide (inbound webhook routing is purely by page id), so
// a duplicate here 409s even if the page is connected under another company.
const ConnectMessengerForm: React.FC<ConnectMessengerFormProps> = ({ onSuccess }) => {
  const { t } = useT();
  const { form, messenger: text } = t.channelSettings;
  const common = t.ticketSettings.common;
  const [formData, setFormData] = useState({
    page_id: "",
    page_access_token: "",
    display_name: "",
  });

  const connectMessengerMutation = useConnectMessenger();

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.page_id || !formData.page_access_token) {
      notify.warning(common.validationTitle, { description: form.requiredFields });
      return;
    }

    try {
      await connectMessengerMutation.mutateAsync({
        display_name: formData.display_name.trim() || undefined,
        page_id: formData.page_id.trim(),
        page_access_token: formData.page_access_token.trim(),
      });
      notify.success(text.connected, { description: text.connectedDescription });

      // Reset form
      setFormData({
        page_id: "",
        page_access_token: "",
        display_name: "",
      });

      if (onSuccess) onSuccess();
    } catch (error: any) {
      if (error?.error?.code === "CHANNEL_ALREADY_EXISTS") {
        notify.error(text.existsTitle, {
          description: text.exists,
        });
        return;
      }
      if (error?.error?.code === "CHANNEL_CONNECTION_FAILED") {
        notify.error(text.rejectedTitle, {
          description: text.rejected,
        });
        return;
      }
      const message = handleError(error, "Connect Messenger");
      notify.error(common.errorTitle, { description: message });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            {form.pageId} <span className="text-red-500">*</span>
          </label>
          <AppInput
            fullWidth
            isBgWhite
            value={formData.page_id}
            onChange={(e) => handleChange("page_id", e.target.value)}
            placeholder="112233445566778"
            disabled={connectMessengerMutation.isPending}
          />
          <p className="text-xs text-gray-500">
            {text.pageIdHint}
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">{form.displayName}</label>
          <AppInput
            fullWidth
            isBgWhite
            value={formData.display_name}
            onChange={(e) => handleChange("display_name", e.target.value)}
            placeholder={text.displayNamePlaceholder}
            disabled={connectMessengerMutation.isPending}
          />
          <p className="text-xs text-gray-500">{form.displayNameHint}</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            Page Access Token <span className="text-red-500">*</span>
          </label>
          <AppInput
            fullWidth
            isBgWhite
            type="password"
            value={formData.page_access_token}
            onChange={(e) => handleChange("page_access_token", e.target.value)}
            placeholder="••••••••••••••••••••••••••••••••"
            disabled={connectMessengerMutation.isPending}
          />
          <p className="text-xs text-gray-500">
            {richText(text.tokenHint, {
              link: (
                <a
                  href="https://developers.facebook.com/tools/explorer/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {form.metaTools}
                </a>
              ),
            })}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <AppButton
          type="submit"
          disabled={connectMessengerMutation.isPending}
          variantStyle="primary"
        >
          {connectMessengerMutation.isPending ? (
            <>
              <Loader2 className="animate-spin mr-2" size={16} />
              {form.connecting}
            </>
          ) : (
            text.connect
          )}
        </AppButton>
      </div>
    </form>
  );
};

export default ConnectMessengerForm;
