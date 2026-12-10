import type { DealLead } from "@/lib/api/pipelines";
import { en, type Dictionary } from "@/lib/constants/i18n/en";
import { formatText } from "@/lib/utils/language";

/** One lead in the deal form's Client/Account picker. */
export interface LeadOption {
  /** The lead id - unique even when one client has several leads. */
  value: string;
  /** The client's name, shown in the input once picked. */
  label: string;
  /** Second line in the list, telling apart several leads of one client. */
  detail: string;
  contactId: string;
  assignedTo: string;
  assigneeName: string;
}

/** `text` is t.dealForm; English without it. */
export function toLeadOption(lead: DealLead, text: Dictionary["dealForm"] = en.dealForm): LeadOption {
  const assigneeName = lead.user?.fullname ?? "";
  return {
    value: lead.id,
    label: lead.contact?.name || lead.contact?.company || text.unnamedClient,
    detail: [lead.lead_status, assigneeName && formatText(text.leadAssignedTo, { name: assigneeName })]
      .filter(Boolean)
      .join(" · "),
    contactId: lead.contact_id,
    assignedTo: lead.assigned_to ?? "",
    assigneeName,
  };
}
