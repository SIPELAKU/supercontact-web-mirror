import { MRT_ColumnDef } from "@/components/ui/super-table";
import { Subscriber, Campaign } from "@/lib/types/email-marketing";
import { format } from "date-fns";
import { en } from "@/lib/constants/i18n/en";
import type { Language } from "@/lib/constants/i18n";
import { dateLocale } from "@/lib/utils/language";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

// Column filters are off on both detail tabs (the endpoints take page/limit/
// search only), so these carry no filterVariant — an input that reaches
// nothing is worse than no input.

// Built per language: the headers come from the dictionary, and counts and
// dates are written the way the language writes them.
type Labels = typeof en.emailLists.detail;

export const subscriberColumns = (
  labels: Labels["subscriberColumns"] = en.emailLists.detail.subscriberColumns,
): MRT_ColumnDef<Subscriber>[] => [
  {
    accessorKey: "email",
    header: labels.email,
    Cell: ({ cell }) => (
      <span className="font-medium text-gray-900">{cell.getValue<string>()}</span>
    ),
  },
  {
    accessorKey: "name",
    header: labels.name,
    Cell: ({ cell }) => cell.getValue<string>() || "-",
  },
  {
    accessorKey: "company",
    header: labels.company,
    Cell: ({ cell }) => cell.getValue<string>() || "-",
  },
];

const percent = (part: number, whole: number, locale: string) =>
  whole > 0
    ? `${((part / whole) * 100).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
    : "—";

export const campaignColumns = (
  labels: Labels["campaignColumns"] = en.emailLists.detail.campaignColumns,
  language: Language = "en",
): MRT_ColumnDef<Campaign>[] => {
  const locale = dateLocale(language);
  return [
    {
      accessorKey: "subject",
      header: labels.subject,
      Cell: ({ cell }) => (
        <span className="font-medium text-gray-900">{cell.getValue<string>()}</span>
      ),
    },
    {
      accessorKey: "sent_at",
      header: labels.sent,
      Cell: ({ cell }) =>
        cell.getValue<string>()
          ? format(new Date(cell.getValue<string>()), "dd MMM yyyy, HH:mm", { locale: dateFnsLocale(language) })
          : "-",
    },
    {
      id: "delivered",
      header: labels.delivered,
      Cell: ({ row }) => (row.original.stats?.delivered ?? 0).toLocaleString(locale),
    },
    {
      id: "opened",
      header: labels.opened,
      Cell: ({ row }) => (row.original.stats?.opened ?? 0).toLocaleString(locale),
    },
    {
      id: "open_rate",
      header: labels.openRate,
      // "—" rather than "0%" when nothing was delivered: no data and nobody
      // opening it are different facts.
      Cell: ({ row }) =>
        percent(row.original.stats?.opened ?? 0, row.original.stats?.delivered ?? 0, locale),
    },
  ];
};
