"use client";

import LeadManagement from "@/components/lead-management/lead-management";
import { PageTour } from "@/components/tour/PageTour";
import { TourButton } from "@/components/tour/TourButton";
import { LEAD_PREVIEWS } from "@/components/tour/previews/LeadPreviews";
import PageHeader from "@/components/ui/page-header";
import { useViewMode } from "@/lib/hooks/useLeadStore";
import { useLeads } from "@/lib/hooks/useLeads";
import { usePageTour } from "@/lib/hooks/usePageTour";
import { useT } from "@/lib/hooks/useT";
import { LEADS_TOUR } from "@/lib/tours/leads";

export default function LeadManagementClient() {
  const { viewMode, setViewMode } = useViewMode();
  const { t } = useT();
  const text = t.leads;
  // The same query as LeadManagement's, so no second request.
  const { isLoading, error } = useLeads(1, 100);

  // The guide covers the table view only: from the board it switches to the table first.
  const tour = usePageTour(LEADS_TOUR, {
    ready: !isLoading && !error,
    prepare: () => {
      if (viewMode === "table-view") return false;
      setViewMode("table-view");
      return true;
    },
  });

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={text.title}
        breadcrumbs={[
          { label: text.breadcrumbSales },
          { label: text.breadcrumbLeads },
        ]}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={isLoading} />}
      />
      <PageTour tour={tour} text={t.tour.leads} previews={LEAD_PREVIEWS} />

      <LeadManagement />
    </div>
  );
}
