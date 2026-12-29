import { beforeEach, describe, expect, it } from "vitest";
import { useContactChanges } from "@/lib/store/contactChanges";
import { useSalesChanges, type SalesRecordKind } from "@/lib/store/salesChanges";
import { SALES_RELOADS } from "./assistantSalesReload";

beforeEach(() => {
  useSalesChanges.setState({ version: 0, kind: null, recordId: null });
  useContactChanges.setState({ version: 0, contactId: null });
});

describe("SALES_RELOADS", () => {
  it.each<[SalesRecordKind, string[]]>([
    ["lead", ["leads", "deal-leads", "quotation-leads", "pipelines", "contacts", "all-contacts"]],
    ["deal", ["pipelines", "leads", "sales-dashboard"]],
    ["product", ["products", "product", "product-variants", "pipelines", "sales-dashboard"]],
    ["quotation", []],
    ["recipient", ["wa-recipients", "contacts", "all-contacts"]],
    ["broadcast_group", ["group-broadcasts", "group-broadcast-detail", "wa-recipients", "contacts", "all-contacts"]],
    ["broadcast", ["broadcasts", "broadcast-detail"]],
    ["subscriber", ["subscribers", "contacts", "all-contacts", "email-marketing-overview"]],
    [
      "mailing_list",
      ["mailing-lists", "mailing-list", "subscribers", "contacts", "all-contacts", "email-marketing-overview"],
    ],
    ["campaign", ["campaigns", "email-marketing-overview"]],
    ["note", []],
  ])("a saved %s reloads the lists that show it", (kind, keys) => {
    expect(SALES_RELOADS[kind].queryKeys).toEqual(keys);
  });

  it.each(Object.keys(SALES_RELOADS) as SalesRecordKind[])("a saved %s tells its open pages", (kind) => {
    SALES_RELOADS[kind].markChanged("id-1");

    expect(useSalesChanges.getState()).toMatchObject({ version: 1, kind, recordId: "id-1" });
  });

  it.each<SalesRecordKind>([
    "lead",
    "recipient",
    "broadcast_group",
    "subscriber",
    "mailing_list",
  ])("a saved %s reloads the contact list, but no single contact's page", (kind) => {
    SALES_RELOADS[kind].markChanged("id-1");

    expect(useContactChanges.getState()).toMatchObject({ version: 1, contactId: null });
  });

  it.each<SalesRecordKind>(["deal", "product", "quotation", "broadcast", "campaign", "note"])("a saved %s leaves the contacts alone", (kind) => {
    SALES_RELOADS[kind].markChanged("id-1");

    expect(useContactChanges.getState().version).toBe(0);
  });
});
