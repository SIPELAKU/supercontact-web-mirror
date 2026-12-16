"use client";

import { useState } from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { formatDistanceToNow } from "date-fns";
import { AppButton } from "@/components/ui/app-button";
import { useT } from "@/lib/hooks/useT";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

// Read-only counterpart to components/omnichannel/company/detail-company/
// RecentSignals.tsx (which is a manually-curated "Add Signal" feed for the
// tenant's own profile) - this one has no add/edit affordance since it's
// meant to show automated detections (website/employee-count/new-location
// changes, see B4's SignalEngineService), not user-entered notes.
//
// Purely presentational - CompanyProfile360Client fetches real notifications
// filtered by entity_type=organization&entity_id=<organizationId> (B4) and
// maps them into AutomatedSignal[] before passing them down here.
export interface AutomatedSignal {
    id: string;
    title: string;
    description?: string;
    detectedAt: string;
}

interface AutomatedSignalsFeedProps {
    signals: AutomatedSignal[];
    isLoading?: boolean;
}

const PAGE_SIZE = 10;

export default function AutomatedSignalsFeed({ signals, isLoading }: AutomatedSignalsFeedProps) {
    const { t, language } = useT();
    const text = t.companyDetail.signals;
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const visibleSignals = signals.slice(0, visibleCount);

    return (
        <Card className="rounded-2xl! shadow-lg!">
            <CardContent className="p-6!">
                <Typography className="text-base! font-semibold!">{t.companyProfile.signals.title}</Typography>

                {isLoading ? (
                    <Typography className="mt-4 text-sm! text-slate-500!">{text.loading}</Typography>
                ) : signals.length === 0 ? (
                    <Typography className="mt-4 text-sm! text-slate-500!">{text.empty}</Typography>
                ) : (
                    <>
                        <div className="mt-6 space-y-5">
                            {visibleSignals.map((item, index) => (
                                <div key={item.id} className="flex items-start justify-between gap-4">
                                    <div className="flex gap-3">
                                        <div className="relative mt-1">
                                            <span className="block h-2.5 w-2.5 rounded-full bg-blue-500" />
                                            {index !== visibleSignals.length - 1 && (
                                                <span className="absolute left-1/2 top-3 h-10 w-0.5 -translate-x-1/2 bg-slate-200" />
                                            )}
                                        </div>
                                        <div className="space-y-1">
                                            <Typography className="text-sm! font-semibold!">{item.title}</Typography>
                                            {item.description && (
                                                <Typography className="text-xs! text-slate-600!">{item.description}</Typography>
                                            )}
                                        </div>
                                    </div>
                                    <Typography className="whitespace-nowrap text-[10px]! text-slate-400!">
                                        {(() => {
                                            try {
                                                return formatDistanceToNow(new Date(item.detectedAt), {
                                                    addSuffix: true,
                                                    locale: dateFnsLocale(language),
                                                });
                                            } catch {
                                                return item.detectedAt;
                                            }
                                        })()}
                                    </Typography>
                                </div>
                            ))}
                        </div>
                        {signals.length > visibleCount && (
                            <div className="mt-5 text-center">
                                <AppButton
                                    variantStyle="outline"
                                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                                >
                                    {text.more}
                                </AppButton>
                            </div>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}
