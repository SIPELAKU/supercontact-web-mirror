"use client";

// components/admin/catalog-settings/PromotionsTab.tsx
//
// Promotions (COMMERCIAL Phase 5, spec I6): the THIRTEENTH Settings > Sales
// manager, built on `DiscountPoliciesTab.tsx`'s shape - the nearest analogue,
// being scoped rules with precedence, a validity window and an active flag -
// as a lazy SuperTable at limit 25 with an inline draft form,
// `useConfirmationPopup`, `extractFieldErrors` + `notify.error`, and
// `mutationSeq` bumped into `resetPageKey`.
//
// THE COPY MUST SEPARATE TWO THINGS THE NAV NOW SHOWS SIDE BY SIDE (spec I6):
//
//   A discount POLICY is a CEILING on what the SELLER may give away.
//   A PROMOTION is a price the COMPANY itself gives - folded into the unit
//   price BEFORE the seller's discount, and OUTSIDE that ceiling (A7).
//
// Get that wrong and a manager reads "Promosi 20%" as "sellers may discount
// 20%", which is a different number with a different owner. Both screens carry
// one sentence naming the other; the sentences live in the dictionary
// (`catalogSettings.promotions.infoPolicies`, `.discountPolicies.infoPromotions`).
//
// THE ORDER IS TOTAL AND DECLARED (A24), and the row shows every term of it:
// scope specificity (product > category > all), then priority DESC, then
// valid_from DESC, then code, then id. NON-STACKABLE BY DEFAULT - the walk
// takes the first rule and stops unless every rule taken AND the candidate are
// stackable - which is why the switch carries its copy verbatim.
//
// `min_quantity` IS ALWAYS IN THE PRODUCT'S OWN (BASE) UNIT (A14). A promotion
// must not depend on which unit a seller happened to pick, so `discount_rules`
// carries no unit column at all and the label says so.

import { useCallback, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Archive, Eye, Pencil, Plus, RotateCcw, Save, Tag, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { AppButton } from "@/components/ui/app-button";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import CatalogProductPicker, {
  type ProductPickerOption,
} from "@/components/admin/catalog-settings/CatalogProductPicker";
import { useAuth } from "@/lib/context/AuthContext";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, valueLabel } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { formatMoney, formatPercent, formatQuantity } from "@/lib/helper/currency";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import {
  archivePromotion,
  createPromotion,
  fetchPromotions,
  previewPromotions,
  restorePromotion,
  updatePromotion,
} from "@/lib/api/promotions";
import { useActiveSalesChannels } from "@/lib/hooks/useCommercialContext";
import { useProductCategoryTree } from "@/lib/hooks/useProductCategories";
import { flattenTree } from "@/lib/utils/categoryTree";
import {
  PROMOTION_DISCOUNT_TYPES,
  PROMOTION_NAME_MAX_LENGTH,
  PROMOTION_SCOPES,
  PROMO_CODE_MAX_LENGTH,
  PROMO_CODE_PATTERN,
  type PromotionDiscountType,
  type PromotionScope,
} from "@/lib/constants/promotion";
import type {
  DiscountRule,
  DiscountRuleCreate,
  DiscountRulePreviewResponse,
  DiscountRuleUpdate,
} from "@/lib/types/Promotion";

// MUST equal the table's batch size or the lazy footer asks for page 2 of 25
// while showing 10, and rows 11-25 vanish without a trace.
const PAGE_LIMIT = 25;

interface Draft {
  code: string;
  name: string;
  scope: PromotionScope;
  targetProductId: string;
  targetProduct: ProductPickerOption | null;
  targetCategoryId: string;
  discountType: PromotionDiscountType;
  discountValue: string;
  minQuantity: string;
  salesChannelId: string;
  validFrom: string;
  validUntil: string;
  stackable: boolean;
  priority: string;
  isActive: boolean;
}

function todayInput(): string {
  return new Date().toISOString().split("T")[0];
}

