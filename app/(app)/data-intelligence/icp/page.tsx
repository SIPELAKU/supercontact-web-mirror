"use client";

import { useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import IcpWizard from "@/components/data-intelligence/icp/IcpWizard";
import { useDeleteIcpProfile, useIcpProfiles } from "@/lib/hooks/useIcpProfiles";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import { Loader2, Trash2 } from "lucide-react";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, pluralText } from "@/lib/utils/language";

export default function IcpBuilderPage() {
    const { t, language, nav } = useT();
    const text = t.icp;
    const [isCreating, setIsCreating] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
    const { data, isLoading } = useIcpProfiles({ page: 1, limit: 50 });
    const deleteMutation = useDeleteIcpProfile();

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            notify.success(text.deleted);
            setDeleteTarget(null);
        } catch (error: any) {
            notify.error(text.error, { description: handleError(error, "Delete ICP Profile") });
        }
    };

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={nav("ICP Builder")}
                breadcrumbs={[{ label: nav("Data Intelligence") }, { label: nav("ICP Builder") }]}
            />

            {isCreating ? (
                <div className="space-y-4">
                    <button
                        onClick={() => setIsCreating(false)}
                        className="text-sm font-medium text-[#5479EE] hover:underline"
                    >
                        &larr; {text.backToList}
                    </button>
                    <IcpWizard />
                </div>
            ) : (
                <>
                    <div className="flex items-center justify-between">
                        <p className="max-w-2xl text-sm text-gray-500">{text.intro}</p>
                        <AppButton variantStyle="primary" onClick={() => setIsCreating(true)}>
                            {text.add}
                        </AppButton>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="animate-spin text-gray-400" />
                        </div>
                    ) : !data || data.data.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500">
                            {text.empty}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {data.data.map((profile) => (
                                <div
                                    key={profile.id}
                                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                                >
                                    <div className="flex items-start justify-between">
                                        <Link
                                            href={`/data-intelligence/icp/${profile.id}`}
                                            className="font-semibold text-gray-900 hover:text-[#5479EE]"
                                        >
                                            {profile.name}
                                        </Link>
                                        <button
                                            onClick={() => setDeleteTarget({ id: profile.id, name: profile.name })}
                                            className="text-gray-300 hover:text-red-500"
                                            aria-label={text.delete}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                    {profile.description && (
                                        <p className="mt-1 text-xs text-gray-500 line-clamp-2">{profile.description}</p>
                                    )}
                                    <div className="mt-3 text-xs text-gray-400">
                                        {pluralText(text.derivedFrom, profile.sample_size, dateLocale(language))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            <ConfirmationPopup
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
                title={text.deleteTitle}
                description={formatText(text.deleteDescription, { name: deleteTarget?.name ?? "" })}
                confirmText={t.common.confirm.delete}
                cancelText={t.common.confirm.cancel}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
        </div>
    );
}
