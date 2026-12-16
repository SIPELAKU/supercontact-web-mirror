"use client";

import React from "react";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import ConnectEmailForm from "@/components/omnichannel/ConnectEmailForm";
import AccountList from "@/components/omnichannel/AccountList";

export default function SettingsEmailAccountsPage() {
  const { t, nav } = useT();
  const text = t.channelSettings.email;
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={text.pageTitle}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Email") }, { label: nav("Accounts") }]}
      />
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 min-h-[500px]">
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">{text.title}</h2>
          <p className="text-sm text-gray-600 mb-6">
            {text.intro}
          </p>
          <ConnectEmailForm />
        </div>

        <div className="border-t border-gray-200 pt-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">{text.listTitle}</h2>
          <AccountList channelType="email" />
        </div>
      </div>
    </div>
  );
}
