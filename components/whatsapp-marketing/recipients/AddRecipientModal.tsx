"use client";

import React, { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { notify } from "@/lib/notifications";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { handleError } from "@/lib/utils/errorHandler";
import { useCreateWaRecipient, useUpdateWaRecipient } from "@/lib/hooks/useWaRecipients";
import type { CreateWaRecipientData, UpdateWaRecipientData, WaRecipient, WaRecipientType } from "@/lib/types/whatsapp-marketing";
import { Box, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { IconUser, IconUsers } from '@tabler/icons-react';
import { AppAutocomplete } from '@/components/ui/app-autocomplete';
import { useContacts } from '@/lib/hooks/useContacts';
import { useGroupBroadcasts } from '@/lib/hooks/useGroupBroadcasts';
import { useT } from '@/lib/hooks/useT';
import { formatText } from '@/lib/utils/language';
import { en } from '@/lib/constants/i18n/en';

// Validation errors are kept as these keys and shown in the current language.
type FieldErrorKey = keyof typeof en.waRecipients.form.errors;


// ---------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------

interface InputProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isRequired?: boolean;
  error?: string;
}

const InputField: React.FC<InputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  isRequired = false,
  error,
}) => (
  <AppInput
    label={label}
    required={isRequired}
    type="text"
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    isBgWhite
    error={!!error}
    helperText={error}
  />
);

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface AddRecipientModalProps {
  open: boolean;
  recipientType: WaRecipientType;
  /** Saat diisi, modal berjalan dalam mode Edit */
  initialData?: WaRecipient;
  onClose: () => void;
  onSuccess: () => void;
  target?: 'recipient' | 'broadcast_group';
  broadcastGroupId?: string;
}

const EMPTY_FORM = {
  name: "",
  email: "",
  phone_number: "",
  position: "",
  company: "",
  address: "",
};

