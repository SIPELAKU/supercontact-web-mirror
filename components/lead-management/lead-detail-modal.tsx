"use client";

import CustomDealStageSelect from "@/components/pipeline/SelectDealStage";
import { AppButton } from "@/components/ui/app-button";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { updateLead, UpdateLeadData, User } from "@/lib/api";
import { Lead } from "@/lib/models/types";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { AppTextarea } from "@/components/ui/app-textarea";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { logger } from "../../lib/utils/logger";
import { notify } from "@/lib/notifications";
import { useAuth } from "@/lib/context/AuthContext";
import { LockedContactField } from "./LockedContactField";
import { LeadAssigneePicker } from "./LeadAssigneePicker";
import { useActiveSalesChannels } from "@/lib/hooks/useCommercialContext";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import {
  companySizeOptions,
  industryOptions,
  leadSourceOptions,
  leadStatusOptions,
  leadTagOptions,
  type LeadFormErrorKey,
} from "./leadOptions";

// const statusColors: Record<LeadStatus, string> = {
//   "New": "bg-[#EBEBEB] text-[#617589]",
//   "Contacted": "bg-[#E8F4FD] text-[#2980B9]",
//   "Qualified": "bg-[#F7EEFF] text-[#6B21A8]",
//   "Proposal": "bg-[#FEF5E7] text-[#F39C12]",
//   "Closed - Won": "bg-[#EDFDEC] text-[#5BC557]",
//   "Closed - Lost": "bg-[#FCE8E8] text-[#C0392B]",
// };

interface LeadDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: Lead | null;
}

interface FormData {
  name: string;
  email: string;
  phone_number: string;
  company: string;
  industry: string;
  companySize: string;
  officeLocation: string;
  leadStatus: string;
  leadSource: string;
  /** Phase 3 (spec I6). "" = leave it as it is / let the server derive it. */
  salesChannelId: string;
  assignedTo: string;
  tag: string;
  notes: string;
}

