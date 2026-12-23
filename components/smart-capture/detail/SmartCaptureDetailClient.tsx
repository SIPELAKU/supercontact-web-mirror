"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Divider, CircularProgress } from "@mui/material";

import { AppButton } from "@/components/ui/app-button";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import PageHeader from "@/components/ui/page-header";
import { LeadMagnet } from "../LeadMagnetsTable";
import { DetailHeader } from "./sections/DetailHeader";
import { PerformanceStats } from "./sections/PerformanceStats";
import { OutreachStats } from "./sections/OutreachStats";
import { ConfigurationInfo } from "./sections/ConfigurationInfo";
import { CapturedLeadsTable } from "./sections/CapturedLeadsTable";
import { notify } from "@/lib/notifications";
import { deleteDescription } from "../magnetRules";

import { useSmartCaptureDetail } from "@/lib/hooks/useSmartCaptureDetail";
import { useDeleteMultipleSmartCaptures } from "@/lib/hooks/useSmartCaptures";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText } from "@/lib/utils/language";

export const SmartCaptureDetailClient = () => {
    const { t, nav, language } = useT();
    const text = t.smartCapture.detail;
    const listText = t.smartCapture.list;
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const id = params.id as string;
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const { mutate: deleteMutate, isPending: isDeleting } = useDeleteMultipleSmartCaptures();

    const { data: response, isLoading: loading, error } = useSmartCaptureDetail(id);
    const data = response?.data;

    const handleEdit = () => {
        router.push(`/smart-capture/edit/${id}`);
    };

    const handleDelete = () => setIsConfirmingDelete(true);

    // The same delete as the list's; the leads go with the magnet.
    const handleConfirmDelete = () => {
        deleteMutate([id], {
            onSuccess: () => {
                notify.success(formatText(listText.deleted, { count: 1 }));
                // Not refetched now, which would show "not found" before the
                // list opens; a later visit (Back) loads it again.
                queryClient.invalidateQueries({ queryKey: ["smart-capture-detail", id], refetchType: "none" });
                router.push("/smart-capture");
            },
            onError: (err: any) => notify.error(err.message || listText.deleteFailed),
        });
    };

    const handleShare = () => {
        notify.success("Share options opened.");
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <CircularProgress size={40} thickness={4} sx={{ color: '#5479EE' }} />
                <p className="text-gray-500 font-medium animate-pulse">{text.loading}</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
                <div className="bg-red-50 text-red-500 p-4 rounded-full mb-4">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900">{text.notFound}</h2>
                <p className="text-gray-500 mt-2 max-w-xs">{error?.message || text.notFoundDescription}</p>
                <AppButton
                    className="mt-6"
                    onClick={() => router.push('/smart-capture')}
                    variantStyle="primary"
                >
                    {text.backToList}
                </AppButton>
            </div>
        );
    }

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-12 space-y-6 bg-gray-50/30 min-h-screen">

            <PageHeader
                title={data.name}
                breadcrumbs={[
                    { label: nav("Smart Capture"), href: "/smart-capture" },
                    { label: data.name },
                ]}
                backHref="/smart-capture"
                backLabel={text.backToMagnets}
            />

            {/* "Share Magnet" is switched off. To bring it back, pass it as the
                PageHeader's `actions`:
                <AppButton
                    onClick={handleShare}
                    variantStyle="outline"
                    startIcon={<Share2 size={16} />}
                    className="hidden sm:flex"
                >
                    Share Magnet
                </AppButton> */}

            <Divider className="opacity-50" />

            {/* Header Section */}
            <DetailHeader
                data={data}
                onEdit={handleEdit}
                onDelete={handleDelete}
            />

            {/* Performance Metrics */}
            <PerformanceStats data={data} />

            {/* Outreach Statistics */}
            <OutreachStats data={data} />

            {/* Main Content: Table and Configuration */}
            <div className="flex flex-col gap-6">
                <CapturedLeadsTable />
                <ConfigurationInfo data={data} />
            </div>

            <ConfirmationPopup
                isOpen={isConfirmingDelete}
                onClose={() => setIsConfirmingDelete(false)}
                onConfirm={handleConfirmDelete}
                title={formatText(listText.deleteTitle, { count: 1 })}
                description={deleteDescription(listText, [data.status], dateLocale(language))}
                confirmText={listText.delete}
                cancelText={listText.cancel}
                variant="danger"
                isLoading={isDeleting}
            />
        </div>
    );
};
