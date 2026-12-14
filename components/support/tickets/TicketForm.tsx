import { useEffect, useState, useCallback, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { AppAutocomplete } from "@/components/ui/app-autocomplete";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { useAssignableAgents } from "@/lib/hooks/useTickets";
import { useTicketCustomFields } from "@/lib/hooks/useTicketCustomFields";
import { useTicketForms } from "@/lib/hooks/useTicketForms";
import { Ticket } from "@/lib/types/Ticket";
import { AppButton } from "@/components/ui/app-button";
import { buildVisibilityValues, isFieldVisible } from "@/lib/utils/ticketFieldVisibility";
import TicketCategorySelect from "./TicketCategorySelect";
import TicketTagsInput from "./TicketTagsInput";
import TicketCustomFieldsPanel from "./TicketCustomFieldsPanel";
import { useT } from "@/lib/hooks/useT";

interface TicketFormProps {
    initialData?: Ticket | null;
    onSubmit: (data: any) => void;
    onCancel: () => void;
    isLoading?: boolean;
}

export function TicketForm({ initialData, onSubmit, onCancel, isLoading }: TicketFormProps) {
    const { t } = useT();
    const text = t.tickets.form;
    const { register, handleSubmit, setValue, control, watch, formState: { errors } } = useForm({
        defaultValues: {
            subject: initialData?.subject || "",
            description: initialData?.description || "",
            customer_name: initialData?.customer_name || "",
            customer_email: initialData?.customer_email || "",
            priority: initialData?.priority || "",
            status: initialData?.status || "",
            type: initialData?.type || "",
            assigned_agent_id: initialData?.assigned_agent_id || "",
            category_id: initialData?.category_id || null,
            tags: initialData?.tags?.map((t) => t.name) || [],
            custom_fields: initialData?.custom_fields || {},
            form_id: initialData?.form_id || "",
        } as any
    });

    const [agentSearch, setAgentSearch] = useState("");
    const { data: agentData, isLoading: isLoadingAgents } = useAssignableAgents(agentSearch);
    const agents = agentData?.data || [];

    // Inc 4: watch the built-in fields a custom field can be conditioned on, so the
    // panel re-evaluates visibility reactively as the user edits them.
    const watchedType = watch("type" as any);
    const watchedPriority = watch("priority");
    const watchedStatus = watch("status");
    const builtInValues = { type: watchedType, priority: watchedPriority, status: watchedStatus };

    // Definitions are also needed at submit time to strip values of fields that are
    // hidden by their visibility condition (matching backend validate_custom_fields).
    const { data: customFieldData } = useTicketCustomFields();
    const customFieldDefs = customFieldData?.data?.data || [];

    // Inc 7: optional ticket form picker. Only active forms are offered; selecting
    // one sets form_id on the ticket. Purely additive/non-breaking - no field is
    // blocked when a form isn't chosen.
    const { data: ticketForms = [] } = useTicketForms();
    const activeForms = ticketForms.filter((f) => f.is_active);
    const formOptions = [
        { label: text.none, value: "" },
        ...activeForms
            .slice()
            .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
            .map((f) => ({ label: f.name, value: f.id })),
    ];
    const watchedFormId = watch("form_id" as any);
    const selectedForm = activeForms.find((f) => f.id === watchedFormId) || null;
    const FIELD_LABELS: Record<string, string> = {
        subject: text.subject,
        description: text.description,
        type: text.type,
        priority: text.priority,
        status: text.status,
    };
    const fieldLabelFor = (key: string) =>
        FIELD_LABELS[key] || customFieldDefs.find((d: any) => d.field_key === key)?.label || key;

    const agentOptions = agents.map((agent: any) => ({
        label: agent.fullname,
        value: agent.id
    }));

    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const handleAgentSearchChange = useCallback((event: any, value: string) => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        debounceTimerRef.current = setTimeout(() => {
            setAgentSearch(value);
        }, 300);
    }, []);

    // The keys of the dictionary maps are the API values, in API order.
    const priorityOptions = Object.entries(t.tickets.priorities).map(([value, label]) => ({ label, value }));
    const statusOptions = Object.entries(t.tickets.statuses).map(([value, label]) => ({ label, value }));

    // Type is nullable — the empty option lets the user clear it back to "None".
    const typeOptions = [
        { label: text.none, value: "" },
        ...Object.entries(t.tickets.types).map(([value, label]) => ({ label, value })),
    ];

    useEffect(() => {
        if (initialData) {
            setValue("subject", initialData.subject);
            setValue("description", initialData.description);
            setValue("customer_name", initialData.customer_name);
            setValue("customer_email", initialData.customer_email);
            setValue("priority", initialData.priority);
            setValue("status", initialData.status);
            setValue("type" as any, initialData.type || "");
            setValue("assigned_agent_id", initialData.assigned_agent_id || "");
            setValue("category_id" as any, initialData.category_id || null);
            setValue("tags" as any, initialData.tags?.map((t) => t.name) || []);
            setValue("custom_fields" as any, initialData.custom_fields || {});
            setValue("form_id" as any, initialData.form_id || "");
        }
    }, [initialData, setValue]);

    // Normalize the nullable Type field: an empty selection ("None") must be
    // sent as null, not "", so the backend clears it rather than rejecting "".
    // Inc 4: also drop values of custom fields hidden by their visibility condition
    // (evaluated against the final submitted state) so they aren't persisted and a
    // hidden required field can't block submit — mirroring the backend.
    const handleFormSubmit = (data: any) => {
        const customFields = { ...(data.custom_fields || {}) };
        const visibilityValues = buildVisibilityValues(
            { type: data.type, priority: data.priority, status: data.status },
            customFields
        );
        for (const def of customFieldDefs) {
            if (!isFieldVisible(def.visibility_condition ?? null, visibilityValues)) {
                delete customFields[def.field_key];
            }
        }
        onSubmit({
            ...data,
            type: data.type || null,
            form_id: data.form_id || null,
            custom_fields: customFields,
        });
    };

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
            <div className="space-y-2">
                <Label htmlFor="subject" className="font-bold text-gray-800 text-base">{text.subject}</Label>
                <AppInput
                    id="subject"
                    placeholder={text.subjectPlaceholder}
                    error={!!errors.subject}
                    helperText={errors.subject?.message as string}
                    isBgWhite={true}
                    {...register("subject", { required: text.subjectRequired })}
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="description" className="font-bold text-gray-800 text-base">{text.description}</Label>
                <Textarea
                    id="description"
                    placeholder={text.descriptionPlaceholder}
                    className="min-h-[140px] !bg-white dark:!bg-[var(--dk-field)] border-gray-200 focus-visible:ring-[#5479EE]/20 focus-visible:border-[#5479EE]"
                    {...register("description", { required: text.descriptionRequired })}
                />
                {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message as string}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-2">
                    <Label htmlFor="customer_name" className="font-bold text-gray-800 text-base">{text.customerName}</Label>
                    <AppInput
                        id="customer_name"
                        placeholder={text.customerNamePlaceholder}
                        error={!!errors.customer_name}
                        helperText={errors.customer_name?.message as string}
                        isBgWhite={true}
                        {...register("customer_name", { required: text.customerNameRequired })}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="customer_email" className="font-bold text-gray-800 text-base">{text.customerEmail}</Label>
                    <AppInput
                        id="customer_email"
                        placeholder={text.customerEmailPlaceholder}
                        type="email"
                        error={!!errors.customer_email}
                        helperText={errors.customer_email?.message as string}
                        isBgWhite={true}
                        {...register("customer_email", {
                            required: text.emailRequired,
                            pattern: { value: /^\S+@\S+$/i, message: text.emailInvalid }
                        })}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-2">
                    <Label className="font-bold text-gray-800 text-base">{text.priority}</Label>
                    <Controller
                        name="priority"
                        control={control}
                        rules={{ required: text.priorityRequired }}
                        render={({ field }) => (
                            <AppSelect
                                options={priorityOptions}
                                placeholder={text.priorityPlaceholder}
                                value={field.value}
                                isBgWhite={true}
                                onChange={(e) => field.onChange(e.target.value)}
                            />
                        )}
                    />
                    {errors.priority && <p className="text-red-500 text-xs mt-1">{errors.priority.message as string}</p>}
                </div>
                <div className="space-y-2">
                    <Label className="font-bold text-gray-800 text-base">{text.status}</Label>
                    <Controller
                        name="status"
                        control={control}
                        render={({ field }) => (
                            <AppSelect
                                options={statusOptions}
                                placeholder={text.statusPlaceholder}
                                value={field.value}
                                isBgWhite={true}
                                onChange={(e) => field.onChange(e.target.value)}
                            />
                        )}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-2">
                    <Label className="font-bold text-gray-800 text-base">{text.type}</Label>
                    <Controller
                        name={"type" as any}
                        control={control}
                        render={({ field }) => (
                            <AppSelect
                                options={typeOptions}
                                placeholder={text.typePlaceholder}
                                value={field.value}
                                isBgWhite={true}
                                onChange={(e) => field.onChange(e.target.value)}
                            />
                        )}
                    />
                </div>
                <div className="space-y-2">
                    <Label className="font-bold text-gray-800 text-base">{text.agent}</Label>
                    <Controller
                        name="assigned_agent_id"
                        control={control}
                        render={({ field }) => (
                            <AppAutocomplete
                                isBgWhite
                                options={agentOptions}
                                placeholder={text.agentPlaceholder}
                                value={field.value ? (agentOptions.find((opt: { value: string; label: string }) => opt.value === field.value) || { value: field.value, label: initialData?.assigned_agent?.fullname || text.currentAgent }) : null}
                                onChange={(e, newValue) => field.onChange((newValue as { value: string; label: string } | null)?.value || "")}
                                onInputChange={handleAgentSearchChange}
                                loading={isLoadingAgents}
                            />
                        )}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-2">
                    <Label className="font-bold text-gray-800 text-base">{text.category}</Label>
                    <Controller
                        name={"category_id" as any}
                        control={control}
                        render={({ field }) => (
                            <TicketCategorySelect value={field.value} onChange={field.onChange} />
                        )}
                    />
                </div>
                <div className="space-y-2">
                    <Label className="font-bold text-gray-800 text-base">{text.tags}</Label>
                    <Controller
                        name={"tags" as any}
                        control={control}
                        render={({ field }) => (
                            <TicketTagsInput value={field.value || []} onChange={field.onChange} />
                        )}
                    />
                </div>
            </div>

            {formOptions.length > 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div className="space-y-2">
                        <Label className="font-bold text-gray-800 text-base">{text.form}</Label>
                        <Controller
                            name={"form_id" as any}
                            control={control}
                            render={({ field }) => (
                                <AppSelect
                                    options={formOptions}
                                    placeholder={text.formPlaceholder}
                                    value={field.value}
                                    isBgWhite={true}
                                    onChange={(e) => field.onChange(e.target.value)}
                                />
                            )}
                        />
                        {selectedForm && selectedForm.field_layout?.length > 0 && (
                            <p className="text-xs text-gray-400">
                                {text.recommendedFields}{" "}
                                {selectedForm.field_layout
                                    .map((f) => `${fieldLabelFor(f.field)}${f.required ? "*" : ""}`)
                                    .join(", ")}
                            </p>
                        )}
                    </div>
                </div>
            )}

            <Controller
                name={"custom_fields" as any}
                control={control}
                render={({ field }) => (
                    <TicketCustomFieldsPanel
                        values={field.value || {}}
                        onChange={(key, value) => field.onChange({ ...(field.value || {}), [key]: value })}
                        builtInValues={builtInValues}
                    />
                )}
            />

            <div className="flex justify-end gap-3 mt-6">
                <AppButton variantStyle="outline" onClick={onCancel}>
                    {text.cancel}
                </AppButton>
                <AppButton type="submit" disabled={isLoading} variantStyle="primary">
                    {isLoading ? text.saving : initialData ? text.save : text.submit}
                </AppButton>
            </div>
        </form>
    );
}
