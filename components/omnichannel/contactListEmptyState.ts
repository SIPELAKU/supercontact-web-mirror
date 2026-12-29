// components/omnichannel/contactListEmptyState.ts
//
// What the contact list of /omnichannel says when it shows no contact. It used
// to say 'No contacts found for ""' for all of these, also when the company
// had no contact yet and when the list could not be loaded.

export type ContactListEmptyState =
    /** The request failed: nothing is known about the contacts. */
    | "error"
    /** No search and no filter: the company has no contact yet. */
    | "none"
    /** A search with no match, over all contacts. */
    | "search"
    /** A search with no match, inside a channel tab or a time window. */
    | "searchFiltered"
    /** No search, but a channel tab or a time window has no contact. */
    | "filtered"
    /** The SMS tab, all time, no search: nobody has sent an SMS yet. */
    | "sms";

export function contactListEmptyState({
    isError,
    searchTerm,
    channelFilter,
    timeFilter,
}: {
    isError: boolean;
    /** The text the list was asked for, not the text still being typed. */
    searchTerm: string;
    channelFilter: string;
    /** Days of the time window; 0 = all time. */
    timeFilter: number;
}): ContactListEmptyState {
    if (isError) return "error";
    const isFiltered = channelFilter !== "all" || timeFilter !== 0;
    if (searchTerm) return isFiltered ? "searchFiltered" : "search";
    // The SMS tab lists only contacts with an SMS conversation, and a new SMS
    // cannot be started (smsChannel.ts): say how contacts get there.
    if (channelFilter === "sms" && timeFilter === 0) return "sms";
    return isFiltered ? "filtered" : "none";
}
