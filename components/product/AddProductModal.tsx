"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { fetchProfile } from "@/lib/api/users";
import {
    BILLING_PERIOD_LABELS,
    PRODUCT_STATUS_LABELS,
    useGetProductStore,
    type BillingPeriod,
    type ProductPayload,
    type ProductStatus,
    type ProductType,
} from "@/lib/store/product";
import { productTypeOptions } from "@/lib/constants/product-type";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import type { AddProductModalProps } from "@/lib/types/Products";
import { useAuth } from "@/lib/context/AuthContext";
import { useProductCategoryTree } from "@/lib/hooks/useProductCategories";
import { useActiveUnits } from "@/lib/hooks/useUnits";
import { useCustomFieldDefinitionsFor } from "@/lib/hooks/useCustomFieldDefinitions";
import { flattenTree } from "@/lib/utils/categoryTree";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import {
    customFieldErrorsByKey,
    isBlankCustomValue,
    validateCustomFieldValues,
} from "@/lib/utils/customFieldValues";
import CustomFieldsPanel from "@/components/custom-fields/CustomFieldsPanel";
import ProductImageUploadField from "@/components/product/ProductImageUploadField";
import ProductPriceListsPanel from "@/components/product/ProductPriceListsPanel";
import Link from "next/link";
import { Chip } from "@mui/material";
import { variantValueChips } from "@/lib/utils/variantMatrix";
import { RefreshCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AppInput } from "../ui/app-input";
import { AppSelect } from "../ui/app-select";
import { AppTextarea } from "../ui/app-textarea";
import { AppButton } from "../ui/app-button";
import { ConfirmationPopup } from "../ui/confirmation-popup";
import { notify } from "@/lib/notifications";

// products.sku is String(64) at the DB level (migration quot01widen).
export const PRODUCT_SKU_MAX_LENGTH = 64;

type FormErrors = Partial<Record<keyof ProductForm, string>>;

export type ProductForm = {
    productName: string;
    sku: string;
    price: string;
    description: string;
    productType: ProductType;
    cost: string;
    billingPeriod: BillingPeriod | "";
    imageUrl: string;
    status: ProductStatus;
    categoryId: string;
    unitId: string;
    customFields: Record<string, unknown>;
    /**
     * COMMERCIAL Phase 5 (spec I5 / A33). The Meta catalogue retailer id. The
     * COLUMN has existed since Phase 0 and was reachable through NO schema, no
     * service, no endpoint and no screen until this phase - zero populated rows
     * on all three tiers. Phase 5 gives a product the FIELD and nothing more:
     * the catalogue SYNC is explicitly out of scope (K1), and there is no
     * unique constraint on it.
     */
    metaRetailerId: string;
};

const EMPTY_FORM: ProductForm = {
    productName: "",
    price: "",
    sku: "",
    description: "",
    productType: "goods",
    cost: "",
    billingPeriod: "",
    imageUrl: "",
    status: "active",
    categoryId: "",
    unitId: "",
    customFields: {},
    metaRetailerId: "",
};

/** API field names -> the form control that owns them (spec I4 error routing). */
const API_FIELD_TO_FORM: Record<string, keyof ProductForm> = {
    sku: "sku",
    product_name: "productName",
    price: "price",
    cost: "cost",
    description: "description",
    product_type: "productType",
    billing_period: "billingPeriod",
    image_url: "imageUrl",
    file: "imageUrl",
    category_id: "categoryId",
    unit_id: "unitId",
    status: "status",
    // COMMERCIAL Phase 5 (spec I5): so the server's field errors keep landing
    // under their own controls. `variant_values` has no control in THIS modal -
    // the matrix editor owns it - but the mapping keeps a refusal off the
    // unlabelled error line at the bottom of the form.
    meta_retailer_id: "metaRetailerId",
    variant_values: "metaRetailerId",
};

// The option VALUES; their labels come from t.products while rendering.
const BILLING_PERIODS = Object.keys(BILLING_PERIOD_LABELS) as BillingPeriod[];
const PRODUCT_STATUSES = Object.keys(PRODUCT_STATUS_LABELS) as ProductStatus[];

