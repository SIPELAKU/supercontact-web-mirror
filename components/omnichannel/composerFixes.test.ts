import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

// Omnichannel, fixes asked by BE (29 Dec 2026):
// - CC and BCC were never sent, and a reply goes out under the
//   conversation's subject: the form shows neither, and Subject only for a
//   new email;
// - the first WhatsApp text to a contact stayed in the box after it
//   went out, so it could be sent twice.
const read = (path: string) => readFileSync(path, "utf8");
const COMPOSER = read("components/omnichannel/EmailComposer.tsx");
const PANEL = read("components/omnichannel/ConversationPanel.tsx");
const CLIENT = read("components/omnichannel/OmnichannelClient.tsx");

const between = (code: string, start: string, end: string) => {
  const from = code.indexOf(start);
  expect(from).toBeGreaterThan(-1);
  const to = code.indexOf(end, from + start.length);
  expect(to).toBeGreaterThan(from);
  return code.slice(from, to);
};

describe("the email form has only what the API sends", () => {
  it("has no CC or BCC row", () => {
    for (const code of [COMPOSER, PANEL, CLIENT]) {
      expect(code).not.toMatch(/onCcChange|onBccChange|emailCc|emailBcc|text\.cc\b|text\.bcc\b/);
    }
    for (const dictionary of [id, en]) {
      expect(Object.keys(dictionary.omnichannel.email)).not.toEqual(expect.arrayContaining(["cc"]));
      expect(Object.keys(dictionary.omnichannel.email)).not.toEqual(expect.arrayContaining(["bcc"]));
    }
  });

  it("shows Subject only when asked", () => {
    const row = between(COMPOSER, "{showSubject && (", "</div>");
    expect(row).toContain("{text.subject}");
    expect(COMPOSER.match(/\{text\.subject\}/g)).toHaveLength(1);
  });

  it("asks for Subject only before the contact has a conversation", () => {
    expect(between(PANEL, "<EmailComposer", "/>")).toContain("showSubject={!activeConversationId}");
  });

  it("still sends the Subject of a new email", () => {
    expect(between(CLIENT, "const payload: any = {", "};")).toContain("subject: emailSubject,");
  });
});

describe("the first message leaves the box empty", () => {
  it("empties the box once the new conversation took the text", () => {
    const created = between(CLIENT, "createConversationMutation.mutateAsync(payload)", "// Send to existing conversation");
    expect(between(created, "} else if (chatMode !== \"email\") {", "}")).toContain('setInputText("");');
  });
});
