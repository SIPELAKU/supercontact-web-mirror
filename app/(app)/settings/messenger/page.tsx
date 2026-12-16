"use client";

import React from "react";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import { richText } from "@/lib/utils/richText";
import ConnectMessengerForm from "@/components/omnichannel/ConnectMessengerForm";
import AccountList from "@/components/omnichannel/AccountList";

// Phase 9 Inc B: Facebook Messenger channel settings - mirrors
// settings/sms/page.tsx. Messenger conversations open in the Support Desk
// Workspace (conversation-first, like web-widget chats) - a Messenger user
// is identified by an opaque PSID, not a phone number or email.
export default function SettingsMessengerPage() {
  const { t, nav } = useT();
  const text = t.channelSettings.messenger;
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Messenger")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Messenger") }]}
      />
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 min-h-[500px]">
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">{text.title}</h2>
          <p className="text-sm text-gray-600 mb-6">
            {richText(text.intro, {
              path: <code className="bg-gray-100 px-1 rounded">/api/v1/webhooks/meta</code>,
            })}
          </p>
          <ConnectMessengerForm />
        </div>

        <div className="border-t border-gray-200 pt-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">{text.listTitle}</h2>
          <AccountList channelType="messenger" />
        </div>
      </div>
    </div>
  );
}
