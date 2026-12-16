"use client";

import React, { useState } from "react";
import { useConnectWhatsApp } from "@/lib/hooks/useOmnichannel";
import { Loader2 } from "lucide-react";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { richText } from "@/lib/utils/richText";
import { handleError } from "@/lib/utils/errorHandler";

interface ConnectWhatsAppFormProps {
  onSuccess?: () => void;
}

const ConnectWhatsAppForm: React.FC<ConnectWhatsAppFormProps> = ({ onSuccess }) => {
  const { t } = useT();
  const { form, whatsapp: text } = t.channelSettings;
  const common = t.ticketSettings.common;
  const [formData, setFormData] = useState({
    phone_number: "",
    twilio_account_sid: "",
    twilio_auth_token: "",
    branch: "",
    display_name: "",
  });

  const connectWhatsAppMutation = useConnectWhatsApp();

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.phone_number || !formData.twilio_account_sid || !formData.twilio_auth_token) {
      notify.warning(common.validationTitle, { description: form.requiredFields });
      return;
    }

    try {
      await connectWhatsAppMutation.mutateAsync({
        phone_number: formData.phone_number,
        twilio_account_sid: formData.twilio_account_sid,
        twilio_auth_token: formData.twilio_auth_token,
        branch: formData.branch.trim() || undefined,
        display_name: formData.display_name.trim() || undefined,
      });
      notify.success(text.connected, { description: text.connectedDescription });

      // Reset form
      setFormData({
        phone_number: "",
        twilio_account_sid: "",
        twilio_auth_token: "",
        branch: "",
        display_name: "",
      });

      if (onSuccess) onSuccess();
    } catch (error: any) {
      if (error?.error?.code === "CHANNEL_ALREADY_EXISTS") {
        notify.error(form.numberExistsTitle, {
          description: text.numberExists,
        });
        return;
      }
      const message = handleError(error, "Connect WhatsApp");
      notify.error(common.errorTitle, { description: message });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            {form.phoneNumber} <span className="text-red-500">*</span>
          </label>
          <AppInput
            fullWidth
            isBgWhite
            value={formData.phone_number}
            onChange={(e) => handleChange("phone_number", e.target.value)}
            placeholder="+1234567890"
            disabled={connectWhatsAppMutation.isPending}
          />
          <p className="text-xs text-gray-500">{form.phoneNumberHint}</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">{form.displayName}</label>
          <AppInput
            fullWidth
            isBgWhite
            value={formData.display_name}
            onChange={(e) => handleChange("display_name", e.target.value)}
            placeholder={text.displayNamePlaceholder}
            disabled={connectWhatsAppMutation.isPending}
          />
          <p className="text-xs text-gray-500">{form.displayNameHint}</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">{text.branch}</label>
          <AppInput
            fullWidth
            isBgWhite
            value={formData.branch}
            onChange={(e) => handleChange("branch", e.target.value)}
            placeholder={text.branchPlaceholder}
            disabled={connectWhatsAppMutation.isPending}
          />
          <p className="text-xs text-gray-500">{text.branchHint}</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            Twilio Account SID <span className="text-red-500">*</span>
          </label>
          <AppInput
            fullWidth
            isBgWhite
            value={formData.twilio_account_sid}
            onChange={(e) => handleChange("twilio_account_sid", e.target.value)}
            placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            disabled={connectWhatsAppMutation.isPending}
          />
          <p className="text-xs text-gray-500">
            {richText(form.accountSidHint, {
              link: (
                <a
                  href="https://console.twilio.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Twilio Console
                </a>
              ),
            })}
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            Twilio Auth Token <span className="text-red-500">*</span>
          </label>
          <AppInput
            fullWidth
            isBgWhite
            type="password"
            value={formData.twilio_auth_token}
            onChange={(e) => handleChange("twilio_auth_token", e.target.value)}
            placeholder="••••••••••••••••••••••••••••••••"
            disabled={connectWhatsAppMutation.isPending}
          />
          <p className="text-xs text-gray-500">
            {richText(form.authTokenHint, {
              link: (
                <a
                  href="https://console.twilio.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Twilio Console
                </a>
              ),
            })}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <AppButton
          type="submit"
          disabled={connectWhatsAppMutation.isPending}
          variantStyle="primary"
        >
          {connectWhatsAppMutation.isPending ? (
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

export default ConnectWhatsAppForm;
