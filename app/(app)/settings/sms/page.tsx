"use client";

import React from "react";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import ConnectSmsForm from "@/components/omnichannel/ConnectSmsForm";
import AccountList from "@/components/omnichannel/AccountList";

// Phase 9 Inc A: SMS channel settings - mirrors settings/whatsapp/page.tsx.
export default function SettingsSmsPage() {
  const { t, nav } = useT();
  const text = t.channelSettings.sms;
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("SMS")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("SMS") }]}
      />
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 min-h-[500px]">
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">{text.title}</h2>
          <p className="text-sm text-gray-600 mb-6">
            {text.intro}
          </p>
          <ConnectSmsForm />
        </div>

        <div className="border-t border-gray-200 pt-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">{text.listTitle}</h2>
          <AccountList channelType="sms" />
        </div>
      </div>
    </div>
  );
}
