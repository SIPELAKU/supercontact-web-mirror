import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SUPPRESSION_REASONS, suppressionMark } from "./suppression";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

// API 1.199.0 sends `suppression_reason` on GET /subscribers and
// GET /subscribers/{id}. Campaigns skip those subscribers, so the list marks
// them (BE request 2026-12-29, proposal 4.1 of the Subscribers bug md).
const read = (path: string) => readFileSync(path, "utf8");
const TABLE = read("components/email-marketing/subscribers/SubscribersTable.tsx");
const EDIT = read("components/email-marketing/subscribers/modals/EditSubscriberModal.tsx");
const labels = id.emailSubscribers.suppression;

describe("subscribers campaigns skip are marked", () => {
  it("names each of the API's reasons", () => {
    expect(suppressionMark("unsubscribed", labels)).toEqual({ label: "Berhenti berlangganan", color: "warning" });
    expect(suppressionMark("complained", labels)).toEqual({ label: "Melaporkan spam", color: "error" });
    expect(suppressionMark("hard_bounced", labels)).toEqual({ label: "Email ditolak", color: "error" });
  });

  it("marks nobody campaigns still reach, and shows an unknown reason as sent", () => {
    expect(suppressionMark(null, labels)).toBeNull();
    expect(suppressionMark(undefined, labels)).toBeNull();
    expect(suppressionMark("", labels)).toBeNull();
    expect(suppressionMark("soft_bounced", labels)).toEqual({ label: "soft_bounced", color: "error" });
  });

  it("has every reason in both languages", () => {
    for (const lang of [id, en]) {
      for (const reason of SUPPRESSION_REASONS) expect(lang.emailSubscribers.suppression[reason]).toBeTruthy();
      expect(lang.emailSubscribers.suppression.tooltip).toBeTruthy();
      expect(lang.emailSubscribers.suppression.notice).toContain("{reason}");
    }
    expect(en.emailSubscribers.suppression.unsubscribed).toBe("Unsubscribed");
  });

  it("shows the mark after the email in the list", () => {
    const cell = TABLE.slice(TABLE.indexOf("accessorKey: 'email'"), TABLE.indexOf("accessorKey: 'name'"));
    expect(cell).toContain("suppressionMark(row.original.suppression_reason, text.suppression)");
    expect(cell).toMatch(/\{mark && \(\s*<Tooltip title=\{text\.suppression\.tooltip\}>\s*<Chip[^>]*color=\{mark\.color\} label=\{mark\.label\}/);
  });

  it("explains it at the top of the Edit Subscriber window", () => {
    expect(EDIT).toContain("suppressionMark(subscriberData?.suppression_reason, t.emailSubscribers.suppression)");
    expect(EDIT).toMatch(/\{suppression && \(\s*<Alert severity=\{suppression\.color\}/);
    expect(EDIT).toContain("formatText(t.emailSubscribers.suppression.notice, { reason: suppression.label })");
  });
});
