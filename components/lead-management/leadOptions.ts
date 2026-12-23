// components/lead-management/leadOptions.ts
//
// The fixed choices of the lead forms (Add Lead and Lead detail) and the
// lead table/board. Each value is what the API stores; the label comes from
// the dictionary, so the same lead reads "Qualified" in English and
// "Memenuhi Syarat" in Indonesian.

import type { DealStage } from "@/components/pipeline/SelectDealStage";
import type { Dictionary } from "@/lib/constants/i18n/en";

type LeadsText = Dictionary["leads"];
/** A form error kept as a key of `t.leads.form.errors`. */
export type LeadFormErrorKey = keyof LeadsText["form"]["errors"];
type ChipColors = Pick<DealStage, "bgColor" | "textColor">;

export const LEAD_STATUS_VALUES = ["New", "Contacted", "Qualified", "Unqualified"] as const;
export const LEAD_SOURCE_VALUES = ["Web Form", "WhatsApp", "Manual Entry"] as const;
export const LEAD_TAG_VALUES = ["Urgent", "Renewal", "High Value", "Trial User"] as const;
export const INDUSTRY_VALUES = [
  "Healthcare",
  "Finance",
  "Logistics",
  "Manufacturing",
  "SaaS",
  "Customer Support",
  "Technology",
  "Other",
] as const;
export const COMPANY_SIZE_VALUES = ["1-50 Employees", "51-200 Employees", "201+ Employees"] as const;

const STATUS_COLORS: Record<(typeof LEAD_STATUS_VALUES)[number], ChipColors> = {
  New: { bgColor: "bg-[#E8F0FF]", textColor: "text-blue-700" },
  Contacted: { bgColor: "bg-[#FFF0E8]", textColor: "text-orange-700" },
  Qualified: { bgColor: "bg-[#F3EEFF]", textColor: "text-purple-700" },
  Unqualified: { bgColor: "bg-[#FFE8E8]", textColor: "text-red-700" },
};

const TAG_COLORS: Record<(typeof LEAD_TAG_VALUES)[number], ChipColors> = {
  Urgent: { bgColor: "bg-[#FFF0E8]", textColor: "text-orange-700" },
  Renewal: { bgColor: "bg-[#FFE8F0]", textColor: "text-pink-700" },
  "High Value": { bgColor: "bg-[#F0E8FF]", textColor: "text-purple-700" },
  "Trial User": { bgColor: "bg-[#F3F4F6]", textColor: "text-gray-700" },
};

/** A stored value's label; a value the list does not know shows as it is. */
export function labelOf(labels: Record<string, string>, value: string | null | undefined): string {
  if (!value) return "";
  return labels[value] ?? value;
}

export const leadStatusOptions = (text: LeadsText): DealStage[] =>
  LEAD_STATUS_VALUES.map((value) => ({ value, label: text.statuses[value], ...STATUS_COLORS[value] }));

export const leadTagOptions = (text: LeadsText): DealStage[] =>
  LEAD_TAG_VALUES.map((value) => ({ value, label: text.tags[value], ...TAG_COLORS[value] }));

/** Select options, led by the empty "Select ..." choice the forms always had. */
export const leadSourceOptions = (text: LeadsText) => [
  { value: "", label: text.form.placeholders.leadSource },
  ...LEAD_SOURCE_VALUES.map((value) => ({ value, label: text.sources[value] })),
];

export const industryOptions = (text: LeadsText) => [
  { value: "", label: text.form.placeholders.industry },
  ...INDUSTRY_VALUES.map((value) => ({ value, label: text.industries[value] })),
];

export const companySizeOptions = (text: LeadsText) => [
  { value: "", label: text.form.placeholders.companySize },
  ...COMPANY_SIZE_VALUES.map((value) => ({ value, label: text.companySizes[value] })),
];
