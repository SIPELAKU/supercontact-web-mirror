// lib/utils/assistantSalesReload.ts
// What to load again once the assistant's card saved a sales or marketing record: the React
// Query lists by their key, and the pages that load on their own through
// useSalesChanged.

import { useContactChanges } from "@/lib/store/contactChanges";
import { useSalesChanges, type SalesRecordKind } from "@/lib/store/salesChanges";

interface Reload {
  queryKeys: string[];
  markChanged: (id: string) => void;
}

const mark = (kind: SalesRecordKind) => (id: string) => useSalesChanges.getState().markSalesChanged(kind, id);

// The card can bring a new contact with it, and does not say which.
const markWithContacts = (kind: SalesRecordKind) => (id: string) => {
  mark(kind)(id);
  useContactChanges.getState().markContactChanged(null);
};

export const SALES_RELOADS: Record<SalesRecordKind, Reload> = {
  lead: {
    queryKeys: ["leads", "deal-leads", "quotation-leads", "pipelines", "contacts", "all-contacts"],
    markChanged: markWithContacts("lead"),
  },
  deal: {
    queryKeys: ["pipelines", "leads", "sales-dashboard"],
    markChanged: mark("deal"),
  },
  // A deal is worth what its product costs, so a new price changes deals too.
  product: {
    queryKeys: ["products", "product", "product-variants", "pipelines", "sales-dashboard"],
    markChanged: mark("product"),
  },
  // The quotation pages load on their own.
  quotation: {
    queryKeys: [],
    markChanged: mark("quotation"),
  },
  recipient: {
    queryKeys: ["wa-recipients", "contacts", "all-contacts"],
    markChanged: markWithContacts("recipient"),
  },
  // Adding people to a group or a mailing list saves them as recipients or
  // subscribers too.
  broadcast_group: {
    queryKeys: ["group-broadcasts", "group-broadcast-detail", "wa-recipients", "contacts", "all-contacts"],
    markChanged: markWithContacts("broadcast_group"),
  },
  broadcast: {
    queryKeys: ["broadcasts", "broadcast-detail"],
    markChanged: mark("broadcast"),
  },
  subscriber: {
    queryKeys: ["subscribers", "contacts", "all-contacts", "email-marketing-overview"],
    markChanged: markWithContacts("subscriber"),
  },
  mailing_list: {
    queryKeys: ["mailing-lists", "mailing-list", "subscribers", "contacts", "all-contacts", "email-marketing-overview"],
    markChanged: markWithContacts("mailing_list"),
  },
  campaign: {
    queryKeys: ["campaigns", "email-marketing-overview"],
    markChanged: mark("campaign"),
  },
  // The Notes page loads on its own.
  note: {
    queryKeys: [],
    markChanged: mark("note"),
  },
};
