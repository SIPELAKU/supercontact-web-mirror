import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { firstItems, joinNames } from "@/lib/utils/namedItems";
import { visibleChips } from "@/components/whatsapp-marketing/broadcasting-wa/modals/broadcastAudience";
import { NAMES_SHOWN } from "./linked-names";
import { GROUP_PERMISSION, MAILING_LIST_PERMISSION, groupHref, mailingListHref } from "@/lib/config/marketingLinks";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

// API 1.200.0: GET /subscribers gives each subscriber its `mailing_lists`,
// GET /recipients each recipient its `broadcast_groups` ({id, name}, sorted by
// name, [] for none). The tables show them in a column: the first two names,
// then "+N". The API cannot sort by them.
const read = (path: string) => readFileSync(path, "utf8");
const COMPONENT = read("components/ui/linked-names.tsx");
const EDIT = read("components/email-marketing/subscribers/modals/EditSubscriberModal.tsx");
const TABLES = {
  subscribers: {
    code: read("components/email-marketing/subscribers/SubscribersTable.tsx"),
    id: "mailing_lists",
    field: "row.original.mailing_lists",
    imports: "import { MAILING_LIST_PERMISSION, mailingListHref } from '@/lib/config/marketingLinks';",
    permission: "can(MAILING_LIST_PERMISSION)",
    gate: "href={canOpenLists ? mailingListHref : null}",
  },
  recipients: {
    code: read("components/whatsapp-marketing/recipients/RecipientsTable.tsx"),
    id: "broadcast_groups",
    field: "row.original.broadcast_groups",
    imports: "import { GROUP_PERMISSION, groupHref } from '@/lib/config/marketingLinks';",
    permission: "can(GROUP_PERMISSION)",
    gate: "href={canOpenGroups ? groupHref : null}",
  },
};

const between = (code: string, start: string, end: string) => {
  const from = code.indexOf(start);
  expect(from).toBeGreaterThan(-1);
  const to = code.indexOf(end, from + start.length);
  expect(to).toBeGreaterThan(from);
  return code.slice(from, to);
};

const lists = ["Newsletter", "VIP", "Promo", "Event", "Leads"].map((name, i) => ({ id: `l${i}`, name }));

describe("the first names, then how many more", () => {
  it("shows two names", () => {
    expect(NAMES_SHOWN).toBe(2);
  });

  it("keeps the rest for the +N hint", () => {
    expect(firstItems(lists, 2)).toEqual({ shown: lists.slice(0, 2), hidden: lists.slice(2) });
    expect(firstItems(lists.slice(0, 2), 2)).toEqual({ shown: lists.slice(0, 2), hidden: [] });
    expect(firstItems([], 2)).toEqual({ shown: [], hidden: [] });
  });

  it("writes every name into the export file", () => {
    expect(joinNames(lists.slice(0, 3))).toBe("Newsletter, VIP, Promo");
    expect(joinNames([])).toBe("");
    expect(joinNames(undefined)).toBe("");
    expect(joinNames(null)).toBe("");
  });

  it("is the same helper as the broadcast pickers' chips", () => {
    expect(visibleChips(lists, 2)).toEqual({ shown: lists.slice(0, 2), hidden: 3 });
  });
});

describe("the cell", () => {
  it("says - for none", () => {
    expect(COMPONENT).toContain("if (list.length === 0) return <>-</>;");
  });

  it("links a name only with an address, and the click stays off the row", () => {
    const linked = between(COMPONENT, "{href ? (", ") : (");
    expect(linked).toContain("component={Link}");
    expect(linked).toContain("href={href(item.id)}");
    expect(linked).toContain("onClick={keepRowClosed}");
    expect(between(COMPONENT, ") : (", ")}")).not.toContain("href");
    expect(COMPONENT).toContain("const keepRowClosed = (event: React.MouseEvent) => event.stopPropagation();");
  });

  it("names the rest on hover or tap, without opening the row", () => {
    const more = between(COMPONENT, "{hidden.length > 0 && (", "</Tooltip>");
    expect(more).toContain("enterTouchDelay={0}");
    expect(more).toContain("hidden.map((item) =>");
    expect(more).toContain("label={`+${hidden.length}`} onClick={keepRowClosed}");
  });
});

