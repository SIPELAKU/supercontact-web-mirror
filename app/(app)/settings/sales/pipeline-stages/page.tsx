"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import PipelineStagesSettings from "@/components/admin/pipeline-settings/PipelineStagesSettings";
import { useT } from "@/lib/hooks/useT";

export default function SettingsPipelineStagesPage() {
    const { t } = useT();
    const text = t.stageEditor;
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={text.settingsTitle}
                description={text.settingsDescription}
                breadcrumbs={[
                    { label: text.breadcrumbSettings, href: "/settings" },
                    { label: text.breadcrumbSales, href: "/settings" },
                    { label: text.settingsTitle },
                ]}
            />
            <PipelineStagesSettings />
        </div>
    );
}
