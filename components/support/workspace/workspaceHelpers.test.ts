import { describe, expect, it } from "vitest";
import { assigneeId, formatRelativeTime, getSlaTargetState, profileContactId, visitorEmail } from "./workspaceHelpers";
import { id } from "@/lib/constants/i18n/id";

describe("assigneeId", () => {
  it("a staff reply (ASG-1) shows from the refetched detail before the queue row polls", () => {
    expect(assigneeId({ assigned_user_id: "a" }, { assigned_user_id: null })).toBe("a");
  });

  it("an unassign in the detail wins over a stale row", () => {
    expect(assigneeId({ assigned_user_id: null }, { assigned_user_id: "a" })).toBeNull();
  });

  it("falls back to the row while the detail is loading or lacks the field", () => {
    expect(assigneeId(undefined, { assigned_user_id: "a" })).toBe("a");
    expect(assigneeId({}, { assigned_user_id: "a" })).toBe("a");
    expect(assigneeId(undefined, {})).toBeNull();
  });
});

describe("visitorEmail", () => {
  it("prefers the fetched detail over the queue row", () => {
    expect(
      visitorEmail({ external_contact_email: "new@mail.com" }, { external_contact_email: "old@mail.com" }),
    ).toBe("new@mail.com");
  });

  it("falls back to the queue row while the detail is loading or has none", () => {
    expect(visitorEmail(undefined, { external_contact_email: "budi@mail.com" })).toBe("budi@mail.com");
    expect(visitorEmail({ external_contact_email: null }, { external_contact_email: "budi@mail.com" })).toBe(
      "budi@mail.com",
    );
  });

  it("is null when neither copy has an email", () => {
    expect(visitorEmail({ external_contact_email: null }, {})).toBeNull();
    expect(visitorEmail(undefined, { external_contact_email: "  " })).toBeNull();
  });
});

describe("profileContactId", () => {
  it("shows the contact as soon as the WS-refetched detail has it, before the queue polls", () => {
    expect(profileContactId({ contact_id: "k1" }, { contact_id: null })).toBe("k1");
  });

  it("prefers the detail when the queue row still holds an older contact (e.g. after a merge)", () => {
    expect(profileContactId({ contact_id: "k2" }, { contact_id: "k1" })).toBe("k2");
  });

  it("falls back to the queue row", () => {
    expect(profileContactId(undefined, { contact_id: "k1" })).toBe("k1");
  });

  it("is null for a widget chat still handled by the bot", () => {
    expect(profileContactId({ contact_id: null }, { contact_id: null })).toBeNull();
  });
});

describe("formatRelativeTime", () => {
  const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

  it("writes compact English times by default", () => {
    expect(formatRelativeTime(ago(10_000))).toBe("now");
    expect(formatRelativeTime(ago(5 * 60_000))).toBe("5m");
    expect(formatRelativeTime(ago(3 * 3_600_000))).toBe("3h");
    expect(formatRelativeTime(ago(2 * 86_400_000))).toBe("2d");
  });

  it("writes them in Indonesian with the Indonesian words", () => {
    const text = id.workspace.relativeTime;
    expect(formatRelativeTime(ago(10_000), text, "id-ID")).toBe("baru saja");
    expect(formatRelativeTime(ago(5 * 60_000), text, "id-ID")).toBe("5 mnt");
    expect(formatRelativeTime(ago(2 * 86_400_000), text, "id-ID")).toBe("2 hr");
  });
});

describe("getSlaTargetState", () => {
  const now = Date.parse("2026-12-14T10:00:00Z");
  const inTenMinutes = "2026-12-14T10:10:00Z";

  it("labels the target in English by default", () => {
    expect(getSlaTargetState(false, true, inTenMinutes, now).statusLabel).toBe("Breached");
    expect(getSlaTargetState(true, false, inTenMinutes, now).statusLabel).toBe("Met");
    expect(getSlaTargetState(false, false, inTenMinutes, now).statusLabel).toBe("Due in 10:00");
  });

  it("labels the target in Indonesian", () => {
    const text = id.workspace.sla;
    expect(getSlaTargetState(false, true, inTenMinutes, now, text).statusLabel).toBe("Lewat batas");
    expect(getSlaTargetState(false, false, inTenMinutes, now, text).statusLabel).toBe("Sisa 10:00");
  });
});