describe.each(Object.entries(TABLES))("the %s table", (_, table) => {
  const column = () => between(table.code, `id: '${table.id}'`, "),\r\n      },");

  it("has the column last, not sortable, with every name in the export", () => {
    expect(column()).toContain("enableSorting: false,");
    expect(column()).toMatch(/accessorFn: \(row\) => joinNames\(row\.\w+\),/);
    expect(column()).toContain(`<LinkedNames items={${table.field}}`);
    expect(table.code.indexOf(`id: '${table.id}'`)).toBeGreaterThan(table.code.indexOf("accessorKey: 'position'"));
  });

  it("links to the page only for who may open it", () => {
    expect(table.code).toContain(table.imports);
    expect(table.code).toContain(table.permission);
    expect(column()).toContain(table.gate);
  });
});

describe("links and permissions", () => {
  it("open the page of the list or the group, for the permission of its menu", () => {
    expect(mailingListHref("l1")).toBe("/email-marketing/mailing-lists/l1");
    expect(groupHref("g1")).toBe("/whatsapp-marketing/group-broadcasting/g1");
    expect(MAILING_LIST_PERMISSION).toBe("mailing_lists");
    expect(GROUP_PERMISSION).toBe("broadcast_groups");
  });
});

describe("the Edit Subscriber window", () => {
  const section = () => between(EDIT, "{mailingLists && (", "{/* Custom Fields */}");

  it("shows every mailing list, after the address, only when the API sends them", () => {
    expect(EDIT).toContain("const mailingLists = subscriberData?.mailing_lists;");
    expect(EDIT.indexOf("{mailingLists && (")).toBeGreaterThan(EDIT.indexOf("{text.address}"));
    expect(section()).toContain(
      '<LinkedNames items={mailingLists} href={canOpenLists ? mailingListHref : null} variant="field" />',
    );
    expect(EDIT).toContain("const canOpenLists = usePermission().can(MAILING_LIST_PERMISSION);");
  });

  it("says when there is none, and where to change them", () => {
    expect(section()).toMatch(/mailingLists\.length > 0 \? \([\s\S]*\) : \([\s\S]*\{text\.noMailingLists\}/);
    expect(section()).toContain("{text.mailingListsHint}");
  });

  it("shows them only: nothing saves them", () => {
    expect(between(EDIT, "const handleSubmit", "notify.error")).not.toContain("mailing");
  });

  it("in a form, every name shows, wraps, and opens in a new tab", () => {
    expect(COMPONENT).toContain('const { shown, hidden } = firstItems(list, inField ? list.length : NAMES_SHOWN);');
    expect(COMPONENT).toContain('className={inField ? "flex flex-wrap gap-1.5" : "flex min-w-0 items-center gap-1"}');
    expect(between(COMPONENT, "{href ? (", ") : (")).toContain('{...(inField && { target: "_blank", rel: "noopener noreferrer" })}');
  });
});

describe("texts", () => {
  it("names the columns in both languages", () => {
    expect(id.emailSubscribers.columns.mailingLists).toBe("Mailing List");
    expect(en.emailSubscribers.columns.mailingLists).toBe("Mailing Lists");
    expect(id.waRecipients.columns.groups).toBe("Grup");
    expect(en.waRecipients.columns.groups).toBe("Groups");
    expect(id.emailSubscribers.form.mailingLists).toBe("Mailing List");
    expect(en.emailSubscribers.form.mailingLists).toBe("Mailing Lists");
    expect(id.emailSubscribers.form.noMailingLists).toBe("Belum masuk mailing list mana pun.");
    expect(en.emailSubscribers.form.mailingListsHint).toBe("To add or remove them, open the Mailing Lists menu.");
  });
});
