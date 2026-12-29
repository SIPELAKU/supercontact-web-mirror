"use client";

import { useState } from "react";
import { Plus, ShieldAlert } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppTabs } from "@/components/ui/app-tabs";
import { AppButton } from "@/components/ui/app-button";
import { usePermission } from "@/lib/hooks/usePermission";
import { useT } from "@/lib/hooks/useT";
import { QaSummaryTab } from "./QaSummaryTab";
import { QaReviewsTab } from "./QaReviewsTab";
import { QaReviewFormDialog } from "./QaReviewFormDialog";
import { QA_REVIEW_PERMISSIONS, QA_VIEW_PERMISSIONS } from "./qaShared";

type QaTab = "summary" | "reviews";

/** QA Reviews surface (Phase 8D): a per-agent summary + the paginated review
 *  list, plus the create-review dialog for support:qa:review or :manage holders. */
export default function QaClient() {
    const { can } = usePermission();
    const { t, nav } = useT();
    const text = t.qa;
    const canView = can(QA_VIEW_PERMISSIONS);
    const canReview = can(QA_REVIEW_PERMISSIONS);

    const [activeTab, setActiveTab] = useState<QaTab>("summary");
    const [isNewOpen, setIsNewOpen] = useState(false);

    if (!canView) {
        return (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
                <ShieldAlert className="h-8 w-8 text-gray-300" />
                <h1 className="text-lg font-semibold text-gray-900">{text.noAccessTitle}</h1>
                <p className="max-w-sm text-sm text-gray-500">{text.noAccessDescription}</p>
            </div>
        );
    }

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={nav("QA Reviews")}
                description={text.description}
                breadcrumbs={[{ label: nav("Support") }, { label: nav("QA Reviews") }]}
                actions={
                    canReview ? (
                        <AppButton onClick={() => setIsNewOpen(true)} startIcon={<Plus size={16} />}>
                            {text.newReview}
                        </AppButton>
                    ) : undefined
                }
            />

            <AppTabs<QaTab>
                value={activeTab}
                onChange={setActiveTab}
                tabs={[
                    { value: "summary", label: text.tabs.summary },
                    { value: "reviews", label: text.tabs.reviews },
                ]}
            />

            {activeTab === "summary" && <QaSummaryTab />}
            {activeTab === "reviews" && <QaReviewsTab />}

            <QaReviewFormDialog isOpen={isNewOpen} onClose={() => setIsNewOpen(false)} />
        </div>
    );
}