export default function LeadDetailModal({ open, onOpenChange, lead }: LeadDetailModalProps) {
  const { getToken } = useAuth();
  const { t } = useT();
  const text = t.leads;
  // Memoised: SelectDealStage re-reads its selection whenever `data` changes.
  const statusOptions = useMemo(() => leadStatusOptions(text), [text]);
  const tagOptions = useMemo(() => leadTagOptions(text), [text]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Message keys, not texts: an error on screen follows a language switch.
  const [errors, setErrors] = useState<Record<string, LeadFormErrorKey>>({});
  const errorText = (field: string) => (errors[field] ? text.form.errors[errors[field]] : undefined);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [assignedToName, setAssignedToName] = useState<string>("");
  const queryClient = useQueryClient();
  const { data: salesChannelPage } = useActiveSalesChannels({ enabled: open });

  const [form, setForm] = useState<FormData>({
    name: "",
    email: "",
    phone_number: "",
    company: "",
    industry: "",
    companySize: "",
    officeLocation: "",
    leadStatus: "",
    leadSource: "",
    salesChannelId: "",
    assignedTo: "",
    tag: "",
    notes: "",
  });

  // Populate form when lead changes
  useEffect(() => {
    if (lead) {
      setForm({
        name: lead.contact?.name || "",
        email: lead.contact?.email || "",
        phone_number: lead.contact?.phone_number || "",
        company: lead.contact?.company || "",
        industry: lead.industry || "",
        companySize: lead.company_size,
        officeLocation: lead.office_location || "",
        leadStatus: lead.lead_status,
        leadSource: lead.lead_source,
        salesChannelId: lead.sales_channel_id ?? "",
        assignedTo: lead.user?.id || "",
        tag: lead.tag,
        notes: lead.notes,
      });

      // Set assigned user
      if (lead.user) {
        setSelectedUserId(lead.user.id);
        setAssignedToName(lead.user.fullname);
      }
    }
  }, [lead]);

  const updateField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    // Clear error when user types
    if (errors[key]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[key];
        return newErrors;
      });
    }
  };

  const handleUserSelect = (user: User) => {
    setSelectedUserId(user.id);
    setAssignedToName(user.fullname);
    updateField("assignedTo", user.id);
  };

  const handleAssignedToChange = (value: string) => {
    setAssignedToName(value);
    setSelectedUserId("");
    updateField("assignedTo", "");
  };

  const validateForm = () => {
    const newErrors: Record<string, LeadFormErrorKey> = {};
    // Name, email, phone and company are the contact's own and read-only
    // here (BO request 2026-11-04), so they are not validated.
    if (!form.industry) newErrors.industry = "industry";
    if (!form.companySize) newErrors.companySize = "companySize";
    if (!form.officeLocation.trim()) newErrors.officeLocation = "officeLocation";
    if (!form.leadStatus) newErrors.leadStatus = "leadStatus";
    if (!form.leadSource) newErrors.leadSource = "leadSource";
    if (!form.assignedTo) newErrors.assignedTo = "assignedTo";
    if (!form.tag) newErrors.tag = "tag";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!lead) return;

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');

      // No contact fields: the lead's contact cannot be changed here, and the
      // API never stored name/email/phone/company on the lead anyway.
      const updateData: UpdateLeadData = {
        industry: form.industry,
        company_size: form.companySize.replace(/\s*-\s*/g, "-"),
        office_location: form.officeLocation,
        lead_status: form.leadStatus,
        lead_source: form.leadSource,
        // Sent as `null` when cleared so the column is actually emptied, and
        // omitted entirely while the picker has not loaded a value.
        ...(form.salesChannelId !== (lead.sales_channel_id ?? "")
          ? { sales_channel_id: form.salesChannelId || null }
          : {}),
        assigned_to: selectedUserId || "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        tag: form.tag,
        notes: form.notes,
      };

      // Validate required fields
      if (!updateData.industry || !updateData.company_size || !updateData.lead_status || !updateData.lead_source) {
        throw new Error(text.form.errors.required);
      }

      logger.info("Updating lead", { leadId: lead.id, updateData });

      await updateLead(token, lead.id, updateData);

      // Refresh the leads data and wait for it to complete
      await queryClient.refetchQueries({ queryKey: ["leads"] });

      // Close modal
      onOpenChange(false);

      logger.info("Lead updated successfully!", { leadId: lead.id });

      // Show success message
      notify.success(text.form.updated);
    } catch (error: any) {
      logger.error("Error updating lead", {
        leadId: lead.id,
        error: error.message,
        updateData: {
          contact_id: lead.contact?.id,
          industry: form.industry,
          company_size: form.companySize,
          office_location: form.officeLocation,
          lead_status: form.leadStatus,
          lead_source: form.leadSource,
          assigned_to: selectedUserId || "3fa85f64-5717-4562-b3fc-2c963f66afa6",
          tag: form.tag,
          notes: form.notes,
        }
      });

      // Show more specific error message
      const errorMessage = error.message === "UNAUTHORIZED"
        ? text.form.sessionExpired
        : formatText(text.form.updateFailed, { message: error.message });

      notify.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!lead) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="
          max-w-[820px] 
          w-full 
          px-10 py-8 
          rounded-3xl 
          bg-white
          border border-gray-200
        "
        >
          <div className="mt-2">
            <h2 className="text-2xl font-semibold text-[#5479EE]">
              {text.form.detailTitle}
            </h2>
          </div>

          <form className="mt-6 space-y-8" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

              {/* The lead's contact: read-only once the lead exists (BO request
                  2026-11-04). Edit the contact itself in Contacts. */}
              {(["name", "email", "phone_number", "company"] as const).map((key) => (
                <LockedContactField key={key} label={text.form.fields[key]} value={form[key] || "-"} />
              ))}

              {/* Industry */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">{text.form.fields.industry}</Label>
                <AppSelect
                  value={form.industry}
                  onChange={(e) => updateField("industry", e.target.value as string)}
                  error={!!errors.industry}
                  helperText={errorText("industry")}
                  height="48px"
                  rounded="8px"
                  options={industryOptions(text)}
                  placeholder={text.form.placeholders.industry}
                  isBgWhite
                />
              </div>

              {/* Company Size */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">{text.form.fields.companySize}</Label>
                <AppSelect
                  value={form.companySize}
                  onChange={(e) => updateField("companySize", e.target.value as string)}
                  error={!!errors.companySize}
                  helperText={errorText("companySize")}
                  height="48px"
                  rounded="8px"
                  options={companySizeOptions(text)}
                  placeholder={text.form.placeholders.companySize}
                  isBgWhite
                />
              </div>

              {/* Office Location */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">{text.form.fields.officeLocation}</Label>
                <AppInput
                  type="text"
                  placeholder={text.form.placeholders.officeLocation}
                  value={form.officeLocation}
                  onChange={(e) => updateField("officeLocation", e.target.value)}
                  error={!!errors.officeLocation}
                  helperText={errorText("officeLocation")}
                  isBgWhite
                  height="48px"
                  rounded="8px"
                />
              </div>

              {/* Lead Status */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">{text.form.fields.leadStatus}</Label>
                <CustomDealStageSelect
                  value={form.leadStatus}
                  onChange={(val) => updateField("leadStatus", val)}
                  data={statusOptions}
                  placeholder={text.form.placeholders.leadStatus}
                  className={errors.leadStatus ? 'border-red-500' : ''}
                />
                {errors.leadStatus && <p className="text-red-500 text-xs mt-1">{errorText("leadStatus")}</p>}
              </div>

              {/* Lead Source */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">{text.form.fields.leadSource}</Label>
                <AppSelect
                  value={form.leadSource}
                  onChange={(e) => updateField("leadSource", e.target.value as string)}
                  error={!!errors.leadSource}
                  helperText={errorText("leadSource")}
                  height="48px"
                  rounded="8px"
                  options={leadSourceOptions(text)}
                  placeholder={text.form.placeholders.leadSource}
                  isBgWhite
                />
              </div>

              {/* Sales channel (Phase 3, spec I6) - beside Lead Source, which
                  keeps its enum, its icons and its own column filter. */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">{text.form.fields.salesChannel}</Label>
                <AppSelect
                  value={form.salesChannelId}
                  onChange={(e) => updateField("salesChannelId", e.target.value as string)}
                  height="48px"
                  rounded="8px"
                  options={[
                    { value: "", label: text.form.channelNone },
                    ...(salesChannelPage?.items ?? []).map((channel) => ({
                      value: channel.id,
                      label: channel.name,
                    })),
                  ]}
                  placeholder={text.form.channelNone}
                  isBgWhite
                />
              </div>

              {/* Assigned To with Autocomplete */}
              <div className="space-y-2 relative">
                <Label className="text-sm font-medium text-gray-700">{text.form.fields.assignedTo}</Label>
                <LeadAssigneePicker
                  name={assignedToName}
                  onNameChange={handleAssignedToChange}
                  onSelect={handleUserSelect}
                  error={!!errors.assignedTo}
                  helperText={errorText("assignedTo")}
                />
              </div>
            </div>

            {/* Tag */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">{text.form.fields.tag}</Label>
              <CustomDealStageSelect
                value={form.tag}
                onChange={(val) => updateField("tag", val)}
                data={tagOptions}
                placeholder={text.form.placeholders.tag}
                className={errors.tag ? 'border-red-500' : ''}
              />
              {errors.tag && <p className="text-red-500 text-xs mt-1">{errorText("tag")}</p>}
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">{text.form.fields.notes}</Label>
              <AppTextarea
                placeholder={text.form.placeholders.notes}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                rows={4}
                rounded="8px"
                isBgWhite
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <AppButton
                type="button"
                variantStyle="outline"
                onClick={() => onOpenChange(false)}
                className="
                px-8 h-11 rounded-xl
                border-gray-300 text-gray-600
              "
              >
                {text.form.close}
              </AppButton>

              <AppButton
                type="submit"
                variantStyle="primary"
                isLoading={isSubmitting}
                className="
                px-8 h-11 rounded-xl
                bg-[#5479EE] hover:bg-[#3f58ce] 
                text-white
              "
              >
                {isSubmitting ? text.form.updating : text.form.update}
              </AppButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}