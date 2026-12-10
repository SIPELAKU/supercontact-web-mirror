"use client";

import AddLeadForm from "@/components/lead-management/add-lead-form";
import LeadManagement from "@/components/lead-management/lead-management";
import PageHeader from "@/components/ui/page-header";
import { useViewMode } from "@/lib/hooks/useLeadStore";
import { useT } from "@/lib/hooks/useT";
import { Tab, Tabs } from "@mui/material";

export default function LeadManagementClient() {
  const { viewMode, setViewMode } = useViewMode();
  const { t } = useT();
  const text = t.leads;

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={text.title}
        breadcrumbs={[
          { label: text.breadcrumbSales },
          { label: text.breadcrumbLeads },
        ]}
      />

      <LeadManagement />
    </div>
  );
}
