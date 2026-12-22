"use client"
import type { ReactNode } from "react"
import PageHeader from "@/components/ui/page-header"
import { useT } from "@/lib/hooks/useT"

export default function QuotationHeader({ titleAction }: { titleAction?: ReactNode }) {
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
        titleAction={titleAction}
      />
    </>
  )
}