// --- HELPER FUNCTIONS ---

// Format Rupiah digits with thousand separators ("10000" -> "10.000").
const formatPrice = (value: string | number) => {
    if (!value) return "";
    const onlyDigits = String(value).replace(/\D/g, "");
    if (!onlyDigits) return "";
    return new Intl.NumberFormat("id-ID", {
        maximumFractionDigits: 0,
    }).format(Number(onlyDigits));
};

const digitsOnly = (value: string) => value.replace(/\./g, "");

// Helper untuk singkatan Cerdas (Smart Abbreviation)
// 1 kata -> 3 huruf pertama (e.g., "Solvera" -> "SOL")
// >1 kata -> Inisial/Acronym (e.g., "Solvera Global Teknologi" -> "SGT")
const getSmartAbbreviation = (text: string) => {
    if (!text) return "";
    const cleanText = text.replace(/[^a-zA-Z0-9 ]/g, "").trim();
    if (!cleanText) return "";
    const words = cleanText.split(/\s+/);

    if (words.length >= 2) {
        // Acronym: Ambil huruf pertama tiap kata
        return words.map(w => w[0].toUpperCase()).join("");
    } else {
        // Single word: Ambil 3 huruf pertama
        return cleanText.slice(0, 3).toUpperCase();
    }
};

