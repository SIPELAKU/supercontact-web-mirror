import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { subscriberTarget } from "./modals/subscriberTarget";

// Fixes agreed with BE (API 1.196.2): the mailing lists picked in Add Subscriber
// are used, and a custom field removed in Edit Subscriber / Edit Contact is
// really removed. The null rule itself is tested in customFieldsUpdate.test.ts.
const read = (path: string) => readFileSync(path, "utf8");
const ADD = read("components/email-marketing/subscribers/modals/AddSubscriberModal.tsx");
const EDIT = read("components/email-marketing/subscribers/modals/EditSubscriberModal.tsx");
const LIST_DETAIL = read("components/email-marketing/mailing-lists/MailingListDetailClient.tsx");
const EDIT_CONTACT = read("components/contact/modal/EditContactModal.tsx");
const API = read("lib/api/email-marketing/subscribers.ts");

describe("Add Subscriber: the mailing lists picked decide the target", () => {
  it("is mailing_list with a list picked and subscriber without one", () => {
    expect(subscriberTarget(["list-1"])).toBe("mailing_list");
    expect(subscriberTarget(["list-1", "list-2"])).toBe("mailing_list");
    expect(subscriberTarget([])).toBe("subscriber");
  });

  it("sends that target in both the manual and the from-contacts request", () => {
    expect(ADD).toContain("const target = subscriberTarget(listIdsToSend);");
    expect(ADD.split("target: target,").length - 1).toBe(2);
    expect(ADD.split("mailing_list_ids: listIdsToSend").length - 1).toBe(2);
  });

  it("no longer takes a fixed target from the page", () => {
    expect(ADD).not.toContain("target = 'subscriber'");
    expect(ADD).not.toMatch(/target\?:/);
    expect(LIST_DETAIL).not.toContain('target="mailing_list"');
  });
});

describe("Edit forms send a removed custom field as null", () => {
  it("Edit Subscriber compares with the stored fields", () => {
    expect(EDIT).toContain("custom_fields: customFieldsUpdate(subscriberData.custom_fields, customFields),");
    expect(EDIT).not.toContain("Object.keys(customFields).length > 0 ? customFields : undefined");
  });

  it("Edit Contact compares with the stored fields", () => {
    expect(EDIT_CONTACT).toContain("custom_fields: customFieldsUpdate(initialData.custom_fields, checked.values),");
    expect(EDIT_CONTACT).not.toContain("Object.keys(checked.values).length > 0 ? checked.values : undefined");
  });

  it("the subscriber update type allows null", () => {
    expect(API).toContain("custom_fields?: Record<string, string | null>;");
  });
});
