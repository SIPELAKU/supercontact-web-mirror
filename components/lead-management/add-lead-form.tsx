"use client";


import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useState, useCallback, useRef, useMemo } from "react";

import CustomDealStageSelect from "@/components/pipeline/SelectDealStage";
import { Contact, createLead, CreateLeadData, User } from "@/lib/api";
import { useContacts } from "@/lib/hooks/useContacts";
import { LeadAssigneePicker } from "./LeadAssigneePicker";
import { useQueryClient } from "@tanstack/react-query";
import { GrAdd } from "react-icons/gr";
import { useAuth } from "@/lib/context/AuthContext";
import { notify } from "@/lib/notifications";
import { Paper, createTheme, ThemeProvider, type Theme } from "@mui/material";
import { DARK_TOKENS } from "@/lib/constants/theme";
import { AppButton } from "../ui/app-button";
import { AppInput } from "../ui/app-input";
import { AppSelect } from "../ui/app-select";
import { AppAutocomplete } from "../ui/app-autocomplete";
import { AppTextarea } from "../ui/app-textarea";
import { Spinner } from "../ui/spinner";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import ContactPickerDialog from "./ContactPickerDialog";
import { LockedContactField } from "./LockedContactField";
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

// MUI Theme for consistent styling
const theme = createTheme({
  palette: {
    primary: {
      main: '#5479EE',
    },
  },
  components: {
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: '8px',
          height: '48px',
          backgroundColor: 'white',
        },
      },
    },
  },
});

// The form's theme in the app's current mode. This standalone light theme
// used to apply in dark mode too: white inputs with black text. Dark mode now
// takes the app's dark theme with the same input shape; light mode keeps the
// theme above exactly as it was.
const formTheme = (outer: Theme) =>
  outer.palette.mode === "dark"
    ? createTheme(outer, {
        components: {
          MuiOutlinedInput: {
            styleOverrides: {
              root: { borderRadius: "8px", height: "48px", backgroundColor: DARK_TOKENS.field },
            },
          },
        },
      })
    : theme;

interface LeadData {
  name: string;
  email: string;
  phone_number: string;
  company: string;
  industry: string;
  companySize: string;
  officeLocation: string;
  leadStatus: string;
  leadSource: string;
  /** Phase 3 (spec I6). "" = let the server derive it from `lead_source`. */
  salesChannelId: string;
  assignedTo: string;
  tag: string;
  notes: string;
}

interface AddLeadFormProps {
  onSave?: (data: LeadData) => void;
}