export function AddProductModal({ open, onOpenChange, product = null, onSaved }: AddProductModalProps) {
    const { t } = useT();
    const text = t.products;
    const { postFormProduct, listProduct, updateFormProduct } = useGetProductStore();
    const { getToken } = useAuth();
    const [errors, setErrors] = useState<FormErrors>({});
    const [customFieldErrors, setCustomFieldErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);

    // The row handed in IS the edit source of truth; no id lookup in the
    // last batch (which could only find rows of the batch last fetched).
    const isEdit = Boolean(product);
    const editId = product?.id ?? "";

    const { data: tree } = useProductCategoryTree({ enabled: open });
    const { data: unitsPage } = useActiveUnits({ enabled: open });
    const { definitions: productDefinitions } = useCustomFieldDefinitionsFor("product", { enabled: open });

    // State untuk menyimpan nama company dari API
    const [companyAcronym, setCompanyAcronym] = useState<string>(() => {
        if (typeof window !== 'undefined') {
            const storedCompany = localStorage.getItem('userCompany');
            if (storedCompany) return getSmartAbbreviation(storedCompany);
        }
        return "";
    });

    const [formData, setFormData] = useState<ProductForm>(EMPTY_FORM);

    // --- FETCH USER PROFILE UNTUK DAPAT NAMA COMPANY ---
    useEffect(() => {
        const loadUserProfile = async () => {
            try {
                // The auth context is the one place the token comes from.
                const token = await getToken().catch(() => null);
                if (!token) return;

                // Check localStorage again just in case it was updated
                const storedCompany = localStorage.getItem('userCompany');
                if (storedCompany) {
                    setCompanyAcronym(getSmartAbbreviation(storedCompany));
                }

                const response = await fetchProfile(token);

                if (response.success && response.data) {
                    const companyName = response.data.company;
                    const fullname = response.data.fullname;

                    const fallback = fullname ? getSmartAbbreviation(fullname) : "";
                    const finalAcronym = companyName ? getSmartAbbreviation(companyName) : fallback;

                    if (finalAcronym) {
                        setCompanyAcronym(finalAcronym);
                    }
                }
            } catch (error) {
                console.error("Failed to load user profile:", error);
            }
        };

        if (open) {
            loadUserProfile();
        }
    }, [open, getToken]);

    // LOGIC GENERATE SKU: {PRODUK}-{COMPANY}-{NOMOR}
    // The suggestion reads the CURRENT batch only (SuperTable keeps the rest
    // to itself); the server's 400/409 on a duplicate SKU is the real guard.
    const nextSku = (productName: string) => {
        const prodPrefix = productName ? getSmartAbbreviation(productName) : "HWG";
        const baseSKU = `${prodPrefix}-${companyAcronym}`;

        const existingNumbers = listProduct
            .filter((p) => p.sku && p.sku.startsWith(`${baseSKU}-`))
            .map((p) => parseInt(p.sku.split("-").pop() || "0", 10))
            .filter((num) => !isNaN(num));

        const nextNumber = (existingNumbers.length > 0 ? Math.max(...existingNumbers) : 0) + 1;
        return `${baseSKU}-${String(nextNumber).padStart(3, "0")}`.slice(0, PRODUCT_SKU_MAX_LENGTH);
    };

    const generateSKU = () => {
        setFormData((p) => ({ ...p, sku: nextSku(p.productName) }));
        setErrors((e) => ({ ...e, sku: undefined }));
    };

    const reset = () => {
        setFormData(EMPTY_FORM);
        setErrors({});
        setCustomFieldErrors({});
    };

    // Seed from the row on open; a create starts empty.
    useEffect(() => {
        if (!open) return;
        if (!product) {
            setFormData(EMPTY_FORM);
        } else {
            setFormData({
                productName: product.product_name ?? "",
                price: formatPrice(Math.floor(Number(product.price ?? 0))),
                sku: product.sku ?? "",
                description: product.description ?? "",
                productType: product.product_type ?? "goods",
                cost: product.cost !== null && product.cost !== undefined
                    ? formatPrice(Math.floor(Number(product.cost)))
                    : "",
                billingPeriod: product.billing_period ?? "",
                imageUrl: product.image_url ?? "",
                status: product.status ?? "active",
                categoryId: product.category_id ?? "",
                unitId: product.unit_id ?? "",
                customFields: { ...(product.custom_fields ?? {}) },
                metaRetailerId: product.meta_retailer_id ?? "",
            });
        }
        setErrors({});
        setCustomFieldErrors({});
    }, [open, product]);

    // Kategori: the active tree, indented. An archived category still assigned
    // to the row being edited stays selectable-as-is (disabled) so the form
    // shows what is stored instead of silently clearing it.
    const categoryOptions = useMemo(() => {
        const flat = flattenTree(tree ?? []);
        const options: { value: string; label: string; disabled?: boolean }[] = [
            { value: "", label: text.form.noCategory },
            ...flat.map((node) => ({ value: node.id, label: node.label })),
        ];
        if (product?.category_id && !flat.some((node) => node.id === product.category_id)) {
            options.push({
                value: product.category_id,
                label: formatText(text.form.inactiveCategory, {
                    name: product.category?.name ?? text.form.categoryFallback,
                }),
                disabled: true,
            });
        }
        return options;
    }, [tree, product, text]);

    // Satuan: every active unit with its precision; an archived unit still
    // assigned to the row being edited stays visible-as-is (disabled).
    const unitOptions = useMemo(() => {
        const units = unitsPage?.units ?? [];
        const options: { value: string; label: string; disabled?: boolean }[] = [
            { value: "", label: text.form.noUnit },
            ...units.map((u) => ({ value: u.id, label: formatText(text.form.unitOption, { name: u.name, precision: u.precision }) })),
        ];
        if (product?.unit_id && !units.some((u) => u.id === product.unit_id)) {
            options.push({ value: product.unit_id, label: text.form.inactiveUnit, disabled: true });
        }
        return options;
    }, [unitsPage, product, text]);
    const billingPeriodOptions = BILLING_PERIODS.map((value) => ({ value, label: text.billingPeriods[value] }));
    const statusOptions = PRODUCT_STATUSES.map((value) => ({ value, label: text.statuses[value] }));

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (name === "price" || name === "cost") {
            const formatted = formatPrice(value);
            setFormData((p) => ({ ...p, [name]: formatted }));
        } else {
            setFormData((p) => ({ ...p, [name]: value }));
        }
        if (errors[name as keyof ProductForm]) {
            setErrors((prev) => ({ ...prev, [name]: undefined }));
        }
    };

    const handleCustomFieldChange = (fieldKey: string, value: unknown) => {
        setFormData((p) => ({ ...p, customFields: { ...p.customFields, [fieldKey]: value } }));
        if (customFieldErrors[fieldKey]) {
            setCustomFieldErrors((prev) => ({ ...prev, [fieldKey]: "" }));
        }
    };

    const validate = (): FormErrors => {
        const next: FormErrors = {};
        const errorText = text.form.errors;
        if (!formData.productName.trim()) next.productName = errorText.nameRequired;
        const price = Number(digitsOnly(formData.price));
        if (!formData.price || !(price >= 1)) next.price = errorText.priceMin;
        if (formData.sku.length > PRODUCT_SKU_MAX_LENGTH) {
            next.sku = formatText(errorText.skuMax, { max: PRODUCT_SKU_MAX_LENGTH });
        }
        if (formData.productType !== "subscription" && formData.billingPeriod) {
            next.billingPeriod = errorText.billingOnlySubscription;
        }
        if (formData.imageUrl.length > 1024) next.imageUrl = errorText.imageUrlMax;
        return next;
    };

    /**
     * The product attributes as the API wants them: only DEFINED keys, blanks
     * as null (an explicit clear on the merge-update), numbers normalised.
     * The server re-validates strictly; this pre-check shows the same message
     * under the same control without the round trip.
     */
    const prepareCustomFields = () => {
        const result = validateCustomFieldValues(productDefinitions, formData.customFields, {
            entityType: "product",
            mode: "strict",
            enforceRequired: true,
            builtIns: { product_type: formData.productType, status: formData.status },
            // The row's stored values: a key left by a DEACTIVATED definition
            // is seeded into the form with no control to clear it and must
            // not block the save (the server keeps it too).
            storedValues: product?.custom_fields ?? null,
            messages: t.customFieldInput.errors,
        });
        const payload: Record<string, unknown> = {};
        for (const def of productDefinitions) {
            if (def.is_active === false) continue;
            const value = result.values[def.field_key];
            if (Object.prototype.hasOwnProperty.call(formData.customFields, def.field_key) || !isBlankCustomValue(value)) {
                payload[def.field_key] = isBlankCustomValue(value) ? null : value;
            }
        }
        return { payload, errors: customFieldErrorsByKey(result.errors) };
    };

    const routeServerErrors = (message: string, details: unknown) => {
        const fieldErrors = extractFieldErrors({ message, details });
        const nextErrors: FormErrors = {};
        const nextCustom: Record<string, string> = {};
        let unrouted: string | null = null;
        const definedKeys = new Set(productDefinitions.map((d) => d.field_key));

        for (const [field, text] of Object.entries(fieldErrors)) {
            const formField = API_FIELD_TO_FORM[field];
            if (formField) nextErrors[formField] = text;
            else if (definedKeys.has(field) || field === "custom_fields") nextCustom[field] = text;
            else unrouted = unrouted ? `${unrouted}; ${text}` : text;
        }
        // "Product already exists with this SKU" belongs under the SKU field,
        // not only in a toast that disappears (kept from Phase 0).
        if (Object.keys(fieldErrors).length === 0 && /sku/i.test(message)) {
            nextErrors.sku = message;
        } else if (Object.keys(fieldErrors).length === 0) {
            unrouted = message;
        }

        if (Object.keys(nextErrors).length > 0) setErrors((prev) => ({ ...prev, ...nextErrors }));
        if (Object.keys(nextCustom).length > 0) setCustomFieldErrors((prev) => ({ ...prev, ...nextCustom }));
        if (unrouted) {
            notify.error(isEdit ? text.form.updateFailed : text.form.saveFailed, { description: unrouted });
        }
    };

    const handleSave = async () => {
        const problems = validate();
        const custom = prepareCustomFields();
        if (Object.keys(problems).length > 0 || Object.keys(custom.errors).length > 0) {
            setErrors(problems);
            setCustomFieldErrors(custom.errors);
            return;
        }

        setLoading(true);

        // Auto generate SKU jika user lupa klik tombol generate tapi nama produk ada
        let finalSku = formData.sku;
        if (!finalSku && formData.productName) {
            finalSku = nextSku(formData.productName);
        }

        const body: ProductPayload = {
            product_name: formData.productName,
            price: Number(digitsOnly(formData.price)),
            sku: finalSku || `HWG-${Date.now()}`, // Fallback terakhir banget
            description: formData.description,
            product_type: formData.productType,
            cost: formData.cost ? Number(digitsOnly(formData.cost)) : null,
            image_url: formData.imageUrl.trim() ? formData.imageUrl.trim() : null,
            billing_period:
                formData.productType === "subscription" && formData.billingPeriod
                    ? formData.billingPeriod
                    : null,
            // Explicit null clears on update; on create null and absent are the same.
            category_id: formData.categoryId || null,
            unit_id: formData.unitId || null,
            // Phase 5 (A33): the field, and nothing more. Blank clears it.
            meta_retailer_id: formData.metaRetailerId.trim() || null,
        };
        // Sent only when the tenant has product definitions or something is set,
        // so a tenant without custom fields sends the Phase 0 body unchanged.
        if (productDefinitions.length > 0 || Object.keys(custom.payload).length > 0) {
            body.custom_fields = custom.payload;
        }
        // `status` is update-only: a new product is always active (D3.3),
        // and sending it on create would be an unknown field.
        if (isEdit) {
            body.status = formData.status;
        }

        const response = isEdit
            ? await updateFormProduct(body, editId)
            : await postFormProduct(body);

        setLoading(false);

        if (response.success) {
            notify.success(isEdit ? text.form.updated : text.form.saved, {
                description: isEdit ? text.form.updatedDescription : text.form.savedDescription,
            });
            onSaved?.();
            onOpenChange(false);
            reset();
            return;
        }

        routeServerErrors(response.error || text.form.unknownError, response.details);
    };

    const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            setShowCloseConfirmation(true);
        } else {
            onOpenChange(isOpen);
        }
    };

    const handleConfirmClose = () => {
        setShowCloseConfirmation(false);
        onOpenChange(false);
        reset();
    };

    const isSubscription = formData.productType === "subscription";

    return (
        <>
            <Dialog open={open} onOpenChange={handleOpenChange} maxWidth="md">
                <DialogContent
                    className="
                max-w-205
                w-full
                px-10 py-8
                rounded-3xl
                bg-white
                border border-gray-200
                ">
                    <div className="mt-2">
                        <h2 className="text-2xl font-semibold text-[#5479EE]">
                            {isEdit ? text.form.editTitle : text.form.addTitle}
                        </h2>
                    </div>

                    <div className="mt-6 space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-900">{text.form.name}</label>
                                <AppInput
                                    name="productName"
                                    placeholder={text.form.namePlaceholder}
                                    value={formData.productName}
                                    onChange={handleChange}
                                    isBgWhite
                                    error={!!errors.productName}
                                    helperText={errors.productName}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-900">{text.form.price}</label>
                                <AppInput
                                    name="price"
                                    type="text"
                                    placeholder={text.form.pricePlaceholder}
                                    value={formData.price}
                                    onChange={handleChange}
                                    isBgWhite
                                    error={!!errors.price}
                                    helperText={errors.price}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-900">
                                    {text.form.sku}
                                    <span className="text-gray-400 font-normal ml-2 text-xs">
                                        {formatText(text.form.skuExample, {
                                            example: `${getSmartAbbreviation(formData.productName) || "HWG"}-${companyAcronym}-001`,
                                        })}
                                    </span>
                                </label>

                                <div className="relative">
                                    <AppInput
                                        name="sku"
                                        placeholder={text.form.skuPlaceholder}
                                        value={formData.sku}
                                        onChange={handleChange}
                                        isBgWhite
                                        inputProps={{ maxLength: PRODUCT_SKU_MAX_LENGTH }}
                                        error={!!errors.sku}
                                        helperText={errors.sku}
                                    />
                                    <button
                                        type="button"
                                        onClick={generateSKU}
                                        className="absolute right-3 top-3 text-gray-400 hover:text-[#5479EE] transition-colors"
                                        title={text.form.skuGenerate}
                                    >
                                        <RefreshCcw size={18} />
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-900">{text.form.type}</label>
                                <AppSelect
                                    value={formData.productType}
                                    onChange={(e) => {
                                        const nextType = e.target.value as ProductType;
                                        setFormData((p) => ({
                                            ...p,
                                            productType: nextType,
                                            // Billing period only means something on a subscription.
                                            billingPeriod: nextType === "subscription" ? p.billingPeriod : "",
                                        }));
                                        setErrors((prev) => ({ ...prev, billingPeriod: undefined }));
                                    }}
                                    options={productTypeOptions(text.types)}
                                    isBgWhite
                                    rounded="6px"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-900">{text.form.category}</label>
                                <AppSelect
                                    value={formData.categoryId}
                                    placeholder={text.form.noCategory}
                                    onChange={(e) => {
                                        setFormData((p) => ({ ...p, categoryId: e.target.value as string }));
                                        setErrors((prev) => ({ ...prev, categoryId: undefined }));
                                    }}
                                    options={categoryOptions}
                                    isBgWhite
                                    rounded="6px"
                                    error={!!errors.categoryId}
                                    helperText={errors.categoryId}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-900">
                                    {text.form.unit}
                                    <span className="text-gray-400 font-normal ml-2 text-xs">{text.form.unitHint}</span>
                                </label>
                                <AppSelect
                                    value={formData.unitId}
                                    placeholder={text.form.noUnit}
                                    onChange={(e) => {
                                        setFormData((p) => ({ ...p, unitId: e.target.value as string }));
                                        setErrors((prev) => ({ ...prev, unitId: undefined }));
                                    }}
                                    options={unitOptions}
                                    isBgWhite
                                    rounded="6px"
                                    error={!!errors.unitId}
                                    helperText={errors.unitId}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-900">
                                    {text.form.cost}
                                    <span className="text-gray-400 font-normal ml-2 text-xs">{text.form.costHint}</span>
                                </label>
                                <AppInput
                                    name="cost"
                                    type="text"
                                    placeholder={text.form.costPlaceholder}
                                    value={formData.cost}
                                    onChange={handleChange}
                                    isBgWhite
                                    error={!!errors.cost}
                                    helperText={errors.cost}
                                />
                            </div>

                            {isSubscription ? (
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-gray-900">{text.form.billingPeriod}</label>
                                    <AppSelect
                                        value={formData.billingPeriod}
                                        placeholder={text.form.billingPeriodPlaceholder}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, billingPeriod: e.target.value as BillingPeriod }))
                                        }
                                        options={billingPeriodOptions}
                                        isBgWhite
                                        rounded="6px"
                                        error={!!errors.billingPeriod}
                                        helperText={errors.billingPeriod}
                                    />
                                </div>
                            ) : isEdit ? (
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-gray-900">{text.form.status}</label>
                                    <AppSelect
                                        value={formData.status}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, status: e.target.value as ProductStatus }))
                                        }
                                        options={statusOptions}
                                        isBgWhite
                                        rounded="6px"
                                    />
                                </div>
                            ) : null}
                        </div>

                        {isSubscription && isEdit && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-gray-900">{text.form.status}</label>
                                    <AppSelect
                                        value={formData.status}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, status: e.target.value as ProductStatus }))
                                        }
                                        options={statusOptions}
                                        isBgWhite
                                        rounded="6px"
                                    />
                                </div>
                            </div>
                        )}

                        {/* COMMERCIAL Phase 5 (spec I5 / A33). The Meta catalogue id:
                            a plain optional field with no sync behind it, and the
                            helper text says exactly that so nobody expects one. */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-900">{text.form.metaRetailerId}</label>
                            <AppInput
                                name="metaRetailerId"
                                placeholder={text.form.metaPlaceholder}
                                value={formData.metaRetailerId}
                                onChange={(e) =>
                                    setFormData((p) => ({ ...p, metaRetailerId: e.target.value }))
                                }
                                inputProps={{ maxLength: 128 }}
                                isBgWhite
                                rounded="6px"
                                error={!!errors.metaRetailerId}
                                helperText={
                                    errors.metaRetailerId ?? text.form.metaHint
                                }
                            />
                        </div>

                        {/* A VARIANT shows its parent read-only (spec I5). The
                            parent is not editable from here: re-parenting would
                            silently change which name-uniqueness bucket the row
                            lives in and which quotations already snapshot it, so
                            `parent_product_id` is not on the update request at
                            all (D1). */}
                        {isEdit && product?.parent_product_id && (
                            <div className="rounded-lg border bg-gray-50 p-3">
                                <p className="text-xs font-medium text-gray-500">{text.form.variantOf}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                    <Link
                                        href={`/sales/product/${product.parent_product_id}`}
                                        className="text-sm font-medium text-[#5479EE] underline-offset-2 hover:underline"
                                    >
                                        {product.parent?.product_name ?? text.form.parentFallback}
                                    </Link>
                                    {variantValueChips(product.variant_values).map((chip) => (
                                        <Chip key={chip.key} label={chip.label} size="small" variant="outlined" />
                                    ))}
                                </div>
                                <p className="mt-1 text-xs text-gray-500">
                                    {text.form.parentLocked}
                                </p>
                            </div>
                        )}

                        {/* The child collections need an existing id, so they live
                            on the detail route and not in this single-save modal
                            (spec I4). In edit mode the modal points at them. */}
                        {isEdit && product && (
                            <Link
                                href={`/sales/product/${product.id}`}
                                className="text-sm font-medium text-[#5479EE] underline-offset-2 hover:underline"
                            >
                                {text.form.openDetail}
                            </Link>
                        )}

                        <ProductImageUploadField
                            value={formData.imageUrl}
                            onChange={(url) => {
                                setFormData((p) => ({ ...p, imageUrl: url }));
                                setErrors((prev) => ({ ...prev, imageUrl: undefined }));
                            }}
                            disabled={loading}
                            error={errors.imageUrl}
                        />

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-900">{text.form.description}</label>
                            <AppTextarea
                                name="description"
                                placeholder={text.form.descriptionPlaceholder}
                                rows={6}
                                value={formData.description}
                                onChange={handleChange}
                                isBgWhite
                            />
                        </div>

                        {/* Phase 2: what this product costs on each price list.
                            Read-only, collapsed, and fetched only when opened. */}
                        {isEdit && product && (
                            <ProductPriceListsPanel productId={product.id} basePrice={product.price} />
                        )}

                        {/* Product attributes: tenant-defined, never price-bearing (spec A8). */}
                        <CustomFieldsPanel
                            entityType="product"
                            definitions={productDefinitions}
                            values={formData.customFields}
                            onChange={handleCustomFieldChange}
                            builtInValues={{ product_type: formData.productType, status: formData.status }}
                            showRequiredMarkers
                            errors={customFieldErrors}
                            title={text.form.attributes}
                        />
                    </div>

                    <div className="flex justify-end gap-3 mt-10 border-t pt-4">
                        <AppButton
                            variantStyle="outline"
                            color="primary"
                            onClick={() => {
                                reset();
                                onOpenChange(false);
                            }}
                        >
                            {text.form.cancel}
                        </AppButton>
                        <AppButton
                            variantStyle="primary"
                            color="primary"
                            onClick={handleSave}
                            disabled={loading}
                            isLoading={loading}
                        >
                            {isEdit ? text.form.update : text.form.save}
                        </AppButton>
                    </div>
                </DialogContent>
            </Dialog>

            <ConfirmationPopup
                isOpen={showCloseConfirmation}
                onClose={() => setShowCloseConfirmation(false)}
                onConfirm={handleConfirmClose}
                title={text.form.discardTitle}
                description={text.form.discardDescription}
                confirmText={text.form.discardRecord}
                cancelText={text.form.cancel}
                variant="discard"
            />
        </>
    );
}
