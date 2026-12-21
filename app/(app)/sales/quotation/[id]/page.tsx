"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";
import { fetchQuotationById } from "@/lib/api/quotations";
import { useSalesChanged } from "@/lib/store/salesChanges";
import type { QuotationDetail } from "@/lib/types/Quotation";
import { AppButton } from "@/components/ui/app-button";
import PageHeader from "@/components/ui/page-header";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import QuotationFormClient from "@/components/quotation/QuotationFormClient";
import { useT } from "@/lib/hooks/useT";

/**
 * Renders the quotation form seeded with the stored row. The form decides
 * from `quotation_status` whether it is editable (draft) or read-only
 * (sent / accepted / rejected), and shows the status chip in its header.
 */
export default function QuotationDetailPage() {
    const params = useParams();
    const { getToken } = useAuth();
    const { t } = useT();
    const text = t.quotations;
    const quotationId = params.id as string;

    const [quotation, setQuotation] = useState<QuotationDetail | null>(null);
    const [loading, setLoading] = useState(true);
    // The API message, or "" when it gave none: the fallback is shown in the
    // language of the moment, not the one of the failed request.
    const [error, setError] = useState<string | null>(null);
    // The assistant changed this quotation: load it again.
    const [reloadCount, setReloadCount] = useState(0);
    useSalesChanged(["quotation"], () => setReloadCount((count) => count + 1), quotationId);

    useEffect(() => {
        const loadQuotation = async () => {
            try {
                setLoading(true);
                setError(null);
                const token = await getToken();
                const response = await fetchQuotationById(token, quotationId);
                setQuotation(response.data ?? null);
            } catch (err: any) {
                console.error("Error fetching quotation:", err);
                setError(err.message || "");
            } finally {
                setLoading(false);
            }
        };

        if (quotationId) {
            loadQuotation();
        }
    }, [quotationId, getToken, reloadCount]);

    if (loading) {
        return (
            <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-6">
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="h-8 w-8 animate-spin text-[#5479EE]" />
                </div>
            </div>
        );
    }

    if (error !== null || !quotation) {
        return (
            <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-6">
                <PageHeader
                    title={text.notFound.title}
                    breadcrumbs={[
                        { label: text.breadcrumbSales },
                        { label: text.title, href: "/sales/quotation" },
                        { label: text.notFound.breadcrumbDetail },
                    ]}
                />
                <Card className="mt-4">
                    <CardContent className="p-6 text-center text-red-600">
                        {error || (error === "" ? text.notFound.loadFailed : text.notFound.message)}
                    </CardContent>
                </Card>
                <div className="mt-4">
                    <Link href="/sales/quotation">
                        <AppButton variantStyle="outline" className="gap-2">
                            <ArrowLeft className="h-4 w-4" />
                            {text.notFound.back}
                        </AppButton>
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <QuotationFormClient initialData={quotation} />
    );
}
