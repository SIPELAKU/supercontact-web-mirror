// components/omnichannel/newContactFilters.ts
import type { ContactListChannelFilter } from "./ContactListSidebar";

export interface ContactListFilters {
    channelFilter: ContactListChannelFilter;
    /** Days of the time window; 0 = all time. */
    timeFilter: number;
}

const filled = (value: unknown) => typeof value === "string" && value.trim() !== "";

/**
 * The list filters that show a contact just added in Omnichannel. It has no
 * conversation yet, and the API lists such a contact only under All or, with a
 * number, WhatsApp, or, with an email, Email; never under SMS or a period
 * (1D/1W/1M only count messages). So a filter that would hide it goes back to
 * All, and the others stay.
 */
export function filtersShowingNewContact(
    current: ContactListFilters,
    contact: { email?: unknown; phone_number?: unknown },
): ContactListFilters {
    const channelShowsIt =
        current.channelFilter === "all" ||
        (current.channelFilter === "whatsapp" && filled(contact.phone_number)) ||
        (current.channelFilter === "email" && filled(contact.email));
    return { channelFilter: channelShowsIt ? current.channelFilter : "all", timeFilter: 0 };
}
