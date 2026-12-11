"use client"
import PageHeader from "@/components/ui/page-header"
import { useT } from "@/lib/hooks/useT"

export default function QuotationHeader() {
  const { t } = useT()
  const text = t.quotations
  return (
    <>
      <PageHeader
        title={text.title}
        breadcrumbs={[
          { label: text.breadcrumbSales },
          { label: text.breadcrumbBuilder },
        ]}
      />
    </>
  )
}
