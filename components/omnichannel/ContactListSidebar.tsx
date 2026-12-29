"use client";

import React from "react";
import { Search, UserPlus, X, Loader2, Flame, Mail, MessageCircle, Globe, Smartphone, AlertCircle, RefreshCw } from "lucide-react";
import { AppInput } from "@/components/ui/app-input";
import { AppTextarea } from "@/components/ui/app-textarea";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/hooks/useT";
import { useEndOfList } from "@/lib/hooks/useEndOfList";
import { usePermission } from "@/lib/hooks/usePermission";
import { formatText } from "@/lib/utils/language";
import { shortDistance } from "@/lib/utils/shortDistance";
import { ContactReq } from "@/lib/models/types";
import { OmnichannelContact } from "@/lib/types/omnichannel";
import { CircularProgress } from "@mui/material";
import { createSearchDraft } from "@/components/ui/super-table/components/searchDraft";
import { contactListEmptyState } from "./contactListEmptyState";

// Deliberately narrower than ChannelType: the contact-first inbox covers the
// agent-initiated channels (WhatsApp / SMS / Email) - web_widget conversations
// live in the Support Desk Workspace instead.
export type ContactListChannelFilter = "all" | "whatsapp" | "sms" | "email";

// How long typing must pause before the list is searched (user's choice,
// 2026-12-28): one request per search instead of one per key.
export const SEARCH_DELAY = 1000;

// The next contacts start loading when the end of the list is this close,
// about four rows: usually they are there before the user reaches the end.
export const LOAD_AHEAD = "300px";

interface ContactListSidebarProps {
    contacts: OmnichannelContact[];
    isLoading: boolean;
    // The list could not be loaded; onRetry asks again.
    isError: boolean;
    onRetry: () => void;
    // More contacts: onLoadMore runs when the end of the list scrolls into
    // view, while canLoadMore. If the next contacts failed, onRetryLoadMore.
    canLoadMore: boolean;
    onLoadMore: () => void;
    isLoadingMore: boolean;
    isLoadMoreError: boolean;
    onRetryLoadMore: () => void;
    // The text the list was searched for. What is being typed stays in the
    // field until typing pauses; a text set by the page shows at once.
    searchTerm: string;
    onSearchChange: (term: string) => void;
    channelFilter: ContactListChannelFilter;
    onChannelFilterChange: (filter: ContactListChannelFilter) => void;
    // Last-activity window in days; 0 = all time.
    timeFilter: number;
    onTimeFilterChange: (days: number) => void;
    selectedContactId?: string;
    onSelectContact: (contact: OmnichannelContact) => void;
    onRefresh: () => void;
    onFullSync: () => void;
    isRefreshPending: boolean;
    isNewContactOpen: boolean;
    onToggleNewContact: (open: boolean) => void;
    newContact: ContactReq;
    onNewContactChange: (contact: ContactReq) => void;
    onCreateContact: (e: React.FormEvent) => void;
    isSubmittingContact: boolean;
}

// Column 1 of the Omnichannel 3-column layout: search, refresh/full-sync,
// new-contact form toggle, and the contact list itself. Hidden on mobile
// once a contact is selected so column 2 (the conversation) gets the full
// screen - mirrors components/inbox/ChatSidebar.tsx's `md:` pattern.
const CHANNEL_FILTERS: ContactListChannelFilter[] = ["all", "whatsapp", "sms", "email"];

// Days, and the key of the button's texts (omnichannel.list.periods).
const TIME_FILTERS = [
    { value: 0, period: "all" },
    { value: 1, period: "day" },
    { value: 7, period: "week" },
    { value: 30, period: "month" },
] as const;

