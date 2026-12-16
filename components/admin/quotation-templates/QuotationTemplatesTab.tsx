"use client";

// components/admin/quotation-templates/QuotationTemplatesTab.tsx
//
// Settings › Sales › Quotation Templates: the PDF templates this company can
// use, each previewed with the same sample quotation and the company's real
// name, logo and contacts, and which one new quotations get by default.
// Templates are fixed by the system; there is no create or edit.

import { useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Eye, FileText, Star } from "lucide-react";
import { AppAlert } from "@/components/ui/app-alert";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import QuotationTemplateRenderer, { useTemplateDocument } from "@/components/quotation/QuotationTemplateRenderer";
import QuotationTemplatePreviewDialog from "@/components/quotation/QuotationTemplatePreviewDialog";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { usePermission } from "@/lib/hooks/usePermission";
import { useMyCompany } from "@/lib/hooks/useMyCompany";
import {
  useQuotationTemplate,
  useQuotationTemplates,
  useSetDefaultQuotationTemplate,
} from "@/lib/hooks/useQuotationTemplates";
import { buildTemplateContext } from "@/lib/quotation/templateContext";
import { SAMPLE_QUOTATION } from "@/lib/quotation/sampleQuotation";
import type { QuotationTemplateContext, QuotationTemplateItem } from "@/lib/types/QuotationTemplate";

export default function QuotationTemplatesTab() {
  const { t } = useT();
  const text = t.catalogSettings.quotationTemplates;
  const { can } = usePermission();
  const canSetDefault = can("sales:config:manage");
  const templates = useQuotationTemplates();
  const company = useMyCompany();
  const setDefault = useSetDefaultQuotationTemplate();
  const [previewId, setPreviewId] = useState<string | null>(null);

  const context = useMemo(
    () =>
      company.isLoading
        ? null
        : buildTemplateContext({ quotation: SAMPLE_QUOTATION, company: company.data, companyCurrency: "IDR" }),
    [company.isLoading, company.data]
  );

  const items = templates.data?.items ?? [];
  const previewed = items.find((item) => item.id === previewId) ?? null;

  const makeDefault = (template: QuotationTemplateItem) =>
    setDefault.mutate(template.id, {
      onSuccess: () =>
        notify.success(text.changed, {
          description: formatText(text.changedDescription, { name: template.name }),
        }),
      onError: (error: Error) => notify.error(text.changeFailed, { description: error.message }),
    });

  if (templates.isError) {
    return (
      <EmptyState
        icon={FileText}
        title={text.loadFailed}
        description={templates.error.message}
        action={{ label: t.catalogSettings.common.retry, onClick: () => templates.refetch() }}
      />
    );
  }

  if (templates.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-[420px] animate-pulse rounded-xl border border-gray-200 bg-slate-100" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return <EmptyState icon={FileText} title={text.empty} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {!templates.data?.default_template_id && (
        <AppAlert
          variant="warning"
          title={text.noDefault}
          description={text.noDefaultDescription}
        />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            context={context}
            canSetDefault={canSetDefault}
            settingDefault={setDefault.isPending && setDefault.variables === template.id}
            disabled={setDefault.isPending}
            onPreview={() => setPreviewId(template.id)}
            onMakeDefault={() => makeDefault(template)}
          />
        ))}
      </div>

      {previewed && (
        <TemplatePreviewDialog
          template={previewed}
          context={context}
          canSetDefault={canSetDefault}
          settingDefault={setDefault.isPending}
          onClose={() => setPreviewId(null)}
          onMakeDefault={() => makeDefault(previewed)}
        />
      )}
    </div>
  );
}

interface TemplateCardProps {
  template: QuotationTemplateItem;
  context: QuotationTemplateContext | null;
  canSetDefault: boolean;
  settingDefault: boolean;
  disabled: boolean;
  onPreview: () => void;
  onMakeDefault: () => void;
}

function TemplateCard({
  template,
  context,
  canSetDefault,
  settingDefault,
  disabled,
  onPreview,
  onMakeDefault,
}: TemplateCardProps) {
  const { t } = useT();
  const text = t.catalogSettings.quotationTemplates;
  const previewText = t.quotationForm.template;
  const detail = useQuotationTemplate(template.id);
  const { documentHtml, error } = useTemplateDocument(detail.data, context);
  const failed = detail.isError || !!error;

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition ${
        template.is_default ? "border-brand ring-1 ring-brand" : "border-gray-200"
      }`}
    >
      <button
        type="button"
        onClick={onPreview}
        aria-label={formatText(text.previewTemplate, { name: template.name })}
        className="group relative block bg-slate-100 p-4 text-left focus-visible:outline-2 focus-visible:outline-brand"
      >
        <div className="overflow-hidden rounded-sm shadow-md ring-1 ring-black/5">
          {failed ? (
            <div className="flex aspect-[800/1131] items-center justify-center bg-white px-4 text-center text-xs text-slate-500">
              {previewText.previewFailed}
            </div>
          ) : documentHtml ? (
            <QuotationTemplateRenderer
              documentHtml={documentHtml}
              title={formatText(previewText.previewTitle, { title: template.name })}
            />
          ) : (
            <div className="aspect-[800/1131] animate-pulse bg-white" />
          )}
        </div>
        <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 opacity-0 transition group-hover:bg-slate-900/30 group-hover:opacity-100 dark:group-hover:bg-black/40">
          <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow">
            <Eye className="h-3.5 w-3.5" /> {text.view}
          </span>
        </span>
      </button>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">{template.name}</h3>
          {template.is_default && <Chip size="small" color="primary" label={text.default} />}
        </div>
        {template.description && <p className="text-xs leading-relaxed text-slate-500">{template.description}</p>}
        {canSetDefault && !template.is_default && (
          <div className="mt-auto pt-2">
            <AppButton
              variantStyle="outline"
              size="small"
              startIcon={<Star className="h-3.5 w-3.5" />}
              onClick={onMakeDefault}
              disabled={disabled}
              isLoading={settingDefault}
            >
              {text.makeDefault}
            </AppButton>
          </div>
        )}
      </div>
    </div>
  );
}

interface TemplatePreviewDialogProps {
  template: QuotationTemplateItem;
  context: QuotationTemplateContext | null;
  canSetDefault: boolean;
  settingDefault: boolean;
  onClose: () => void;
  onMakeDefault: () => void;
}

function TemplatePreviewDialog({
  template,
  context,
  canSetDefault,
  settingDefault,
  onClose,
  onMakeDefault,
}: TemplatePreviewDialogProps) {
  const { t } = useT();
  const text = t.catalogSettings.quotationTemplates;
  const detail = useQuotationTemplate(template.id);
  const { documentHtml, error } = useTemplateDocument(detail.data, context);

  return (
    <QuotationTemplatePreviewDialog
      open
      onClose={onClose}
      title={template.is_default ? formatText(t.quotationForm.template.defaultName, { name: template.name }) : template.name}
      documentHtml={documentHtml}
      failed={detail.isError || !!error}
      actions={
        canSetDefault &&
        !template.is_default && (
          <AppButton startIcon={<Star className="h-4 w-4" />} onClick={onMakeDefault} isLoading={settingDefault}>
            {text.makeDefault}
          </AppButton>
        )
      }
    />
  );
}
