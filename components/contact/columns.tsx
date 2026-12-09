"use client";

import { Contact } from "@/lib/models/types";
import { MRT_ColumnDef } from "@/components/ui/super-table";
import { tagChipStyle } from "@/lib/utils/contactTags";
import { contactSourceLabel } from "@/lib/constants/contact-source";
import type { Dictionary } from "@/lib/constants/i18n";

/** The table's columns in one language; `text` is t.contacts. */
export const contactColumns = (text: Dictionary["contacts"]): MRT_ColumnDef<Contact>[] => [
  {
    accessorKey: "name",
    header: text.columns.name,
    size: 240,
    enableColumnFilter: true,
    filterVariant: "text",
    Cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#5479EE] shrink-0 flex items-center justify-center text-white text-sm font-semibold">
          {row.original.name?.charAt(0)?.toUpperCase() || "?"}
        </div>
        <span className="font-semibold text-gray-900">{row.original.name}</span>
      </div>
    ),
  },
  {
    accessorKey: "email",
    header: text.columns.email,
    size: 240,
    enableColumnFilter: true,
    filterVariant: "text",
    Cell: ({ cell }) => (
      <span className="text-gray-900">{cell.getValue<string>() || "-"}</span>
    ),
  },
  {
    accessorKey: "phone_number",
    header: text.columns.phone,
    size: 160,
    enableColumnFilter: true,
    filterVariant: "text",
    Cell: ({ cell }) => (
      <span className="text-gray-900">{cell.getValue<string>() || "-"}</span>
    ),
  },
  {
    accessorKey: "position",
    header: text.columns.position,
    size: 170,
    filterVariant: "select",
    enableColumnFilter: true,
    Cell: ({ cell }) => (
      <span className="text-gray-900">{cell.getValue<string>() || "-"}</span>
    ),
  },
  {
    accessorKey: "company",
    header: text.columns.company,
    size: 200,
    filterVariant: "select",
    enableColumnFilter: true,
    Cell: ({ cell }) => (
      <span className="text-gray-900">{cell.getValue<string>() || "-"}</span>
    ),
  },
  {
    accessorKey: "address",
    header: text.columns.address,
    enableColumnFilter: false,
    size: 200,
    Cell: ({ cell }) => (
      <span className="truncate block text-gray-900" style={{ maxWidth: 200 }}>
        {cell.getValue<string>() || "-"}
      </span>
    ),
  },
  // Phase 3 (spec I6). The two reference columns and the contact's own tags.
  //
  // NOTE (spec A29): the type's, the region's and the tag's NAMES are NOT
  // reachable through the search box - that box matches the generated
  // `contacts.search_text` column, whose expression is left byte-identically
  // alone this phase. "Every Korporat contact in Jawa Barat with the VIP tag"
  // is the three FILTERS in the toolbar, not a search phrase.
  {
    id: "customer_type",
    accessorFn: (row) => row.customer_type?.name ?? "",
    header: text.columns.customerType,
    size: 170,
    enableColumnFilter: false,
    enableSorting: false,
    Cell: ({ row }) => (
      <span className="text-gray-900">{row.original.customer_type?.name || "-"}</span>
    ),
  },
  {
    id: "region",
    accessorFn: (row) => row.region?.name ?? "",
    header: text.columns.region,
    size: 170,
    enableColumnFilter: false,
    enableSorting: false,
    Cell: ({ row }) => <span className="text-gray-900">{row.original.region?.name || "-"}</span>,
  },
  {
    id: "tags",
    accessorFn: (row) => (row.tags ?? []).map((tag) => tag.name).join(", "),
    header: text.columns.tags,
    size: 220,
    enableColumnFilter: false,
    enableSorting: false,
    Cell: ({ row }) => {
      const tags = row.original.tags ?? [];
      if (tags.length === 0) return <span className="text-gray-400">-</span>;
      return (
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-[6px] px-2 py-0.5 text-[11px] font-medium"
              style={tagChipStyle(tag.color)}
            >
              {tag.name}
            </span>
          ))}
        </div>
      );
    },
  },
  // BE-1.1. Filtered from the toolbar; GET /contacts cannot sort by it.
  {
    id: "source",
    accessorFn: (row) => contactSourceLabel(row.source, text.sources),
    header: text.columns.source,
    size: 150,
    enableColumnFilter: false,
    enableSorting: false,
    Cell: ({ row }) => (
      <span className={row.original.source ? "text-gray-900" : "text-gray-400"}>
        {contactSourceLabel(row.original.source, text.sources)}
      </span>
    ),
  },
];
