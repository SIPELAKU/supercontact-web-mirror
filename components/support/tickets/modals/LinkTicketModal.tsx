"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppButton } from "@/components/ui/app-button";
import { AppSelect } from "@/components/ui/app-select";
import { TicketPickerAutocomplete } from "../detail/TicketPickerAutocomplete";
import { useCreateTicketLink } from "@/lib/hooks/useTickets";
import { notify } from "@/lib/notifications";
import { Ticket, TicketLinkType, TICKET_LINK_TYPES } from "@/lib/types/Ticket";
import { useT } from "@/lib/hooks/useT";

interface LinkTicketModalProps {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket;
}

export function LinkTicketModal({ isOpen, onClose, ticket }: LinkTicketModalProps) {
    const [related, setRelated] = useState<Ticket | null>(null);
    const [linkType, setLinkType] = useState<TicketLinkType>("related");
    const linkMutation = useCreateTicketLink(ticket.id);
    const { t } = useT();
    const text = t.ticketDetail.linkModal;
    const linkTypeOptions = TICKET_LINK_TYPES.map((value) => ({ value, label: t.ticketDetail.links.types[value] }));

    const handleClose = () => {
        setRelated(null);
        setLinkType("related");
        onClose();
    };

    const handleLink = async () => {
        if (!related) return;
        try {
            await linkMutation.mutateAsync({ linkedTicketId: related.id, linkType });
            notify.success(text.linked);
            handleClose();
        } catch (error: any) {
            notify.error(t.tickets.toasts.error, { description: error.message || text.failed });
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose} maxWidth="sm">
            <DialogContent>
                <DialogHeader className="p-0 m-0">
                    <DialogTitle className="text-[#5479EE] p-0 m-0" style={{ fontSize: "22px", fontWeight: "bold", padding: 0, margin: 0 }}>
                        {text.title}
                    </DialogTitle>
                    <p className="text-sm text-gray-500 mt-1">{text.description}</p>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">
                            {text.relationship}
                        </label>
                        <AppSelect
                            options={linkTypeOptions}
                            value={linkType}
                            isBgWhite={true}
                            onChange={(e) => setLinkType(e.target.value as TicketLinkType)}
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">
                            {text.ticket}
                        </label>
                        <TicketPickerAutocomplete
                            excludeTicketId={ticket.id}
                            value={related}
                            onChange={setRelated}
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-2">
                    <AppButton variantStyle="outline" onClick={handleClose}>
                        {text.cancel}
                    </AppButton>
                    <AppButton
                        variantStyle="primary"
                        onClick={handleLink}
                        disabled={!related || linkMutation.isPending}
                    >
                        {linkMutation.isPending ? text.linking : text.link}
                    </AppButton>
                </div>
            </DialogContent>
        </Dialog>
    );
}
