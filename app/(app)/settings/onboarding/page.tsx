"use client";

import { useState } from "react";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import BlueprintWizard from "@/components/admin/blueprints/BlueprintWizard";
import ActivationChecklist from "@/components/admin/blueprints/ActivationChecklist";
import InstalledBlueprints from "@/components/admin/blueprints/InstalledBlueprints";
import { useT } from "@/lib/hooks/useT";

type Tab = "wizard" | "checklist" | "history";

const TABS: Tab[] = ["wizard", "checklist", "history"];

export default function SettingsOnboardingPage() {
    const [tab, setTab] = useState<Tab>("wizard");
    const { t, nav } = useT();
    const text = t.quickSetup;

    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Quick Setup")}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Quick Setup") },
                ]}
            />

            <div className="flex flex-wrap gap-1 border-b">
                {TABS.map((id) => (
                    <button
                        key={id}
                        onClick={() => setTab(id)}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm transition ${
                            tab === id
                                ? "border-primary font-medium text-primary"
                                : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        {text.tabs[id]}
                    </button>
                ))}
            </div>

            {/* Switching to the checklist right after an install is the common
                path, so the wizard nudges the tab rather than leaving the
                tenant to find it. */}
            {tab === "wizard" && <BlueprintWizard onInstalled={() => setTab("checklist")} />}
            {tab === "checklist" && <ActivationChecklist />}
            {tab === "history" && <InstalledBlueprints />}
        </div>
    );
}
