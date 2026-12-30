"use client";

import { CopyIconButton } from "@/components/omnichannel/key-people/CopyIconButton";
import { useT } from "@/lib/hooks/useT";
import { twilioWebhookUrl } from "@/lib/utils/channelAccounts";
import { richText } from "@/lib/utils/richText";

// Connecting only checks the Twilio login: without this webhook the number
// looks active, but no customer message arrives.
export function TwilioWebhookNote() {
  const text = useT().t.channelSettings.twilioWebhook;
  const url = twilioWebhookUrl({
    apiUrl: process.env.NEXT_PUBLIC_API_URL,
    wsUrl: process.env.NEXT_PUBLIC_WS_URL,
  });

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-sm text-amber-800">
      <p className="font-semibold">{text.title}</p>
      <p className="mt-1">{richText(text.description, { method: <strong>POST</strong> })}</p>
      <div className="mt-2 flex items-center gap-1">
        <code className="min-w-0 break-all rounded bg-amber-100 px-2 py-1 text-xs">{url}</code>
        <CopyIconButton value={url} label={text.copy} />
      </div>
    </div>
  );
}
