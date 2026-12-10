"use client";

import { Lead, LeadSource, LeadStatus } from "@/lib/models/types";
import { cn } from "@/lib/utils";
import ManualEntry from "@/public/manual-entry.svg";
import WAIcon from "@/public/wa.svg";
import { format } from "date-fns";
import { Globe } from "lucide-react";
import Image from "next/image";
import * as React from "react";
import type { Dictionary } from "@/lib/constants/i18n/en";
import type { Language } from "@/lib/constants/i18n";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";
import { labelOf } from "../leadOptions";

// Status badge colors
const statusColors: Record<LeadStatus, string> = {
  "New": "bg-[#EBEBEB] text-[#617589]",
  "Contacted": "bg-[#E8F4FD] text-[#2980B9]",
  "Qualified": "bg-[#F7EEFF] text-[#6B21A8]",
  "Unqualified": "bg-[#FCE8E8] text-[#C0392B]",
};

// Source icon mapping
export const sourceIcon: Record<LeadSource, React.ReactNode> = {
  "Web Form": <Globe className="h-4 w-4 text-black" />,
  // wa.svg is drawn in near-black (#111418): inverted in dark mode, or it disappears.
  "WhatsApp": <Image src={WAIcon} className="h-4 w-4 text-black dark:invert" alt={"wa-icon"} />,
  "Manual Entry": <Image src={ManualEntry} alt={"manual-entry"} className="h-4 w-4" />,
};

import { MRT_ColumnDef } from "@/components/ui/super-table";

// Column definitions for MUI Table using SuperTable formatting
/** The values the lead list filters by; declared on the table via `filters`. */
export const LEAD_STATUSES: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Unqualified'];
export const LEAD_SOURCES: LeadSource[] = ['Web Form', 'WhatsApp', 'Manual Entry'];

// The header texts, the status/source labels and the date follow the app
// language; the cell VALUE stays the stored one, so the filters and the Kanban
// filter parsing keep comparing API values.
export const leadColumns = (
  text: Dictionary["leads"],
  language: Language,
): MRT_ColumnDef<Lead>[] => [
  {
    accessorFn: (row) => row.contact?.name ?? "",
    id: "lead_name",
    header: text.columns.name,
    Cell: ({ row }) => <span className="text-black font-medium">{row.original.contact?.name ?? "—"}</span>,
  },
  {
    accessorKey: "lead_status",
    header: text.columns.status,
    Cell: ({ cell }) => (
      <span
        className={cn(
          "px-3 py-1 rounded-md text-white text-sm font-medium whitespace-nowrap",
          statusColors[cell.getValue<LeadStatus>()]
        )}
      >
        {labelOf(text.statuses, cell.getValue<string>())}
      </span>
    ),
  },
  {
    accessorKey: "lead_source",
    header: text.columns.source,
    Cell: ({ cell }) => (
      <div className="flex items-center gap-2 text-black whitespace-nowrap">
        {sourceIcon[cell.getValue<LeadSource>()]}
        <span>{labelOf(text.sources, cell.getValue<string>())}</span>
      </div>
    ),
  },
  {
    // Phase 3 (spec I6): a SECOND, optional column beside Source, not a
    // replacement for it. `lead_source` keeps its enum, its icon map and its
    // own filter - the channel is the row a price list can be assigned to.
    // Blank for every lead written before the channel existed.
    accessorFn: (row) => row.sales_channel?.name ?? "",
    id: "sales_channel",
    header: text.columns.channel,
    Cell: ({ row }) => (
      <span className="text-[#6B7280] whitespace-nowrap">
        {row.original.sales_channel?.name ?? "—"}
      </span>
    ),
  },
  {
    accessorFn: (row) => row.user?.fullname ?? "",
    id: "user",
    header: text.columns.assignedTo,
    Cell: ({ row }) => (
      <span className="text-[#6B7280]">{row.original.user?.fullname ?? text.unassigned}</span>
    ),
  },
  {
    accessorFn: (row) => {
      const dateStr = row.contact?.last_contacted?.created_at;
      if (!dateStr) return null;
      return new Date(dateStr);
    },
    id: "last_contacted",
    header: text.columns.lastContacted,
    filterVariant: 'date-range',
    filterFn: 'betweenInclusive',
    enableColumnFilter: true,
    Cell: ({ cell }) => {
      const val = cell.getValue<Date | null>();
      if (!val) return <span className="text-[#6B7280]">-</span>;

      try {
        return (
          <span className="text-[#6B7280] whitespace-nowrap">
            {format(val, text.lastContactedFormat, { locale: dateFnsLocale(language) })}
          </span>
        );
      } catch (error) {
        return <span className="text-[#6B7280]">-</span>;
      }
    },
  },
];
