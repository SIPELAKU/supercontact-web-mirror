"use client";

import Link from "next/link";
import { Building2, ChevronRight, Mail, Phone } from "lucide-react";
import type { AssistantContact } from "@/lib/api/assistant";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import { isAppLink } from "@/lib/utils/assistantChat";

// The API sends at most this many.
const MAX_CARDS = 5;

interface ContactCardsProps {
  contacts: AssistantContact[];
  onNavigate: () => void;
}

/** Contacts the assistant found; a click opens the contact's page. */
export const ContactCards = ({ contacts, onNavigate }: ContactCardsProps) => (
  <div className="space-y-1.5">
    {contacts.slice(0, MAX_CARDS).map((contact) => {
      const details = [
        { key: "phone", icon: Phone, value: contact.phone_number },
        { key: "email", icon: Mail, value: contact.email },
        { key: "company", icon: Building2, value: contact.company },
      ].filter((detail) => detail.value);
      return (
        <Link
          key={contact.id}
          href={isAppLink(contact.url) ? contact.url : `/contact/detail/${contact.id}`}
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-[14px] border border-gray-200 bg-white px-3 py-2.5 text-gray-900 shadow-sm transition hover:border-[#5479EE]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-semibold">{contact.name || text.noName}</span>
            {details.map(({ key, icon: Icon, value }) => (
              <span key={key} className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                <Icon className="h-3 w-3 shrink-0" aria-hidden />
                <span className="truncate">{value}</span>
              </span>
            ))}
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden />
        </Link>
      );
    })}
  </div>
);
