import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/constants/i18n/en";
import { id } from "@/lib/constants/i18n/id";
import { sendsInvitationOnEdit } from "@/components/users/invitationOnEdit";

// Settings > Users: the API sends invitation emails in the background, so a
// success only means the email is on its way, not that it arrived.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");

describe("an edit that sends a new invitation", () => {
  it("is a pending user whose email changed", () => {
    expect(sendsInvitationOnEdit("Pending", "a@contoh.id", "b@contoh.id")).toBe(true);
  });

  it("is not a pending user saved with the same email", () => {
    expect(sendsInvitationOnEdit("Pending", "a@contoh.id", "a@contoh.id")).toBe(false);
  });

  it("is not an active user (the API refuses a new email for them)", () => {
    expect(sendsInvitationOnEdit("Active", "a@contoh.id", "b@contoh.id")).toBe(false);
    expect(sendsInvitationOnEdit(undefined, "a@contoh.id", "b@contoh.id")).toBe(false);
  });

  it("uses the status the users table shows Pending for", () => {
    expect(read("components/users/users-table/TableListUsers.tsx")).toContain('hidden: (row: ManageUser) => row.status !== "Pending",');
  });
});

describe("the success messages say the invitation is being sent", () => {
  it.each([
    ["id", id, /sedang dikirim/],
    ["en", en, /is being sent/],
  ] as const)("%s: add, edit with a new email, and resend", (_, dict, beingSent) => {
    expect(dict.users.form.addedDescription).toMatch(beingSent);
    expect(dict.users.form.editedInvitationDescription).toMatch(beingSent);
    expect(dict.users.invitationSent).toMatch(beingSent);
    expect(dict.users.invitationSentDescription).toMatch(beingSent);
    for (const text of [dict.users.form.addedDescription, dict.users.form.editedInvitationDescription, dict.users.invitationSentDescription]) {
      expect(text).toContain("{email}");
    }
  });

  it("no longer says it was sent", () => {
    expect(id.users.form.addedDescription).not.toMatch(/^Undangan dikirim/);
    expect(id.users.invitationSent).not.toBe("Undangan dikirim ulang");
    expect(en.users.form.addedDescription).not.toMatch(/^Invitation sent/);
  });

  it("are the ones the three places show", () => {
    expect(read("components/users/users-modal/add-users.tsx")).toContain("description: formatText(text.addedDescription, { email }),");
    const edit = read("components/users/users-modal/edit-users.tsx");
    expect(edit).toContain("if (sendsInvitationOnEdit(user.status, user.email, email)) {");
    expect(edit).toContain("notify.success(text.edited, { description: formatText(text.editedInvitationDescription, { email }) });");
    const list = read("components/users/UsersClient.tsx");
    expect(list).toContain("notify.success(text.invitationSent, {");
    expect(list).toContain("description: formatText(text.invitationSentDescription, { email: user.email }),");
  });
});
