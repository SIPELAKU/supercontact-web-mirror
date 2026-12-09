"use client";

import { format } from "date-fns";
import { contactSourceLabel } from "@/lib/constants/contact-source";
import type { DuplicateContactDetails } from "@/lib/utils/contactDuplicate";
import { useT } from "@/lib/hooks/useT";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";
import { formatText } from "@/lib/utils/language";

interface ExistingContactSummaryProps {
  contact: DuplicateContactDetails["existing_contact"];
}

// The contact already in the database: name, email · phone, source and date.
export const ExistingContactSummary = ({ contact }: ExistingContactSummaryProps) => {
  const { t, language } = useT();
  const text = t.contacts.duplicate;
  const reach = [contact.email, contact.phone_number].filter(Boolean).join(" · ");
  const created = contact.created_at
    ? formatText(text.created, {
        date: format(new Date(contact.created_at), "dd MMM yyyy", { locale: dateFnsLocale(language) }),
      })
    : "";

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{text.existingContact}</p>
      <p className="mt-1 font-semibold text-gray-900">{contact.name || "-"}</p>
      {reach && <p className="text-gray-700">{reach}</p>}
      <p className="mt-1 text-xs text-gray-500">
        {contactSourceLabel(contact.source, t.contacts.sources)}
        {created ? ` · ${created}` : ""}
      </p>
    </div>
  );
};
