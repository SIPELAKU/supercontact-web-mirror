"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppTextarea } from "@/components/ui/app-textarea";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/lib/context/AuthContext";
import { useT } from "@/lib/hooks/useT";
import { notify } from "@/lib/notifications";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { updateCompanyGeneral } from "@/lib/api/company-profile";
import { myCompanyKey, useMyCompany } from "@/lib/hooks/useMyCompany";
import type { CompanyGeneral } from "@/lib/types/company-profile";

/**
 * The company's quotation defaults: currency (IDR only in Phase 0), the PPN
 * rate, whether catalogue prices already include it, and the terms printed
 * on every new quotation. These are SNAPSHOTTED onto a quotation when it is
 * created or its draft is updated - changing them here touches only
 * quotations made afterwards, never the ones already sent.
 *
 * Admin only: GET /companies and the PATCH both require `companies`.
 */
interface DefaultsForm {
  taxRate: string;
  pricesIncludeTax: boolean;
  terms: string;
  paymentTerms: string;
}

const TERMS_MAX = 4000;
const PAYMENT_TERMS_MAX = 255;

function formFromCompany(company: CompanyGeneral): DefaultsForm {
  const rate = Number(company.default_tax_rate);
  return {
    taxRate: Number.isFinite(rate) ? String(rate) : "11",
    pricesIncludeTax: !!company.prices_include_tax,
    terms: company.quotation_terms ?? "",
    paymentTerms: company.quotation_payment_terms ?? "",
  };
}

/** "11" / "12.5" -> "11.00" / "12.50"; null when not a percentage. */
export function normaliseTaxRate(value: string): string | null {
  const trimmed = value.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  return num.toFixed(2);
}