export default function AddLeadForm({ onSave }: AddLeadFormProps) {
  const { getToken } = useAuth();
  const { t } = useT();
  const text = t.leads;
  // Memoised: SelectDealStage re-reads its selection whenever `data` changes.
  const statusOptions = useMemo(() => leadStatusOptions(text), [text]);
  const tagOptions = useMemo(() => leadTagOptions(text), [text]);
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Message keys, not texts: an error on screen follows a language switch.
  const [errors, setErrors] = useState<Record<string, LeadFormErrorKey>>({});
  const errorText = (field: string) => (errors[field] ? text.form.errors[errors[field]] : undefined);
  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [assignedToName, setAssignedToName] = useState<string>("");
  const [contactSearch, setContactSearch] = useState("");
  const [showContactPicker, setShowContactPicker] = useState(false);
  const queryClient = useQueryClient();
  const { data: contactsResponse, isLoading: isLoadingContacts } = useContacts(contactSearch);
  // Four channels are seeded for EVERY company (spec A20), so this is never
  // an empty select.
  const { data: salesChannelPage } = useActiveSalesChannels();
  const salesChannelOptions = (salesChannelPage?.items ?? []).map((channel) => ({
    value: channel.id,
    label: channel.name,
  }));


  const [form, setForm] = useState<LeadData>({
    name: "",
    email: "",
    phone_number: "",
    company: "",
    industry: "Finance",
    companySize: "1-50 Employees",
    officeLocation: "",
    leadStatus: "",
    leadSource: "Web Form",
    salesChannelId: "",
    assignedTo: "",
    tag: "",
    notes: "",
  });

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

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleContactSearchChange = useCallback((event: any, value: string, reason: string) => {
    // Only update search when user is actually typing, not when a selection resets the input
    if (reason === 'input') {
      updateField("name", value);
      setSelectedContactId("");

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        setContactSearch(value);
      }, 300);
    }
  }, [updateField]);

  const handleContactSelect = (contact: Contact | null) => {
    if (!contact) {
      setSelectedContactId("");
      setForm((prev) => ({
        ...prev,
        name: "",
        email: "",
        phone_number: "",
        company: "",
      }));
      return;
    }

    setSelectedContactId(contact.id);
    setForm((prev) => ({
      ...prev,
      name: contact.name,
      email: contact.email,
      phone_number: (contact as any).phone_number || (contact as any).phone || "",
      company: contact.company,
    }));
  };

  const contacts = useMemo(() => {
    const rawContacts = contactsResponse?.data?.contacts || [];
    if (!contactSearch) return rawContacts;

    // Safety client-side filter in case backend returns extra results
    const query = contactSearch.toLowerCase();
    return rawContacts.filter(c =>
      (c.name || '').toLowerCase().includes(query) ||
      (c.email || '').toLowerCase().includes(query) ||
      (c.company || '').toLowerCase().includes(query)
    );
  }, [contactsResponse, contactSearch]);

  const MAX_DROPDOWN_ITEMS = 10;
  const hasMoreContacts = contacts.length > MAX_DROPDOWN_ITEMS;
  const displayContacts = contacts.slice(0, MAX_DROPDOWN_ITEMS);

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

  const reset = () => {
    setForm({
      name: "",
      email: "",
      phone_number: "",
      company: "",
      industry: "Finance",
      companySize: "1-50 Employees",
      officeLocation: "",
      leadStatus: "",
      leadSource: "Web Form",
      salesChannelId: "",
      assignedTo: "",
      tag: "",
      notes: "",
    });
    setSelectedContactId("");
    setSelectedUserId("");
    setAssignedToName("");
    setErrors({});
  };

  const validateForm = () => {
    const newErrors: Record<string, LeadFormErrorKey> = {};
    if (!selectedContactId) newErrors.name = "contact";
    // Email, phone and company are the contact's own, shown read-only and not
    // stored on the lead, so they are not required here (user decision
    // 2026-11-04): a contact without a phone can still become a lead.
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

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');

      // Create lead with all data in one request
      const leadData: CreateLeadData = {
        // The API takes the contact by id; validateForm requires one.
        contact_id: selectedContactId,

        // Lead specific fields
        industry: form.industry,
        company_size: form.companySize.replace(/\s*-\s*/g, "-"),
        office_location: form.officeLocation,
        lead_status: form.leadStatus,
        lead_source: form.leadSource,
        // Only when the user picked one: LeadService derives it from
        // `lead_source` on create otherwise, using the same map `comm02seed`
        // exports (spec B7).
        ...(form.salesChannelId ? { sales_channel_id: form.salesChannelId } : {}),
        assigned_to: selectedUserId || "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        tag: form.tag,
        notes: form.notes,
      };

      await createLead(token, leadData);

      // Refresh the leads data
      queryClient.invalidateQueries({ queryKey: ["leads"] });

      // Call the onSave callback if provided
      onSave?.(form);

      // Reset form and close modal
      reset();
      setOpen(false);

      console.log("Lead created successfully!");
      notify.success(text.form.created, {
        description: text.form.createdDescription,
      });
    } catch (error: any) {
      console.error("Error creating lead:", error);
      notify.error(text.form.createFailed, {
        description: error?.message
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setShowCloseConfirmation(true);
    } else {
      setOpen(isOpen);
    }
  };

  const handleConfirmClose = () => {
    setShowCloseConfirmation(false);
    reset();
    setOpen(false);
  };

  return (
    <>
      <AppButton
        data-tour="lead-add"
        variantStyle="primary"
        color="primary"
        onClick={() => setOpen(true)}
      >
        <GrAdd className="text-lg sm:mr-2" />
        <span className="hidden sm:inline">{text.add}</span>
      </AppButton>

      <Dialog open={open} onOpenChange={handleOpenChange}>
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
              {text.form.addTitle}
            </h2>
          </div>

          <form className="mt-6 space-y-8" onSubmit={handleSubmit}>
            <ThemeProvider theme={formTheme}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Name with Autocomplete */}
                <div className="space-y-2 relative">
                  <Label className="text-sm font-medium text-gray-700">{text.form.fields.name}</Label>
                  <AppAutocomplete<Contact, false, false, true>
                    freeSolo
                    isBgWhite
                    height="48px"
                    rounded="8px"
                    options={displayContacts}
                    filterOptions={(x) => x}
                    getOptionLabel={(option) => {
                      if (typeof option === 'string') return option;
                      return `${option.name}${option.company ? ` - ${option.company}` : ''}`;
                    }}
                    value={contacts.find(c => c.id === selectedContactId) || form.name}
                    onChange={(event, newValue) => {
                      if (typeof newValue === 'string') {
                        updateField("name", newValue);
                        setSelectedContactId("");
                      } else if (newValue) {
                        handleContactSelect(newValue);
                      } else {
                        handleContactSelect(null);
                      }
                    }}
                    loading={isLoadingContacts}
                    onInputChange={handleContactSearchChange}
                    renderOption={(props, option) => (
                      <li {...props} key={typeof option === 'string' ? option : option.id}>
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900">{typeof option === 'string' ? option : option.name}</span>
                          {typeof option !== 'string' && option.company && (
                            <span className="text-sm text-gray-500">{option.company}</span>
                          )}
                        </div>
                      </li>
                    )}
                    PaperComponent={({ children, ...paperProps }) => (
                      <Paper {...paperProps} sx={{ borderRadius: '8px', boxShadow: 3 }}>
                        {children}
                        {hasMoreContacts && (
                          <div
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setShowContactPicker(true);
                            }}
                            className="px-4 py-2.5 text-center text-sm font-semibold text-[#5479EE] cursor-pointer hover:bg-[#EEF2FF] border-t border-gray-200"
                          >
                            {formatText(text.form.showMore, { count: contacts.length - MAX_DROPDOWN_ITEMS })}
                          </div>
                        )}
                      </Paper>
                    )}
                    placeholder={text.form.placeholders.contact}
                    error={!!errors.name}
                    helperText={errorText("name") || text.form.contactHelper}
                  />
                </div>

                {/* Email, phone and company come from the picked contact and
                    are read-only (BO request 2026-11-04). */}
                {(["email", "phone_number", "company"] as const).map((key) => (
                  <LockedContactField
                    key={key}
                    label={text.form.fields[key]}
                    value={selectedContactId ? form[key] || "-" : ""}
                    placeholder={text.form.placeholders.selectContactFirst}
                  />
                ))}

                {/* Industry */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">{text.form.fields.industry}</Label>
                  <AppSelect
                    value={form.industry}
                    onChange={(e) => updateField("industry", e.target.value as string)}
                    error={!!errors.industry}
                    height="48px"
                    rounded="8px"
                    options={industryOptions(text)}
                    placeholder={text.form.placeholders.industry}
                    isBgWhite
                  />
                  {errors.industry && <p className="text-red-500 text-xs mt-1">{errorText("industry")}</p>}
                </div>

                {/* Company Size */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">{text.form.fields.companySize}</Label>
                  <AppSelect
                    value={form.companySize}
                    onChange={(e) => updateField("companySize", e.target.value as string)}
                    error={!!errors.companySize}
                    height="48px"
                    rounded="8px"
                    options={companySizeOptions(text)}
                    placeholder={text.form.placeholders.companySize}
                    isBgWhite
                  />
                  {errors.companySize && <p className="text-red-500 text-xs mt-1">{errorText("companySize")}</p>}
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
                    height="48px"
                    rounded="12px"
                    isBgWhite
                  />
                  {errors.officeLocation && <p className="text-red-500 text-xs mt-1">{errorText("officeLocation")}</p>}
                </div>

                {/* Lead Status */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">{text.form.fields.leadStatus}</Label>
                  <CustomDealStageSelect
                    value={form.leadStatus}
                    onChange={(val) => updateField("leadStatus", val)}
                    data={statusOptions}
                    placeholder={text.form.placeholders.leadStatus}
                    error={!!errors.leadStatus}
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
                    height="48px"
                    rounded="8px"
                    // The three REAL `LeadSource` members and nothing else.
                    // This list used to offer "Website", "Referral" and
                    // "Other", none of which the enum knows: picking any of
                    // the three 422'd on save (spec 0.28).
                    options={leadSourceOptions(text)}
                    placeholder={text.form.placeholders.leadSource}
                    isBgWhite
                  />
                  {errors.leadSource && <p className="text-red-500 text-xs mt-1">{errorText("leadSource")}</p>}
                </div>

                {/* Sales channel (Phase 3, spec I6). Beside Lead Source, not
                    instead of it: `lead_source` stays a readable enum with its
                    own icons and column filter, and the channel is the row a
                    price list can be assigned to. Left empty, the server
                    derives it from the source. */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">{text.form.fields.salesChannel}</Label>
                  <AppSelect
                    value={form.salesChannelId}
                    onChange={(e) => updateField("salesChannelId", e.target.value as string)}
                    height="48px"
                    rounded="8px"
                    options={[
                      { value: "", label: text.form.channelFollowSource },
                      ...salesChannelOptions,
                    ]}
                    placeholder={text.form.channelFollowSource}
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
                    helperText={errorText("assignedTo") || text.form.assigneeHelper}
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
                  error={!!errors.tag}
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
                  color="primary"
                  onClick={() => {
                    reset();
                    setOpen(false);
                  }}
                >
                  {text.form.cancel}
                </AppButton>

                <AppButton
                  type="submit"
                  isLoading={isSubmitting}
                  color="primary"
                  variantStyle="primary"
                >
                  {isSubmitting ? <Spinner /> : text.form.save}
                </AppButton>
              </div>
            </ThemeProvider>
          </form>
        </DialogContent>
      </Dialog>

      <ContactPickerDialog
        open={showContactPicker}
        onClose={() => setShowContactPicker(false)}
        onSelect={(contact) => {
          handleContactSelect(contact);
          setShowContactPicker(false);
        }}
        initialSearch={contactSearch}
      />

      <ConfirmationPopup
        isOpen={showCloseConfirmation}
        onClose={() => setShowCloseConfirmation(false)}
        onConfirm={handleConfirmClose}
        title={text.form.discard.title}
        description={text.form.discard.description}
        confirmText={text.form.discard.confirm}
        cancelText={text.form.discard.cancel}
        variant="discard"
      />
    </>
  );
}
