"use client";

import React, { useState } from "react";
import { useConnectEmail } from "@/lib/hooks/useOmnichannel";
import { Loader2, ExternalLink } from "lucide-react";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { handleError } from "@/lib/utils/errorHandler";

interface ConnectEmailFormProps {
  onSuccess?: () => void;
}

const ConnectEmailForm: React.FC<ConnectEmailFormProps> = ({ onSuccess }) => {
  const { t } = useT();
  const { form, email: text } = t.channelSettings;
  const common = t.ticketSettings.common;
  const [formData, setFormData] = useState({
    email: "",
    app_password: "",
    display_name: "",
  });

  const connectEmailMutation = useConnectEmail();

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.email || !formData.app_password || !formData.display_name) {
      notify.warning(common.validationTitle, { description: form.requiredFields });
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      notify.warning(common.validationTitle, { description: text.addressInvalid });
      return;
    }

    try {
      await connectEmailMutation.mutateAsync({
        email: formData.email,
        app_password: formData.app_password,
        display_name: formData.display_name,
        imap_host: 'imap.gmail.com',
        imap_port: 993,
        smtp_host: 'smtp.gmail.com',
        smtp_port: 587,
      });
      
      notify.success(text.connected, { description: text.connectedDescription });
      
      // Reset form
      setFormData({
        email: "",
        app_password: "",
        display_name: "",
      });

      if (onSuccess) onSuccess();
    } catch (error: any) {
      const message = handleError(error, "Connect Email");
      notify.error(common.errorTitle, { description: message });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            {text.address} <span className="text-red-500">*</span>
          </label>
          <AppInput
            fullWidth
            isBgWhite
            type="email"
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
            placeholder={text.addressPlaceholder}
            disabled={connectEmailMutation.isPending}
          />
          <p className="text-xs text-gray-500">{text.addressHint}</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            {text.appPassword} <span className="text-red-500">*</span>
          </label>
          <AppInput
            fullWidth
            isBgWhite
            type="password"
            value={formData.app_password}
            onChange={(e) => handleChange("app_password", e.target.value)}
            placeholder="••••••••••••••••"
            disabled={connectEmailMutation.isPending}
          />
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>{text.appPasswordHint}</span>
            <a
              href="https://myaccount.google.com/apppasswords"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <ExternalLink size={12} />
              {text.appPasswordLink}
            </a>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            {form.displayName} <span className="text-red-500">*</span>
          </label>
          <AppInput
            fullWidth
            isBgWhite
            value={formData.display_name}
            onChange={(e) => handleChange("display_name", e.target.value)}
            placeholder={text.displayNamePlaceholder}
            disabled={connectEmailMutation.isPending}
          />
          <p className="text-xs text-gray-500">{text.displayNameHint}</p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800 font-medium mb-2">{text.configTitle}</p>
          <div className="text-xs text-blue-700 space-y-1">
            <p>• IMAP Host: imap.gmail.com (Port: 993)</p>
            <p>• SMTP Host: smtp.gmail.com (Port: 587)</p>
            <p>• {text.configNote}</p>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <AppButton
          type="submit"
          disabled={connectEmailMutation.isPending}
          variantStyle="primary"
        >
          {connectEmailMutation.isPending ? (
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

export default ConnectEmailForm;
