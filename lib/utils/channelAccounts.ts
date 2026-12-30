// lib/utils/channelAccounts.ts
//
// Plain logic of the connected channel accounts (Settings › WhatsApp, SMS,
// Messenger, Instagram).

import type { ChannelType, UpdateAccountCredentialsRequest } from "@/lib/types/omnichannel";
import { widgetEmbedUrls } from "./widgetEmbed";

export type TokenKind = "twilio" | "meta";

export interface TokenForm {
  accountSid: string;
  token: string;
}

/** Whose token the account uses; null for a channel without one to replace. */
export function tokenKind(channel: ChannelType): TokenKind | null {
  if (channel === "whatsapp" || channel === "sms") return "twilio";
  if (channel === "messenger" || channel === "instagram") return "meta";
  return null;
}

/** The body to send; null while the new token is still empty. */
export function newTokenRequest(channel: ChannelType, form: TokenForm): UpdateAccountCredentialsRequest | null {
  const kind = tokenKind(channel);
  const token = form.token.trim();
  if (!kind || !token) return null;
  if (kind === "meta") return { page_access_token: token };
  const accountSid = form.accountSid.trim();
  return { twilio_auth_token: token, ...(accountSid && { twilio_account_sid: accountSid }) };
}

/** The address Twilio must call for incoming messages, WhatsApp and SMS alike. */
export function twilioWebhookUrl(env: { apiUrl?: string; wsUrl?: string }): string {
  const base = widgetEmbedUrls(env)?.apiUrl ?? "/api/v1";
  return `${base}/webhooks/twilio/whatsapp/incoming`;
}
