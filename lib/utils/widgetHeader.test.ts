import { describe, expect, it } from "vitest";
import { botAvatarCss, headerIdentity } from "./widgetHeader";

const bot = { botName: "Yoshida", botAvatarUrl: "https://cdn/bot.png", title: "Chat with us" };
const company = { companyName: "PT Toko Tes", companyLogoUrl: "https://cdn/logo.webp" };

describe("headerIdentity", () => {
  it("the bot until an agent takes the chat", () => {
    expect(headerIdentity({ ...bot, ...company, agentConnected: false })).toEqual({
      name: "Yoshida",
      avatarUrl: "https://cdn/bot.png",
      initials: null,
    });
  });

  it("the company once an agent is connected", () => {
    expect(headerIdentity({ ...bot, ...company, agentConnected: true })).toEqual({
      name: "PT Toko Tes",
      avatarUrl: "https://cdn/logo.webp",
      initials: null,
    });
  });

  it("a company without a logo shows its initials", () => {
    expect(headerIdentity({ ...bot, companyName: " PT Toko Tes ", companyLogoUrl: null, agentConnected: true })).toEqual({
      name: "PT Toko Tes",
      avatarUrl: null,
      initials: "PT",
    });
    expect(headerIdentity({ ...bot, companyName: "Solvera", companyLogoUrl: "  ", agentConnected: true }).initials).toBe("S");
    expect(headerIdentity({ ...bot, companyName: "Solvera Indonesia", agentConnected: true }).initials).toBe("SI");
  });

  it("an API without the company keeps the bot", () => {
    expect(headerIdentity({ ...bot, companyName: "", agentConnected: true }).name).toBe("Yoshida");
    expect(headerIdentity({ ...bot, agentConnected: true }).avatarUrl).toBe("https://cdn/bot.png");
  });

  it("a bot without a name or photo falls back to the title and the icon", () => {
    expect(headerIdentity({ title: "Chat with us", botName: " ", botAvatarUrl: "", agentConnected: false })).toEqual({
      name: "Chat with us",
      avatarUrl: null,
      initials: null,
    });
  });
});

describe("botAvatarCss", () => {
  it("wraps an http(s) photo for CSS", () => {
    expect(botAvatarCss(" https://cdn/bot.png ")).toBe('url("https://cdn/bot.png")');
  });

  it("percent-encodes what could break out of url(...)", () => {
    expect(botAvatarCss('https://cdn/a").x{color:red}/(b).png')).toBe(
      'url("https://cdn/a%22%29.x{color:red}/%28b%29.png")',
    );
  });

  it("encodes a backslash, which would escape the closing quote", () => {
    expect(botAvatarCss("https://cdn/a\\")).toBe('url("https://cdn/a%5C")');
  });

  it("takes base64 image data", () => {
    expect(botAvatarCss("data:image/png;base64,iVBORw0KGgo=")).toBe('url("data:image/png;base64,iVBORw0KGgo=")');
  });

  it("keeps the robot icon for nothing, or anything that isn't an image URL", () => {
    for (const v of [null, undefined, "", "   ", "javascript:alert(1)", "/relative.png", "data:text/html,<b>"]) {
      expect(botAvatarCss(v)).toBeNull();
    }
  });
});