const AddRecipientModal: React.FC<AddRecipientModalProps> = ({
  open,
  recipientType,
  initialData,
  onClose,
  onSuccess,
  target = 'recipient',
  broadcastGroupId,
}) => {
  const isEdit = !!initialData;
  const text = useT().t.waRecipients.form;

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, FieldErrorKey | "">>({});
  const errorText = (field: string) => {
    const key = errors[field];
    return key ? text.errors[key] : undefined;
  };
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const [creationMode, setCreationMode] = useState<'manual' | 'from_contacts'>('manual');
  const [selectedContacts, setSelectedContacts] = useState<any[]>([]);
  const [contactSearchQuery, setContactSearchQuery] = useState('');
  const [selectedGroups, setSelectedGroups] = useState<any[]>([]);

  const { data: contactsData, isLoading: isLoadingContacts } = useContacts(contactSearchQuery, true);
  const contactOptions = contactsData?.data?.contacts || [];

  const { data: groupsData } = useGroupBroadcasts({ page: 1, limit: 100 });
  const groupOptions = groupsData?.data?.broadcast_groups || [];

  const createMutation = useCreateWaRecipient();
  const updateMutation = useUpdateWaRecipient();

  const isPending = createMutation.isPending || updateMutation.isPending;

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "unset";
    return () => { document.body.style.overflow = "unset"; };
  }, [open]);

  // Reset / pre-fill form whenever modal opens
  useEffect(() => {
    if (open) {
      setErrors({});
      setCreationMode('manual');
      setSelectedContacts([]);
      setSelectedGroups([]);
      setContactSearchQuery('');

      if (initialData) {
        setForm({
          name: initialData.name ?? "",
          email: initialData.email ?? "",
          phone_number: initialData.phone_number ?? "",
          position: initialData.position ?? "",
          company: initialData.company ?? "",
          address: initialData.address ?? "",
        });
      } else {
        setForm(EMPTY_FORM);
      }

      if (broadcastGroupId && groupOptions.length > 0) {
        const defaultGroup = groupOptions.find((g) => g.id === broadcastGroupId);
        if (defaultGroup) {
          setSelectedGroups([defaultGroup]);
        }
      }
    }
  }, [open, initialData, broadcastGroupId, groupOptions.length]);

  const set = (field: keyof typeof EMPTY_FORM) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((s) => ({ ...s, [field]: e.target.value }));

  const validate = () => {
    const errs: Record<string, FieldErrorKey> = {};

    if (creationMode === 'manual') {
      const hasIdentity =
        form.name.trim() || form.email.trim() || form.phone_number.trim();

      if (!hasIdentity) {
        errs.name = "identityRequired";
      }

      if (form.phone_number && /[a-zA-Z]/.test(form.phone_number)) {
        errs.phone_number = "noLetters";
      }

      if (form.position && form.position.length < 3) {
        errs.position = "min3";
      }

      if (form.company && form.company.length < 3) {
        errs.company = "min3";
      }

      if (form.address && form.address.length < 6) {
        errs.address = "min6";
      }
    } else {
      if (!isEdit && selectedContacts.length === 0) {
        errs.contacts = "contactsRequired";
      }
    }

    if (!isEdit && target === 'broadcast_group' && selectedGroups.length === 0) {
      errs.broadcastGroups = "groupsRequired";
    }

    return errs;
  };

  const handleClose = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    onClose();
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    // Build payload — omit empty strings (backend normalises to null)
    const fields = {
      ...(form.name.trim() && { name: form.name.trim() }),
      ...(form.email.trim() && { email: form.email.trim() }),
      ...(form.phone_number.trim() && { phone_number: form.phone_number.trim() }),
      ...(form.position.trim() && { position: form.position.trim() }),
      ...(form.company.trim() && { company: form.company.trim() }),
      ...(form.address.trim() && { address: form.address.trim() }),
    };

    const groupIdsToSend = selectedGroups.map(g => g.id);

    try {
      if (isEdit && initialData) {
        const updatePayload: UpdateWaRecipientData = {
          ...fields,
        };
        await updateMutation.mutateAsync({
          id: initialData.id,
          data: updatePayload,
        });
        notify.success(text.toasts.updated, {
          description: text.toasts.updatedDescription,
        });
      } else {
        if (creationMode === 'from_contacts') {
          const contactIds = selectedContacts.map(c => c.id);
          const createPayload: CreateWaRecipientData = {
            target: target,
            type_request: 'from_contacts',
            contact_ids: contactIds,
            ...(groupIdsToSend.length > 0 && { broadcast_group_ids: groupIdsToSend }),
          };
          await createMutation.mutateAsync(createPayload);
          notify.success(text.toasts.imported, { description: text.toasts.importedDescription });
        } else {
          const createPayload: CreateWaRecipientData = {
            target: target,
            type_request: "manual",
            new_contact: {
              ...fields,
            },
            ...(groupIdsToSend.length > 0 && { broadcast_group_ids: groupIdsToSend })
          };
          await createMutation.mutateAsync(createPayload);
          notify.success(text.toasts.added, {
            description: text.toasts.addedDescription,
          });
        }
      }
      onSuccess();
      handleClose();
    } catch (err: any) {
      const message = handleError(err, isEdit ? "Updating recipient" : "Adding recipient");
      notify.error(text.toasts.error, { description: message });
    }
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 bottom-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200 cursor-pointer"
        style={{ height: "100vh", width: "100vw" }}
        onClick={() => setShowCloseConfirmation(true)}
      >
        <div
          className="bg-white rounded-xl shadow-xl w-full max-w-[888px] max-h-[90vh] overflow-y-auto flex flex-col animate-in zoom-in-95 duration-200 cursor-default"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6">
            <h2 className="text-2xl font-bold text-[#5479EE]">
              {isEdit ? text.editTitle : text.addTitle}
            </h2>
            <p className="text-gray-600 text-md mt-1">
              {isEdit ? text.editSubtitle : text.addSubtitle}
            </p>

            <div className="mt-6 flex flex-col gap-4">
              {!isEdit && (
                <Box sx={{ textAlign: 'center', mb: 2 }}>
                  <ToggleButtonGroup
                    value={creationMode}
                    exclusive
                    onChange={(_, newMode) => {
                      if (newMode) setCreationMode(newMode);
                      setErrors({});
                      setSelectedContacts([]);
                      setForm(EMPTY_FORM);
                    }}
                    aria-label="creation mode"
                    sx={{ borderRadius: '8px', border: '1px solid #ccc' }}
                  >
                    <ToggleButton value="manual" aria-label="manual" sx={{ textTransform: 'none' }}>
                      <IconUser size="1rem" style={{ marginRight: 8 }} /> {text.manual}
                    </ToggleButton>
                    <ToggleButton value="from_contacts" aria-label="import" sx={{ textTransform: 'none' }}>
                      <IconUsers size="1rem" style={{ marginRight: 8 }} /> {text.fromContacts}
                    </ToggleButton>
                  </ToggleButtonGroup>
                </Box>
              )}

              {creationMode === 'manual' ? (
                <div className="flex flex-col md:flex-row gap-4">
                  {/* Left column */}
                  <div className="w-full md:w-1/2 flex flex-col gap-4">
                    <InputField
                      label={text.fields.name}
                      value={form.name}
                      onChange={set("name")}
                      placeholder={text.placeholders.name}
                      error={errorText("name")}
                    />
                    <InputField
                      label={text.fields.email}
                      value={form.email}
                      onChange={set("email")}
                      placeholder={text.placeholders.email}
                      error={errorText("email")}
                    />
                    <InputField
                      label={text.fields.company}
                      value={form.company}
                      onChange={set("company")}
                      placeholder={text.placeholders.company}
                      error={errorText("company")}
                    />
                  </div>

                  {/* Right column */}
                  <div className="w-full md:w-1/2 flex flex-col gap-4">
                    <InputField
                      label={text.fields.phone}
                      value={form.phone_number}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (/^[^a-zA-Z]*$/.test(val)) {
                          setForm((s) => ({ ...s, phone_number: val }));
                          setErrors((p) => ({ ...p, phone_number: "" }));
                        }
                      }}
                      placeholder={text.placeholders.phone}
                      error={errorText("phone_number")}
                    />
                    <InputField
                      label={text.fields.position}
                      value={form.position}
                      onChange={set("position")}
                      placeholder={text.placeholders.position}
                      error={errorText("position")}
                    />
                    <InputField
                      label={text.fields.address}
                      value={form.address}
                      onChange={set("address")}
                      placeholder={text.placeholders.address}
                      error={errorText("address")}
                    />
                  </div>
                </div>
              ) : (
                <AppAutocomplete
                  multiple
                  isBgWhite
                  options={contactOptions}
                  loading={isLoadingContacts}
                  getOptionLabel={(option) =>
                    formatText(text.contactOption, {
                      name: option.name || text.noName,
                      phone: option.phone_number || text.noPhone,
                    })
                  }
                  value={selectedContacts}
                  onChange={(_, newValue) => setSelectedContacts(newValue)}
                  onInputChange={(_, newInputValue) => {
                    setContactSearchQuery(newInputValue);
                  }}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  label={text.selectContacts}
                  placeholder={text.searchContacts}
                  error={Boolean(errors.contacts)}
                  helperText={errorText("contacts")}
                />
              )}

              {!isEdit && (
                <div className="mt-2">
                  <AppAutocomplete
                    multiple
                    isBgWhite
                    options={groupOptions}
                    getOptionLabel={(option) => option.name}
                    value={selectedGroups}
                    onChange={(_, newValue) => setSelectedGroups(newValue)}
                    isOptionEqualToValue={(option, value) => option.id === value.id}
                    label={target === 'broadcast_group' ? text.groupRequired : text.groupOptional}
                    placeholder={text.searchGroups}
                    error={Boolean(errors.broadcastGroups)}
                    helperText={errorText("broadcastGroups")}
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 mt-8 font-medium">
              <AppButton onClick={handleClose} variantStyle="outline" color="primary">
                {text.cancel}
              </AppButton>
              <AppButton onClick={handleSubmit} disabled={isPending}>
                {isPending ? (
                  <Loader2 className="animate-spin" />
                ) : isEdit ? (
                  text.saveChanges
                ) : (
                  text.save
                )}
              </AppButton>
            </div>
          </div>
        </div>
      </div>

      <ConfirmationPopup
        isOpen={showCloseConfirmation}
        onClose={() => setShowCloseConfirmation(false)}
        onConfirm={() => {
          setShowCloseConfirmation(false);
          handleClose();
        }}
        title={text.discard.title}
        description={text.discard.description}
        confirmText={text.discard.confirm}
        cancelText={text.discard.cancel}
        variant="discard"
      />
    </>
  );
};

export default AddRecipientModal;
