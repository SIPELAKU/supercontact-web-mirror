// lib/utils/assistantSalesReload.ts
// What to load again once the assistant's card saved a sales record: the React
// Query lists by their key, and the pages that load on their own through
// useSalesChanged.

import { useContactChanges } from "@/lib/store/contactChanges";
import { useSalesChanges, type SalesRecordKind } from "@/lib/store/salesChanges";

interface Reload {
  queryKeys: string[];
  markChanged: (id: string) => void;
}

const mark = (kind: SalesRecordKind) => (id: string) => useSalesChanges.getState().markSalesChanged(kind, id);

export const SALES_RELOADS: Record<SalesRecordKind, Reload> = {
  lead: {
    queryKeys: ["leads", "deal-leads", "quotation-leads", "pipelines", "contacts", "all-contacts"],
    markChanged: (id) => {
      mark("lead")(id);
      // A new lead can bring a new contact with it; the card does not say which.
      useContactChanges.getState().markContactChanged(null);
    },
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
};
