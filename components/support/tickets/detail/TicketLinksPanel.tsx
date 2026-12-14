"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useTicketLinks, useDeleteTicketLink } from "@/lib/hooks/useTickets";
import { usePermission } from "@/lib/hooks/usePermission";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { notify } from "@/lib/notifications";
import { TicketStatusBadge } from "../TicketBadges";
import { useT } from "@/lib/hooks/useT";
import { valueLabel } from "@/lib/utils/language";

interface TicketLinksPanelProps {
    ticketId: string;
}

export function TicketLinksPanel({ ticketId }: TicketLinksPanelProps) {
    const { data } = useTicketLinks(ticketId);
    const links = data?.data?.data || [];
    const deleteMutation = useDeleteTicketLink(ticketId);
    const { can } = usePermission();
    const canWrite = can(["tickets:write:my", "tickets:write:team", "tickets"]);
    const { confirm, confirmationPopup } = useConfirmationPopup();
    const { t } = useT();
    const text = t.ticketDetail.links;

    if (links.length === 0) return null;

    const handleRemove = (linkId: string) => {
        confirm({
            variant: "danger",
            title: text.removeTitle,
            description: text.removeDescription,
            confirmText: text.removeConfirm,
            onConfirm: async () => {
                try {
                    await deleteMutation.mutateAsync(linkId);
                    notify.success(text.removed);
                } catch (error: any) {
                    notify.error(t.tickets.toasts.error, { description: error.message || text.removeFailed });
                }
            },
        });
    };

    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h4 className="mb-3 text-xs font-bold uppercase text-gray-400">{text.title}</h4>
            <div className="space-y-2">
                {links.map((link) => (
                    <div
                        key={link.id}
                        className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2"
                    >
                        <div className="min-w-0">
                            <span className="mr-2 shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                                {valueLabel(text.types, link.link_type)}
                            </span>
                            <Link
                                href={`/support/tickets/${link.other_ticket.id}`}
                                className="text-sm font-medium text-[#5479EE] hover:underline"
                            >
                                #{link.other_ticket.ticket_code} - {link.other_ticket.subject}
                            </Link>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <TicketStatusBadge status={link.other_ticket.status} />
                            {canWrite && (
                                <button
                                    onClick={() => handleRemove(link.id)}
                                    className="text-gray-400 hover:text-red-600"
                                    aria-label={text.remove}
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
            {confirmationPopup}
        </div>
    );
}
