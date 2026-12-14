"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppButton } from "@/components/ui/app-button";
import { TicketPickerAutocomplete } from "../detail/TicketPickerAutocomplete";
import { useMergeTicket } from "@/lib/hooks/useTickets";
import { notify } from "@/lib/notifications";
import { Ticket } from "@/lib/types/Ticket";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

interface MergeTicketModalProps {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket;
}

export function MergeTicketModal({ isOpen, onClose, ticket }: MergeTicketModalProps) {
    const [duplicate, setDuplicate] = useState<Ticket | null>(null);
    const mergeMutation = useMergeTicket(ticket.id);
    const { t } = useT();
    const text = t.ticketDetail.mergeModal;

    const handleClose = () => {
        setDuplicate(null);
        onClose();
    };

    const handleMerge = async () => {
        if (!duplicate) return;
        try {
            await mergeMutation.mutateAsync(duplicate.id);
            notify.success(text.merged, {
                description: formatText(text.mergedDescription, { code: duplicate.ticket_code ?? "" }),
            });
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
                    <p className="text-sm text-gray-500 mt-1">
                        {formatText(text.description, { code: ticket.ticket_code ?? "" })}
                    </p>
                </DialogHeader>

                <div className="py-4">
                    <TicketPickerAutocomplete
                        excludeTicketId={ticket.id}
                        value={duplicate}
                        onChange={setDuplicate}
                    />
                </div>

                <div className="flex justify-end gap-2">
                    <AppButton variantStyle="outline" onClick={handleClose}>
                        {text.cancel}
                    </AppButton>
                    <AppButton
                        variantStyle="primary"
                        onClick={handleMerge}
                        disabled={!duplicate || mergeMutation.isPending}
                    >
                        {mergeMutation.isPending ? text.merging : text.merge}
                    </AppButton>
                </div>
            </DialogContent>
        </Dialog>
    );
}
