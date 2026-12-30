import { describe, expect, it } from "vitest";

import type { ChannelType } from "@/lib/types/omnichannel";
import { newTokenRequest, tokenKind, twilioWebhookUrl } from "./channelAccounts";

describe("tokenKind", () => {
  it.each([
    ["whatsapp", "twilio"],
    ["sms", "twilio"],
    ["messenger", "meta"],
    ["instagram", "meta"],
    ["email", null],
    ["web_widget", null],
    ["something_new", null],
  ])("%s uses %s", (channel, kind) => {
    expect(tokenKind(channel as ChannelType)).toBe(kind);
  });
});

describe("newTokenRequest", () => {
  it("leaves the Account SID out when it is empty, so the stored one stays", () => {
    expect(newTokenRequest("whatsapp", { accountSid: "  ", token: " new " })).toEqual({ twilio_auth_token: "new" });
  });

  it("sends the Account SID when it changed too", () => {
    expect(newTokenRequest("sms", { accountSid: " AC1 ", token: "new" })).toEqual({
      twilio_auth_token: "new",
      twilio_account_sid: "AC1",
    });
  });

  it.each(["messenger", "instagram"] as const)("%s sends only the page token", (channel) => {
    expect(newTokenRequest(channel, { accountSid: "AC1", token: "new" })).toEqual({ page_access_token: "new" });
  });

  it("is null without a token, or for a channel that has none", () => {
    expect(newTokenRequest("whatsapp", { accountSid: "AC1", token: "   " })).toBeNull();
    expect(newTokenRequest("email", { accountSid: "", token: "new" })).toBeNull();
  });
});

describe("twilioWebhookUrl", () => {
  it("is the API's own address on our deploys, not the /api/proxy of the web", () => {
    expect(twilioWebhookUrl({ apiUrl: "/api/proxy", wsUrl: "wss://dev-supersales.smartcore.id/api/v1" })).toBe(
      "https://dev-supersales.smartcore.id/api/v1/webhooks/twilio/whatsapp/incoming",
    );
  });

  it("shows only the path when the address is unknown", () => {
    expect(twilioWebhookUrl({})).toBe("/api/v1/webhooks/twilio/whatsapp/incoming");
  });
});