export default function ContactListSidebar({
    contacts,
    isLoading,
    isError,
    onRetry,
    canLoadMore,
    onLoadMore,
    isLoadingMore,
    isLoadMoreError,
    onRetryLoadMore,
    searchTerm,
    onSearchChange,
    channelFilter,
    onChannelFilterChange,
    timeFilter,
    onTimeFilterChange,
    selectedContactId,
    onSelectContact,
    onRefresh,
    onFullSync,
    isRefreshPending,
    isNewContactOpen,
    onToggleNewContact,
    newContact,
    onNewContactChange,
    onCreateContact,
    isSubmittingContact,
}: ContactListSidebarProps) {
    const { t, language } = useT();
    const text = t.omnichannel.list;
    const fields = t.contacts.columns;
    // The API lets only them refresh the emails (/emails/refresh): the guide explains the two buttons to them only.
    const canSyncEmails = usePermission().can("omnichannel:setup");
    const [typedSearch, setTypedSearch] = React.useState(searchTerm);
    const [searchDraft] = React.useState(() => createSearchDraft(searchTerm));
    React.useEffect(() => {
        if (searchDraft.receive(searchTerm)) setTypedSearch(searchTerm);
    }, [searchDraft, searchTerm]);
    React.useEffect(() => searchDraft.cancel, [searchDraft]);
    // Put after the last contact: its coming into view in the list's own box
    // loads the next ones, a little before the end. The box, not the window:
    // on a 768px-high screen the bottom of this column sits below the window.
    const listBox = React.useRef<HTMLDivElement>(null);
    const listEnd = useEndOfList(canLoadMore, onLoadMore, { box: listBox, ahead: LOAD_AHEAD });

    const emptyState = contactListEmptyState({ isError, searchTerm, channelFilter, timeFilter });
    const searchedFor = formatText(text.emptyTitle, { search: searchTerm });
    const emptyText = {
        error: { title: text.loadFailedTitle, description: text.loadFailed },
        none: { title: text.noContactsTitle, description: text.noContactsDescription },
        search: { title: searchedFor, description: text.emptyDescription },
        searchFiltered: { title: searchedFor, description: text.emptySearchFilteredDescription },
        filtered: { title: text.emptyFilteredTitle, description: text.emptyFilteredDescription },
        sms: { title: text.emptySmsTitle, description: text.emptySmsDescription },
    }[emptyState];
    return (
        <div
            className={cn(
                "w-full md:w-80 border border-gray-200 shadow-lg rounded-2xl flex-col shrink-0 z-10 bg-white",
                selectedContactId ? "hidden md:flex" : "flex"
            )}
        >
            <div className="p-4 border-b border-gray-100 flex flex-col gap-2">
                <div data-tour="omni-search" className="flex items-center gap-2">
                    <AppInput
                        placeholder={text.search}
                        value={typedSearch}
                        onChange={(e) => {
                            setTypedSearch(e.target.value);
                            searchDraft.type(e.target.value, SEARCH_DELAY, onSearchChange);
                        }}
                        startIcon={<Search />}
                        className="flex-1"
                        isBgWhite
                    />
                </div>
                {/* Channel category tabs - server-side filter, so recency
                    ordering stays correct within each category. */}
                <div data-tour="omni-channels" className="flex gap-1 rounded-full bg-gray-100 p-1">
                    {CHANNEL_FILTERS.map((filter) => (
                        <button
                            key={filter}
                            onClick={() => onChannelFilterChange(filter)}
                            className={cn(
                                "flex-1 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors",
                                channelFilter === filter
                                    ? "bg-white text-gray-900 shadow-sm"
                                    : "text-gray-500 hover:text-gray-700"
                            )}
                        >
                            {text.channels[filter]}
                        </button>
                    ))}
                </div>
                {/* Last-activity window - also server-side, composes with the
                    channel filter above. */}
                <div data-tour="omni-period" className="flex gap-1 rounded-full bg-gray-100 p-1">
                    {TIME_FILTERS.map((filter) => (
                        <button
                            key={filter.value}
                            onClick={() => onTimeFilterChange(filter.value)}
                            title={text.periodHints[filter.period]}
                            className={cn(
                                "flex-1 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors",
                                timeFilter === filter.value
                                    ? "bg-white text-gray-900 shadow-sm"
                                    : "text-gray-500 hover:text-gray-700"
                            )}
                        >
                            {text.periods[filter.period]}
                        </button>
                    ))}
                </div>
                {!isNewContactOpen && contacts.length > 0 && (
                    <AppButton
                        data-tour="omni-new-contact"
                        fullWidth
                        onClick={() => onToggleNewContact(true)}
                        startIcon={<UserPlus />}
                    >
                        {text.newContact}
                    </AppButton>
                )}
                <div data-tour={canSyncEmails ? "omni-sync" : undefined} className="flex items-center gap-2 w-full mt-2">
                    <AppButton
                        variantStyle="outline"
                        color="gray"
                        size="small"
                        className="flex-1 text-[11px] h-8 px-2 border-gray-200 text-gray-500 hover:text-gray-700 font-semibold"
                        onClick={onRefresh}
                        disabled={isRefreshPending}
                    >
                        {isRefreshPending ? text.refreshing : text.refresh}
                    </AppButton>
                    <AppButton
                        variantStyle="outline"
                        color="gray"
                        size="small"
                        className="flex-1 text-[11px] h-8 px-2 border-gray-200 text-gray-500 hover:text-gray-700 font-semibold"
                        onClick={onFullSync}
                        disabled={isRefreshPending}
                    >
                        {text.fullSync}
                    </AppButton>
                </div>
            </div>

            <div ref={listBox} className="flex-1 overflow-y-auto">
                {/* CREATE CONTACT FORM */}
                {isNewContactOpen && (
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 animate-in slide-in-from-top duration-300">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-gray-900">{text.addContact}</h3>
                            <button
                                onClick={() => onToggleNewContact(false)}
                                className="p-1 hover:bg-gray-200 rounded-full transition-colors"
                            >
                                <X className="w-4 h-4 text-gray-400" />
                            </button>
                        </div>
                        <form onSubmit={onCreateContact} className="space-y-3">
                            <AppInput
                                size="small"
                                placeholder={fields.name}
                                value={newContact.name}
                                onChange={e => onNewContactChange({ ...newContact, name: e.target.value })}
                                fullWidth
                                isBgWhite
                            />
                            <div className="flex gap-2 pt-3">
                                <AppInput
                                    size="small"
                                    placeholder={fields.email}
                                    value={newContact.email}
                                    onChange={e => onNewContactChange({ ...newContact, email: e.target.value })}
                                    fullWidth
                                    isBgWhite
                                />
                                <AppInput
                                    size="small"
                                    placeholder={fields.phone}
                                    value={newContact.phone_number}
                                    onChange={e => onNewContactChange({ ...newContact, phone_number: e.target.value })}
                                    fullWidth
                                    isBgWhite
                                />
                            </div>
                            <div className="flex gap-2">
                                <AppInput
                                    size="small"
                                    placeholder={fields.company}
                                    value={newContact.company || ""}
                                    onChange={e => onNewContactChange({ ...newContact, company: e.target.value })}
                                    fullWidth
                                    isBgWhite
                                />
                                <AppInput
                                    size="small"
                                    placeholder={fields.position}
                                    value={newContact.position}
                                    onChange={e => onNewContactChange({ ...newContact, position: e.target.value })}
                                    fullWidth
                                    isBgWhite
                                />
                            </div>
                            <AppTextarea
                                placeholder={fields.address}
                                value={newContact.address || ""}
                                onChange={e => onNewContactChange({ ...newContact, address: e.target.value })}
                                fullWidth
                                isBgWhite
                                rows={2}
                            />
                            <div className="flex gap-2 pt-3">
                                <AppButton
                                    type="button"
                                    variantStyle="outline"
                                    color="gray"
                                    className="flex-1 text-xs py-1"
                                    onClick={() => onToggleNewContact(false)}
                                >
                                    {text.cancel}
                                </AppButton>
                                <AppButton
                                    type="submit"
                                    className="flex-1 text-xs py-1"
                                    disabled={isSubmittingContact}
                                >
                                    {isSubmittingContact ? <Loader2 className="w-3 h-3 animate-spin" /> : text.create}
                                </AppButton>
                            </div>
                        </form>
                    </div>
                )}

                {/* CONTACT LIST */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
                        <CircularProgress />
                        <p className="text-sm">{text.loading}</p>
                    </div>
                ) : contacts.length > 0 ? (
                    <>
                    <div className="divide-y divide-gray-50">
                        {contacts.map((contact: OmnichannelContact, index: number) => {
                            // The API orders active conversations first (by
                            // recency), then contacts with no conversation yet
                            // - surface that grouping with one divider at the
                            // boundary instead of leaving it implicit.
                            const isFirstWithoutConversation =
                                !contact.last_message_at &&
                                (index === 0 || !!contacts[index - 1]?.last_message_at);
                            return (
                                <React.Fragment key={contact.contact_id}>
                                {isFirstWithoutConversation && (
                                    <div className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-50/60">
                                        {text.noConversations}
                                    </div>
                                )}
                                <div
                                    data-tour="omni-contact"
                                    onClick={() => onSelectContact(contact)}
                                    className={cn(
                                        "p-4 cursor-pointer transition-all hover:bg-gray-200 group flex items-start gap-3 border-b border-gray-50",
                                        selectedContactId === contact.contact_id ? "bg-blue-50/50" : ""
                                    )}
                                >
                                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600 shrink-0 text-sm">
                                        {contact.display_name ? contact.display_name.split(' ').filter(Boolean).map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() : "?"}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-1 min-w-0">
                                                <h4 className="font-bold text-gray-900 truncate text-sm">{contact.display_name}</h4>
                                                {contact.is_frequent && (
                                                    <span
                                                        className="inline-flex items-center shrink-0"
                                                        title={formatText(text.frequent, { count: contact.frequent_message_count ?? 0 })}
                                                    >
                                                        <Flame className="w-3 h-3 text-orange-500" />
                                                    </span>
                                                )}
                                            </div>
                                            {contact.last_message_at && (
                                                <span className="text-[10px] text-gray-400 whitespace-nowrap ml-2">
                                                    {shortDistance(new Date(contact.last_message_at), language)}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex justify-between items-center mt-0.5">
                                            <p className="text-xs text-gray-500 truncate flex-1">
                                                {contact.last_message_preview || contact.primary_identifier || text.noContactInfo}
                                            </p>
                                            <span className="ml-2 flex items-center gap-1 shrink-0">
                                                {contact.channel_types?.includes("whatsapp") && (
                                                    <MessageCircle className="w-3 h-3 text-emerald-500" />
                                                )}
                                                {contact.channel_types?.includes("sms") && (
                                                    <Smartphone className="w-3 h-3 text-amber-500" />
                                                )}
                                                {contact.channel_types?.includes("email") && (
                                                    <Mail className="w-3 h-3 text-blue-400" />
                                                )}
                                                {contact.channel_types?.includes("web_widget") && (
                                                    <Globe className="w-3 h-3 text-indigo-500" />
                                                )}
                                                {contact.unread_count > 0 && (
                                                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500 text-[10px] font-bold text-white shadow-sm">
                                                        {contact.unread_count > 99 ? '99+' : contact.unread_count}
                                                    </span>
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                </React.Fragment>
                            );
                        })}
                    </div>
                    {/* The next contacts: on their way, or failed with a way to ask again. */}
                    {isLoadingMore && (
                        <div role="status" className="flex items-center justify-center gap-2 py-4 text-xs text-gray-400">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {text.loadingMore}
                        </div>
                    )}
                    {isLoadMoreError && (
                        <div className="flex flex-col items-center gap-2 px-4 py-4 text-center text-xs text-gray-500">
                            {text.loadMoreFailed}
                            <AppButton
                                variantStyle="outline"
                                color="gray"
                                size="small"
                                className="h-7 px-3 text-[11px] border-gray-200 text-gray-600 font-semibold"
                                onClick={onRetryLoadMore}
                            >
                                {text.retry}
                            </AppButton>
                        </div>
                    )}
                    <div ref={listEnd} className="h-px" aria-hidden />
                    </>
                ) : (
                    // No contact at all, not only none that matches: where the page guide says contacts will appear.
                    <div data-tour={emptyState === "none" ? "omni-empty" : undefined}>
                        <EmptyState
                            className="border-none bg-transparent rounded-none py-16 px-6"
                            icon={emptyState === "error" ? AlertCircle : UserPlus}
                            title={emptyText.title}
                            description={emptyText.description}
                            action={
                                emptyState === "error"
                                    ? { label: text.retry, onClick: onRetry, icon: <RefreshCw /> }
                                    : {
                                          label: text.addContact,
                                          onClick: () => onToggleNewContact(true),
                                          icon: <UserPlus />,
                                      }
                            }
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