const EMPTY_DRAFT: Draft = {
  code: "",
  name: "",
  scope: "all",
  targetProductId: "",
  targetProduct: null,
  targetCategoryId: "",
  discountType: "percent",
  discountValue: "",
  // Never blank: `min_quantity` is `gt=0` server-side and 1 is the only value
  // that means "no minimum" in a column that cannot hold zero.
  minQuantity: "1",
  salesChannelId: "",
  validFrom: todayInput(),
  validUntil: "",
  stackable: false,
  priority: "0",
  isActive: true,
};

function safeDay(value: string | null | undefined, locale: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
}

/** "6 Sep 2026 - selamanya" / "6 Sep 2026 - 30 Sep 2026". */
function windowLabel(row: DiscountRule, locale: string, noEnd: string): string {
  return `${safeDay(row.valid_from, locale)} - ${row.valid_until ? safeDay(row.valid_until, locale) : noEnd}`;
}

function targetLabel(row: DiscountRule, allProducts: string): string {
  if (row.scope === "product") {
    return row.target_product?.product_name ?? row.target_product_id ?? "-";
  }
  if (row.scope === "category") {
    return row.target_category?.name ?? row.target_category_id ?? "-";
  }
  return allProducts;
}

export default function PromotionsTab() {
  const { t, language } = useT();
  const text = t.catalogSettings.promotions;
  const common = t.catalogSettings.common;
  const locale = dateLocale(language);
  const { getToken } = useAuth();
  const { confirm, confirmationPopup } = useConfirmationPopup();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [mutationSeq, setMutationSeq] = useState(0);
  const bump = () => setMutationSeq((n) => n + 1);

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<DiscountRule | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  /** Local problems are kept as marks (keys of the two `errors` groups); an API
   *  message shows as it came. */
  const errorText = (field: string) =>
    valueLabel({ ...t.catalogSettings.errors, ...text.errors }, fieldErrors[field]) || undefined;
  const [saving, setSaving] = useState(false);

  // The preview drawer's own state: which product, how many, on what date.
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<ProductPickerOption | null>(null);
  const [previewQty, setPreviewQty] = useState("1");
  const [previewDate, setPreviewDate] = useState(todayInput());
  const [previewData, setPreviewData] = useState<DiscountRulePreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["promotions", page, search, includeInactive, mutationSeq],
    queryFn: async () =>
      fetchPromotions(await getToken(), {
        page,
        limit: PAGE_LIMIT,
        include_total: true,
        search: search.trim() || undefined,
        // Tri-state, exactly like the discount-policies screen: OMITTED (not
        // `false`) when the toggle is on, because omitted means "both".
        is_active: includeInactive ? undefined : true,
      }),
  });
  const rows: DiscountRule[] = data?.promotions ?? [];

  const { data: channelPage } = useActiveSalesChannels();
  const channelOptions = useMemo(
    () => [
      { value: "", label: text.allChannels },
      ...((channelPage?.items ?? []).map((channel) => ({
        value: channel.id,
        label: channel.name,
      })) as { value: string; label: string }[]),
    ],
    [channelPage, text]
  );

  const { data: categoryTree } = useProductCategoryTree();
  const categoryOptions = useMemo(
    () => flattenTree(categoryTree ?? []).map((node) => ({ value: node.id, label: node.label })),
    [categoryTree]
  );

  const resetForm = () => {
    setAdding(false);
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setFieldErrors({});
  };

  const beginEdit = (row: DiscountRule) => {
    setAdding(false);
    setEditing(row);
    setDraft({
      code: row.code,
      name: row.name,
      scope: row.scope,
      targetProductId: row.target_product_id ?? "",
      targetProduct: row.target_product
        ? {
            value: row.target_product.id,
            label: `${row.target_product.sku} — ${row.target_product.product_name}`,
            sku: row.target_product.sku,
            productName: row.target_product.product_name,
            price: "",
            unitId: null,
            unitName: null,
            unitPrecision: null,
          }
        : null,
      targetCategoryId: row.target_category_id ?? "",
      discountType: row.discount_type,
      discountValue: row.discount_value ?? "",
      minQuantity: row.min_quantity ?? "1",
      salesChannelId: row.sales_channel_id ?? "",
      validFrom: row.valid_from ?? todayInput(),
      validUntil: row.valid_until ?? "",
      stackable: row.stackable,
      priority: String(row.priority ?? 0),
      isActive: row.is_active,
    });
    setFieldErrors({});
  };

  const handleServerError = (error: any, title: string) => {
    const fe = extractFieldErrors(error);
    const known = Object.keys(fe).filter((key) => key !== "_");
    if (known.length > 0) setFieldErrors(fe);
    if (known.length === 0 || fe._) {
      notify.error(title, { description: fe._ ?? error?.message });
    }
  };

  const handleSave = async () => {
    const problems: Record<string, string> = {};
    const code = draft.code.trim().toUpperCase();
    const name = draft.name.trim();
    const discountValue = Number(draft.discountValue);
    const minQuantity = draft.minQuantity.trim() === "" ? 1 : Number(draft.minQuantity);
    const priority = draft.priority.trim() === "" ? 0 : Number(draft.priority);

    if (!editing) {
      // The code lands VERBATIM inside `price_source` (A11), so a space would
      // break BOTH parsers - the API's and `lib/utils/priceSource.ts`.
      if (!code) problems.code = "codeRequired";
      else if (!PROMO_CODE_PATTERN.test(code)) problems.code = "codeFormat";
    }
    if (!name) problems.name = "nameRequired";
    else if (name.length > PROMOTION_NAME_MAX_LENGTH) problems.name = "nameTooLong";

    if (draft.discountValue.trim() === "" || !Number.isFinite(discountValue) || discountValue <= 0) {
      problems.discount_value = "valueRequired";
    } else if (draft.discountType === "percent" && discountValue > 100) {
      // Mirrors `ck_discount_rules_percent_range`, so the caller gets a message
      // under the control instead of a 500 from the CHECK.
      problems.discount_value = "percentMax";
    }
    if (!Number.isFinite(minQuantity) || minQuantity <= 0) {
      problems.min_quantity = "minQuantityPositive";
    }
    if (!Number.isInteger(priority)) problems.priority = "wholeNumber";
    if (!draft.validFrom) problems.valid_from = "dateRequired";
    // Mirrors `ck_discount_rules_validity`.
    if (draft.validFrom && draft.validUntil && draft.validUntil < draft.validFrom) {
      problems.valid_until = "endBeforeStart";
    }
    // Mirrors `ck_discount_rules_scope_target`.
    if (draft.scope === "product" && !draft.targetProductId) {
      problems.target_product_id = "productRequired";
    }
    if (draft.scope === "category" && !draft.targetCategoryId) {
      problems.target_category_id = "categoryRequired";
    }

    if (Object.keys(problems).length > 0) {
      setFieldErrors(problems);
      return;
    }

    setSaving(true);
    try {
      const token = await getToken();
      const shared = {
        name,
        scope: draft.scope,
        // Explicit null clears the other target: a rule moved from `product` to
        // `category` scope must not keep a stale product id that the CHECK
        // would then refuse with no field name.
        target_product_id: draft.scope === "product" ? draft.targetProductId : null,
        target_category_id: draft.scope === "category" ? draft.targetCategoryId : null,
        discount_type: draft.discountType,
        discount_value: discountValue,
        min_quantity: minQuantity,
        sales_channel_id: draft.salesChannelId || null,
        valid_from: draft.validFrom,
        valid_until: draft.validUntil || null,
        stackable: draft.stackable,
        priority,
      };
      if (editing) {
        // `code` is NOT updatable: it is snapshotted onto stored quotation
        // lines and inside their `price_source` (A11/D4).
        const patch: DiscountRuleUpdate = { ...shared, is_active: draft.isActive };
        await updatePromotion(token, editing.id, patch);
        notify.success(text.updated, { description: common.nextQuotations });
      } else {
        const payload: DiscountRuleCreate = { code, ...shared };
        await createPromotion(token, payload);
        notify.success(text.added, { description: common.nextQuotations });
      }
      resetForm();
      bump();
    } catch (error: any) {
      handleServerError(error, text.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = (row: DiscountRule) => {
    confirm({
      variant: "warning",
      title: text.archiveTitle,
      description: formatText(text.archiveDescription, { code: row.code }),
      confirmText: common.archive,
      cancelText: common.cancel,
      onConfirm: async () => {
        try {
          await archivePromotion(await getToken(), row.id);
          notify.success(text.archivedToast);
          bump();
        } catch (error: any) {
          notify.error(common.archiveFailed, { description: error?.message });
        }
      },
    });
  };

  const handleRestore = async (row: DiscountRule) => {
    try {
      await restorePromotion(await getToken(), row.id);
      notify.success(text.restoredToast);
      bump();
    } catch (error: any) {
      notify.error(common.activateFailed, { description: error?.message });
    }
  };

  const runPreview = async () => {
    if (!previewProduct) return;
    setPreviewing(true);
    setPreviewError(null);
    try {
      const result = await previewPromotions(await getToken(), {
        product_id: previewProduct.value,
        quantity: Number(previewQty) || 1,
        on_date: previewDate || undefined,
      });
      setPreviewData(result);
    } catch (error: any) {
      setPreviewData(null);
      setPreviewError(error?.message ?? text.preview.failed);
    } finally {
      setPreviewing(false);
    }
  };

  const handleStateChange = useCallback((state: SuperTableState) => {
    setPage(state.pagination.pageIndex + 1);
    setSearch(state.globalFilter || "");
    setIncludeInactive(Boolean(state.filters?.include_inactive));
  }, []);

  const columns = useMemo<MRT_ColumnDef<DiscountRule>[]>(
    () => [
      {
        id: "code",
        accessorFn: (row) => row.code,
        header: common.code,
        size: 150,
        Cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-mono text-xs font-semibold">{row.original.code}</span>
            <span className="text-xs text-gray-500">{row.original.name}</span>
          </div>
        ),
      },
      {
        id: "scope",
        accessorFn: (row) => `${text.scopes[row.scope]} - ${targetLabel(row, text.scopes.all)}`,
        header: common.scope,
        size: 220,
        enableSorting: false,
        Cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium">{text.scopes[row.original.scope]}</span>
            <span className="text-xs text-gray-500">{targetLabel(row.original, text.scopes.all)}</span>
          </div>
        ),
      },
      {
        id: "discount_value",
        accessorFn: (row) =>
          row.discount_type === "percent"
            ? `${formatPercent(row.discount_value)}%`
            : formatMoney(row.discount_value),
        header: text.columns.discount,
        size: 130,
        enableSorting: false,
        muiTableBodyCellProps: { align: "right" },
        muiTableHeadCellProps: { align: "right" },
      },
      {
        id: "min_quantity",
        accessorFn: (row) => formatQuantity(row.min_quantity),
        // A14, said in the header itself: the number never depends on which
        // unit the seller picked on the line.
        header: text.columns.minQuantity,
        size: 180,
        enableSorting: false,
        muiTableBodyCellProps: { align: "right" },
        muiTableHeadCellProps: { align: "right" },
      },
      {
        id: "sales_channel",
        accessorFn: (row) => row.sales_channel?.name ?? text.allChannels,
        header: text.columns.channel,
        size: 140,
        enableSorting: false,
      },
      {
        id: "window",
        accessorFn: (row) => windowLabel(row, locale, text.noEnd),
        header: common.validity,
        size: 210,
        enableSorting: false,
      },
      {
        id: "stackable",
        accessorFn: (row) => (row.stackable ? text.combinable : text.notCombinable),
        header: text.columns.combine,
        size: 140,
        enableSorting: false,
        Cell: ({ row }) => (
          <Chip
            label={row.original.stackable ? text.combinable : text.notCombinable}
            color={row.original.stackable ? "info" : "default"}
            size="small"
            variant="outlined"
          />
        ),
      },
      { accessorKey: "priority", header: common.priority, size: 110, enableSorting: false },
      {
        id: "is_active",
        accessorFn: (row) => (row.is_active ? common.active : common.archived),
        header: common.status,
        size: 120,
        enableSorting: false,
        Cell: ({ row }) => (
          <Chip
            label={row.original.is_active ? common.active : common.archived}
            color={row.original.is_active ? "success" : "default"}
            size="small"
          />
        ),
      },
    ],
    [text, common, locale]
  );

  const editorRow = (
    <div className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium">{common.code}</label>
          <AppInput
            isBgWhite
            value={draft.code}
            // Immutable after create: the code is written into every promoted
            // line's `price_source` and snapshotted on the line itself.
            disabled={!!editing}
            onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
            inputProps={{ maxLength: PROMO_CODE_MAX_LENGTH }}
            error={!!fieldErrors.code}
            helperText={errorText("code") ?? (editing ? text.codeLocked : text.codeHint)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{common.name}</label>
          <AppInput
            isBgWhite
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            inputProps={{ maxLength: PROMOTION_NAME_MAX_LENGTH }}
            error={!!fieldErrors.name}
            helperText={errorText("name") ?? text.nameHint}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{common.scope}</label>
          <AppSelect
            isBgWhite
            fullWidth
            value={draft.scope}
            options={PROMOTION_SCOPES.map((value) => ({ value, label: text.scopes[value] }))}
            onChange={(e) =>
              setDraft({
                ...draft,
                scope: String(e.target.value) as PromotionScope,
                targetProductId: "",
                targetProduct: null,
                targetCategoryId: "",
              })
            }
            helperText={text.scopeHint}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{text.target}</label>
          {draft.scope === "product" ? (
            <CatalogProductPicker
              // A product-scoped promotion may legitimately target ONE variant
              // (that is where the price lives once a family has variants).
              includeVariants
              value={draft.targetProductId || null}
              selectedOption={draft.targetProduct}
              onChange={(option) =>
                setDraft({
                  ...draft,
                  targetProductId: option?.value ?? "",
                  targetProduct: option,
                })
              }
              error={!!fieldErrors.target_product_id}
              helperText={errorText("target_product_id") ?? text.productHint}
            />
          ) : draft.scope === "category" ? (
            <AppSelect
              isBgWhite
              fullWidth
              value={draft.targetCategoryId}
              options={categoryOptions}
              onChange={(e) => setDraft({ ...draft, targetCategoryId: String(e.target.value) })}
              error={!!fieldErrors.target_category_id}
              // The server maps a product to its category AND its ancestors
              // (A24), so a rule on a parent category bites its children.
              helperText={errorText("target_category_id") ?? text.categoryHint}
            />
          ) : (
            <AppInput isBgWhite value={text.scopes.all} disabled helperText={text.noTarget} />
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{text.discountType}</label>
          <AppSelect
            isBgWhite
            fullWidth
            value={draft.discountType}
            options={PROMOTION_DISCOUNT_TYPES.map((value) => ({ value, label: text.discountTypes[value] }))}
            onChange={(e) =>
              setDraft({ ...draft, discountType: String(e.target.value) as PromotionDiscountType })
            }
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{text.discountValue}</label>
          <AppInput
            isBgWhite
            type="number"
            value={draft.discountValue}
            onChange={(e) => setDraft({ ...draft, discountValue: e.target.value })}
            inputProps={{ step: 0.01, min: 0 }}
            endIcon={
              <span className="font-medium text-gray-500">
                {draft.discountType === "percent" ? "%" : "Rp"}
              </span>
            }
            error={!!fieldErrors.discount_value}
            helperText={
              errorText("discount_value") ??
              (draft.discountType === "percent"
                ? text.percentHint
                : // A14: the amount is read in the product's BASE unit, the same
                  // unit "Minimum quantity" is measured in - so a karton line
                  // is discounted by the amount times its conversion factor and
                  // one physical order costs the same in either unit.
                  text.amountHint)
            }
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{text.minQuantity}</label>
          <AppInput
            isBgWhite
            type="number"
            value={draft.minQuantity}
            onChange={(e) => setDraft({ ...draft, minQuantity: e.target.value })}
            inputProps={{ step: 0.01, min: 0 }}
            error={!!fieldErrors.min_quantity}
            // A14: it never depends on the unit the seller happened to pick.
            helperText={errorText("min_quantity") ?? text.minQuantityHint}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{text.salesChannel}</label>
          <AppSelect
            isBgWhite
            fullWidth
            value={draft.salesChannelId}
            options={channelOptions}
            onChange={(e) => setDraft({ ...draft, salesChannelId: String(e.target.value) })}
            helperText={text.channelHint}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{common.validFrom}</label>
          <input
            type="date"
            aria-label={common.validFrom}
            value={draft.validFrom}
            onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:border-[#5479EE] focus:outline-none ${
              fieldErrors.valid_from ? "border-red-500" : "border-gray-200"
            }`}
          />
          {fieldErrors.valid_from && (
            <p className="mt-1 text-xs text-red-600">{errorText("valid_from")}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{common.validUntil}</label>
          <input
            type="date"
            aria-label={common.validUntil}
            value={draft.validUntil}
            onChange={(e) => setDraft({ ...draft, validUntil: e.target.value })}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:border-[#5479EE] focus:outline-none ${
              fieldErrors.valid_until ? "border-red-500" : "border-gray-200"
            }`}
          />
          <p className="mt-1 text-xs text-gray-500">{errorText("valid_until") ?? text.untilHint}</p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">{common.priority}</label>
          <AppInput
            isBgWhite
            type="number"
            value={draft.priority}
            onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
            inputProps={{ step: 1 }}
            error={!!fieldErrors.priority}
            helperText={errorText("priority") ?? text.priorityHint}
          />
        </div>

        <div className="flex flex-col justify-center gap-2">
          <label className="flex items-center gap-2 text-xs font-medium">
            <Switch
              checked={draft.stackable}
              onCheckedChange={(checked) => setDraft({ ...draft, stackable: checked })}
            />
            {text.combinable}
          </label>
          {/* A24's default, said as the copy the spec fixes: OFF is the state
              that changes the arithmetic, so the sentence describes OFF. */}
          <p className="text-[11px] text-gray-500">{text.stackableHelp}</p>
          {editing && (
            <label className="flex items-center gap-2 text-xs font-medium">
              <Switch
                checked={draft.isActive}
                onCheckedChange={(checked) => setDraft({ ...draft, isActive: checked })}
              />
              {common.active}
            </label>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <AppButton onClick={handleSave} disabled={saving} isLoading={saving}>
          <Save className="mr-1.5 h-4 w-4" />
          {common.save}
        </AppButton>
        <AppButton variantStyle="outline" onClick={resetForm} aria-label={common.cancel}>
          <X className="h-4 w-4" />
        </AppButton>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {confirmationPopup}

      <div className="rounded-lg border-l-4 border-l-emerald-500 bg-emerald-50 p-4 text-sm dark:bg-emerald-950/30">
        <p className="font-medium">{text.infoTitle}</p>
        <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-muted-foreground">
          <li>{text.infoPolicies}</li>
          <li>
            {richText(text.infoOrder, {
              product: <b>{text.infoProduct}</b>,
              category: <b>{text.infoCategory}</b>,
              all: <b>{text.infoAll}</b>,
            })}
          </li>
          <li>{richText(text.infoStackable, { notCombined: <b>{text.stackableHelp}</b> })}</li>
          <li>{richText(text.infoBaseUnit, { lead: <b>{text.infoBaseUnitLead}</b> })}</li>
          <li>{text.infoSaved}</li>
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <AppButton variantStyle="outline" onClick={() => setPreviewOpen(true)}>
          <Eye className="mr-1.5 h-4 w-4" />
          {text.preview.title}
        </AppButton>
        {!adding && !editing && (
          <AppButton
            onClick={() => {
              setAdding(true);
              setDraft(EMPTY_DRAFT);
              setFieldErrors({});
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            {text.add}
          </AppButton>
        )}
      </div>

      {(adding || editing) && editorRow}

      <SuperTable<DiscountRule>
        tableId="promotions-table"
        urlKey=""
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={text.loadFailed}
        onRetry={() => refetch()}
        rowCount={typeof data?.total === "number" ? data.total : undefined}
        manualPagination
        manualFiltering
        manualSorting
        onStateChange={handleStateChange}
        resetPageKey={mutationSeq}
        filters={[
          { id: "include_inactive", label: common.showArchived, type: "boolean" },
        ]}
        rowActions={[
          {
            id: "edit",
            label: common.edit,
            icon: <Pencil size={16} />,
            onClick: (row) => beginEdit(row),
          },
          {
            id: "restore",
            label: common.activateAgain,
            icon: <RotateCcw size={16} />,
            hidden: (row) => row.is_active,
            onClick: (row) => void handleRestore(row),
          },
          {
            id: "archive",
            label: common.archive,
            icon: <Archive size={16} />,
            destructive: true,
            hidden: (row) => !row.is_active,
            onClick: (row) => handleArchive(row),
          },
        ]}
        renderEmptyState={({ hasActiveFilters, hasSearch }) => (
          <EmptyState
            icon={Tag}
            title={hasActiveFilters || hasSearch ? text.noMatch : text.empty}
            description={text.emptyDescription}
          />
        )}
        features={{
          pagination: true,
          globalFilter: true,
          sorting: false,
          columnFilters: false,
          urlSync: true,
          rowSelection: "none",
        }}
      />

      {/* THE PREVIEW DRAWER (spec I6). It calls `GET /promotions/preview`, so a
          rule is explained THROUGH THE SAME CODE PATH THAT PRICES A QUOTE. A
          drawer that re-implemented A24's ordering in the browser would be a
          second implementation of the walk and would drift on its first edit. */}
      <AppDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={text.preview.title}
        description={text.preview.description}
        maxWidth="sm"
        actions={
          <>
            <AppButton variantStyle="outline" onClick={() => setPreviewOpen(false)}>
              {text.preview.close}
            </AppButton>
            <AppButton onClick={runPreview} disabled={!previewProduct || previewing}>
              {text.preview.calculate}
            </AppButton>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <CatalogProductPicker
            label={text.preview.product}
            // The preview must be able to name whatever a rule can target.
            includeVariants
            value={previewProduct?.value ?? null}
            selectedOption={previewProduct}
            onChange={(option) => {
              setPreviewProduct(option);
              setPreviewData(null);
            }}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">{text.preview.quantity}</label>
              <AppInput
                isBgWhite
                type="number"
                value={previewQty}
                onChange={(e) => setPreviewQty(e.target.value)}
                inputProps={{ min: 0, step: 0.01 }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{text.preview.date}</label>
              <input
                type="date"
                aria-label={text.preview.dateLabel}
                value={previewDate}
                onChange={(e) => setPreviewDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#5479EE] focus:outline-none"
              />
            </div>
          </div>

          {previewing && (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          )}
          {previewError && (
            <p className="text-sm text-red-600" role="alert">
              {previewError}
            </p>
          )}
          {previewData && !previewing && (
            <div className="rounded-lg border bg-muted/40 p-3 text-sm">
              <p className="text-xs text-gray-500">
                {richText(text.preview.baseQuantity, {
                  quantity: <b>{formatQuantity(previewData.base_quantity)}</b>,
                })}
              </p>
              {previewData.eligible.length === 0 ? (
                <p className="mt-2 text-gray-600">{text.preview.none}</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {previewData.eligible.map((entry) => (
                    <li key={entry.rule.id} className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs font-semibold">{entry.rule.code}</span>
                        <span className="ml-2 text-xs text-gray-500">{entry.rule.name}</span>
                        {entry.reason && (
                          <p className="text-[11px] text-gray-500">{entry.reason}</p>
                        )}
                      </div>
                      <Chip
                        label={entry.applied ? text.preview.applied : text.preview.notApplied}
                        color={entry.applied ? "success" : "default"}
                        size="small"
                        variant={entry.applied ? "filled" : "outlined"}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </AppDialog>
    </div>
  );
}
