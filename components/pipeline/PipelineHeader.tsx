"use client";
import PageHeader from '@/components/ui/page-header';
import { useT } from "@/lib/hooks/useT";


export default function PipelineHeader({ titleAction }: { titleAction?: React.ReactNode }) {
  const { t } = useT();
  const text = t.pipeline;
  return (
    <>
      <PageHeader
        title={text.title}
        breadcrumbs={[
          { label: text.breadcrumbSales },
          { label: text.breadcrumbPipeline },
        ]}
        titleAction={titleAction}
      />
    </>
  );
}
