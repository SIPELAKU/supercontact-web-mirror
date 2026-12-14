import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TicketForm } from "../TicketForm";
import { useCreateTicket } from "@/lib/hooks/useTickets";
import { notify } from "@/lib/notifications";
import { Divider } from "@mui/material";
import { useState } from "react";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { useT } from "@/lib/hooks/useT";

interface AddTicketModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AddTicketModal({ isOpen, onClose }: AddTicketModalProps) {
    const createMutation = useCreateTicket();
    const { t } = useT();
    const text = t.tickets;

    const handleSubmit = async (data: any) => {
        try {
            await createMutation.mutateAsync(data);
            notify.success(text.toasts.success, { description: text.toasts.created });
            onClose();
        } catch (error: any) {
            notify.error(text.toasts.error, { description: error.message || text.toasts.createFailed });
        }
    };

    const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

    const handleClose = () => {
        onClose();
    };

    return (
        <>
            <Dialog open={isOpen} onOpenChange={() => setShowCloseConfirmation(true)} maxWidth="sm">
                <DialogContent>
                    <DialogHeader className="p-0 m-0">
                        <DialogTitle className="text-[#5479EE] p-0 m-0" style={{ fontSize: '22px', fontWeight: 'bold', padding: 0, margin: 0 }}>{text.modal.addTitle}</DialogTitle>
                        <p className="text-sm text-black-500 mt-1 mb-2">{text.modal.addDescription}</p>
                    </DialogHeader>
                    <Divider />
                    <div className="mt-6">
                        <TicketForm
                            onSubmit={handleSubmit}
                            onCancel={handleClose}
                            isLoading={createMutation.isPending}
                        />
                    </div>

                </DialogContent>
            </Dialog>

            <ConfirmationPopup
                isOpen={showCloseConfirmation}
                onClose={() => setShowCloseConfirmation(false)}
                onConfirm={() => {
                    setShowCloseConfirmation(false);
                    handleClose();
                }}
                title={text.modal.discardTitle}
                description={text.modal.discardDescription}
                confirmText={text.modal.discardConfirm}
                cancelText={text.modal.cancel}
                variant="discard"
            />
        </>
    );
}