export default function CompanyQuotationDefaults() {
  const { getToken } = useAuth();
  const { t, nav } = useT();
  const text = t.companyProfile.quotationDefaults;
  const queryClient = useQueryClient();
  // The company row is shared with the rest of the page (one GET /companies).
  const { data: company, isLoading: loading, error, refetch } = useMyCompany();
  const loadError = error ? (error as Error).message || text.loadFailed : "";
  const [form, setForm] = useState<DefaultsForm>({
    taxRate: "11",
    pricesIncludeTax: false,
    terms: "",
    paymentTerms: "",
  });
  const [saving, setSaving] = useState(false);
  // Each field can only be wrong in one way, so a mark is enough.
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof DefaultsForm, boolean>>>({});

  // The form starts from the saved values once they arrive, and only then: a
  // background refetch must not wipe what the user is typing.
  const formLoaded = useRef(false);
  useEffect(() => {
    if (company && !formLoaded.current) {
      formLoaded.current = true;
      setForm(formFromCompany(company));
    }
  }, [company]);

  const saved = useMemo(() => (company ? formFromCompany(company) : null), [company]);
  const dirty =
    !!saved &&
    (saved.taxRate !== form.taxRate ||
      saved.pricesIncludeTax !== form.pricesIncludeTax ||
      saved.terms !== form.terms ||
      saved.paymentTerms !== form.paymentTerms);

  const validate = (): boolean => {
    const next: Partial<Record<keyof DefaultsForm, boolean>> = {};
    if (normaliseTaxRate(form.taxRate) === null) {
      next.taxRate = true;
    }
    if (form.terms.length > TERMS_MAX) {
      next.terms = true;
    }
    if (form.paymentTerms.length > PAYMENT_TERMS_MAX) {
      next.paymentTerms = true;
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!company || !validate()) return;
    setSaving(true);
    try {
      const token = await getToken();
      const updated = await updateCompanyGeneral(token, {
        // `name` is required by the API even when only defaults change.
        name: company.name,
        default_currency: company.default_currency || "IDR",
        default_tax_rate: normaliseTaxRate(form.taxRate) ?? "11.00",
        prices_include_tax: form.pricesIncludeTax,
        quotation_terms: form.terms.trim() ? form.terms : null,
        quotation_payment_terms: form.paymentTerms.trim() ? form.paymentTerms : null,
      });
      queryClient.setQueryData<CompanyGeneral>(myCompanyKey, updated);
      setForm(formFromCompany(updated));
      notify.success(text.saved, {
        description: text.savedDescription,
      });
    } catch (err: any) {
      notify.error(text.saveFailed, { description: err?.message || text.error });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="rounded-2xl! shadow-lg!">
      <CardContent className="p-0!">
        <div className="p-5">
          <Typography className="text-base! font-semibold!">{text.title}</Typography>
          <Typography className="mt-1 text-xs! text-slate-500!">
            {text.description}
          </Typography>
        </div>

        <Divider />

        <div className="p-5 space-y-4">
          {loadError ? (
            <div className="space-y-3">
              <Typography className="text-sm! text-red-500!">{loadError}</Typography>
              <AppButton variantStyle="outline" size="small" onClick={() => refetch()}>
                {text.tryAgain}
              </AppButton>
            </div>
          ) : (
            <>
              {/* COMMERCIAL Phase 5 (spec I7).
                  The control STAYS DISABLED: changing a live tenant's base
                  currency would reinterpret every stored price, every price
                  list and every discount policy, and that is explicitly out of
                  Phase 5's scope.
                  What changes is the COPY. "Hanya IDR yang didukung saat ini"
                  became a visible contradiction the moment the quotation form
                  grew a currency picker - an admin reading it would conclude
                  the feature does not exist. It now says what is actually true:
                  the company's own currency stays the basis for prices and
                  policies, while a quotation may be ISSUED in another currency
                  at a recorded rate. */}
              <AppInput
                label={text.currency}
                value={company?.default_currency || "IDR"}
                disabled
                isBgWhite
                helperText={
                  <>
                    {richText(text.currencyHelp, {
                      issued: <b>{text.issued}</b>,
                      link: (
                        <Link
                          href="/settings/sales/exchange-rates"
                          className="font-medium text-[#5479EE] underline-offset-2 hover:underline"
                        >
                          {nav("Settings")} &rsaquo; {nav("Sales")} &rsaquo; {nav("Kurs Mata Uang")}
                        </Link>
                      ),
                    })}
                  </>
                }
              />

              <AppInput
                label={text.taxRate}
                type="number"
                value={form.taxRate}
                onChange={(e) => {
                  setForm((p) => ({ ...p, taxRate: e.target.value }));
                  if (fieldErrors.taxRate) setFieldErrors((p) => ({ ...p, taxRate: undefined }));
                }}
                inputProps={{ min: 0, max: 100, step: 0.01 }}
                endIcon={<span className="text-gray-500 font-medium">%</span>}
                isBgWhite
                disabled={loading || saving}
                error={!!fieldErrors.taxRate}
                helperText={fieldErrors.taxRate && text.taxRateError}
              />

              <div className="flex items-center justify-between gap-4">
                <div>
                  <Typography className="text-sm! font-medium!">{text.includesTax}</Typography>
                  <Typography className="text-xs! text-slate-500!">
                    {text.includesTaxHelp}
                  </Typography>
                </div>
                <Switch
                  checked={form.pricesIncludeTax}
                  onCheckedChange={(checked) => setForm((p) => ({ ...p, pricesIncludeTax: checked }))}
                  disabled={loading || saving}
                  aria-label={text.includesTax}
                />
              </div>

              <AppTextarea
                label={text.terms}
                value={form.terms}
                onChange={(e) => {
                  setForm((p) => ({ ...p, terms: e.target.value }));
                  if (fieldErrors.terms) setFieldErrors((p) => ({ ...p, terms: undefined }));
                }}
                placeholder={text.termsPlaceholder}
                rows={4}
                isBgWhite
                disabled={loading || saving}
                error={!!fieldErrors.terms}
                helperText={
                  fieldErrors.terms
                    ? formatText(text.tooLong, { max: TERMS_MAX })
                    : `${form.terms.length}/${TERMS_MAX}`
                }
              />

              <AppInput
                label={text.paymentTerms}
                value={form.paymentTerms}
                onChange={(e) => {
                  setForm((p) => ({ ...p, paymentTerms: e.target.value }));
                  if (fieldErrors.paymentTerms) setFieldErrors((p) => ({ ...p, paymentTerms: undefined }));
                }}
                placeholder={text.paymentTermsPlaceholder}
                inputProps={{ maxLength: PAYMENT_TERMS_MAX }}
                isBgWhite
                disabled={loading || saving}
                error={!!fieldErrors.paymentTerms}
                helperText={fieldErrors.paymentTerms && formatText(text.tooLong, { max: PAYMENT_TERMS_MAX })}
              />

              <div className="flex justify-end gap-2 pt-2">
                <AppButton
                  variantStyle="outline"
                  color="gray"
                  size="small"
                  onClick={() => {
                    if (saved) setForm(saved);
                    setFieldErrors({});
                  }}
                  disabled={!dirty || saving}
                >
                  {text.cancel}
                </AppButton>
                <AppButton
                  size="small"
                  onClick={handleSave}
                  isLoading={saving}
                  disabled={loading || saving || !dirty}
                >
                  {text.save}
                </AppButton>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
