"use client";

import React, { useState, useEffect } from "react";
import { ContactReq } from "@/lib/models/types";
import { useAuth } from "@/lib/context/AuthContext";
import router from "next/router";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { notify } from "@/lib/notifications";

import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { handleError } from "@/lib/utils/errorHandler";
import ContactCommercialFields, {
  type ContactCommercialValues,
} from "@/components/contact/ContactCommercialFields";
import { useCreateContact, contactSavedToast } from "@/lib/hooks/useCreateContact";
import { DuplicateContactDialog } from "@/components/contact/modal/DuplicateContactDialog";
import { useT } from "@/lib/hooks/useT";

interface InputProps {
  label: string;
  placeholder: string;
  value: string | null;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isRequired: boolean;
  error?: string;
}

const InputField: React.FC<InputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  isRequired,
  error,
}) => {
  return (
    <AppInput
      label={label}
      required={isRequired}
      type="text"
      value={value ?? ""}
      onChange={onChange}
      placeholder={placeholder}
      isBgWhite
      error={!!error}
      helperText={error}
    />
  );
};

interface AddContactModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const EMPTY_COMMERCIAL: ContactCommercialValues = {
  customer_type_id: "",
  region_id: "",
  crm_company_id: "",
};

const AddContactModal: React.FC<AddContactModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const { t } = useT();
  const text = t.contacts.form;
  const [isLoading, setIsLoading] = useState(false);
  const { getToken } = useAuth();
  const [local, setLocal] = useState<ContactReq>({
    name: "",
    phone_number: "",
    email: "",
    company: "",
    position: "",
    address: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Phase 3 reference columns (spec I6). This modal is a separate hand-rolled
  // form with a raw fetch and no custom-field support, so the controls are
  // added here independently of EditContactModal - both render the same shared
  // component so the two cannot drift.
  const [commercial, setCommercial] = useState<ContactCommercialValues>(EMPTY_COMMERCIAL);
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

  // BE-1.3: a merge into an existing contact is not a new contact, so it gets
  // its own toast.
  const createFlow = useCreateContact((result) => {
    onSuccess();
    onClose();
    const toast = contactSavedToast(result.kind, t.contacts.duplicate);
    notify.success(toast.title, { description: toast.description });
  });

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [open]);

  const handleClose = () => {
    onClose();
    setLocal({
      name: "",
      phone_number: "",
      email: "",
      company: "",
      position: "",
      address: "",
    });
    setCommercial(EMPTY_COMMERCIAL);
    setErrors({});
  };

  // Selalu reset form saat modal terbuka
  useEffect(() => {
    if (open) {
      setLocal({
        name: "",
        phone_number: "",
        email: "",
        company: "",
        position: "",
        address: "",
      });
      setCommercial(EMPTY_COMMERCIAL);
      setErrors({});
    }
  }, [open]);

  const validateFields = (data: ContactReq) => {
    const newErrors: Record<string, string> = {};
    const errorText = text.errors;

    // Name validation
    if (!data.name) {
      newErrors.name = errorText.required;
    } else if (data.name.length < 3) {
      newErrors.name = errorText.min3;
    }

    // Optional fields validation
    if (data.phone_number) {
      // Allow numbers and symbols, but not letters
      const phoneRegex = /^[^a-zA-Z]+$/;
      if (!phoneRegex.test(data.phone_number)) {
        newErrors.phone_number = errorText.noLetters;
      }
    }

    if (data.position && data.position.length < 3) {
      newErrors.position = errorText.min3;
    }

    if (data.company && data.company.length < 3) {
      newErrors.company = errorText.min3;
    }

    if (data.address && data.address.length < 6) {
      newErrors.address = errorText.min6;
    }

    return newErrors;
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setErrors({});
    const token = await getToken();
    if (!token) {
      notify.error(text.tokenMissing, {
        description: text.loginAgain,
      });
      router.push("/login");
      return;
    }
    // Validasi data
    const validationErrors = validateFields(local);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }

    const payload: ContactReq = {
      ...local,
      company: local.company?.trim() === "" ? null : local.company,
      address: local.address?.trim() === "" ? null : local.address,
      // Only sent when picked. On CREATE there is nothing to clear, so an
      // omitted key is the honest representation of "not set" - and it keeps
      // the body identical to today's for a tenant that configures none of
      // this.
      customer_type_id: commercial.customer_type_id || undefined,
      region_id: commercial.region_id || undefined,
      crm_company_id: commercial.crm_company_id || undefined,
    };

    try {
      // A saved or merged contact goes to onContactSaved; a duplicate opens
      // DuplicateContactDialog and keeps this form open behind it.
      const result = await createFlow.submit({ ...payload });

      if (result.kind === "error") {
        const details = Array.isArray(result.details)
          ? result.details
              .map((e: any) => {
                const labels: Record<string, string> = t.contacts.fieldLabels;
                const label = Object.prototype.hasOwnProperty.call(labels, e.field) ? labels[e.field] : e.field;
                return `• ${label}: ${e.message}`;
              })
              .join("\n")
          : "";

        notify.error(text.error, {
          description: details || result.message,
        });
      }
    } catch (err) {
      const message = handleError(err, "Adding contact")
      notify.error(text.error, {
        description: message,
      });
    }
    setIsLoading(false);
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 bottom-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200 cursor-pointer"
        style={{ height: '100vh', width: '100vw' }}
        onClick={() => setShowCloseConfirmation(true)}
      >
        <div
          className="bg-white rounded-xl shadow-xl w-full max-w-[888px] max-h-[90vh] overflow-y-auto flex flex-col animate-in zoom-in-95 duration-200 cursor-default"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6">
            <h2 className="text-2xl font-bold text-[#5479EE]">{text.addTitle}</h2>
            <p className="text-gray-600 text-md mt-1">
              {text.addSubtitle}
            </p>

            <div className="mt-6 flex flex-col md:flex-row gap-4">
              <div className="w-full md:w-1/2 flex flex-col gap-4">
                <InputField
                  isRequired
                  label={text.name}
                  value={local.name}
                  onChange={(e) =>
                    setLocal((s) => ({ ...s, name: e.target.value }))
                  }
                  placeholder={text.namePlaceholder}
                  error={errors.name}
                />

                <InputField
                  label={text.email}
                  isRequired={false}
                  value={local.email}
                  onChange={(e) =>
                    setLocal((s) => ({ ...s, email: e.target.value }))
                  }
                  placeholder={text.emailPlaceholder}
                  error={errors.email}
                />

                <InputField
                  isRequired={false}
                  label={text.company}
                  value={local.company}
                  onChange={(e) =>
                    setLocal((s) => ({ ...s, company: e.target.value }))
                  }
                  placeholder={text.companyPlaceholder}
                  error={errors.company}
                />
              </div>

              <div className="w-full md:w-1/2 flex flex-col gap-4">
                <InputField
                  isRequired={false}
                  label={text.phone}
                  value={local.phone_number}
                  onChange={(e) => {
                    const val = e.target.value;
                    // Allow numbers and symbols, but not letters
                    if (/^[^a-zA-Z]*$/.test(val)) {
                      setLocal((s) => ({ ...s, phone_number: val }));
                      setErrors((prev) => ({ ...prev, phone_number: "" }));
                    }
                  }}
                  placeholder={text.phonePlaceholder}
                  error={errors.phone_number}
                />

                <InputField
                  isRequired={false}
                  label={text.position}
                  value={local.position}
                  onChange={(e) =>
                    setLocal((s) => ({ ...s, position: e.target.value }))
                  }
                  placeholder={text.positionPlaceholder}
                  error={errors.position}
                />
                <InputField
                  isRequired={false}
                  label={text.address}
                  value={local.address}
                  onChange={(e) =>
                    setLocal((s) => ({ ...s, address: e.target.value }))
                  }
                  placeholder={text.addressPlaceholder}
                  error={errors.address}
                />
              </div>
            </div>

            <ContactCommercialFields
              values={commercial}
              onChange={(patch) => setCommercial((prev) => ({ ...prev, ...patch }))}
              errors={errors}
              disabled={isLoading}
              enabled={open}
            />

            <div className="flex justify-end gap-3 mt-8 font-medium">
              <AppButton onClick={handleClose} variantStyle="outline" color="primary">
                {text.cancel}
              </AppButton>

              <AppButton onClick={handleSubmit} disabled={isLoading} isLoading={isLoading}>
                {text.save}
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
        title={text.discardTitle}
        description={text.discardAddDescription}
        confirmText={text.discard}
        cancelText={text.cancel}
        variant="discard"
      />

      <DuplicateContactDialog
        duplicate={createFlow.duplicate}
        isResolving={createFlow.isResolving}
        onCancel={createFlow.cancelDuplicate}
        onResolve={createFlow.resolve}
      />
    </>
  );
};

export default AddContactModal;
