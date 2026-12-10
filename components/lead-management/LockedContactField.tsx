"use client";

import { Label } from "@/components/ui/label";
import { AppInput } from "@/components/ui/app-input";
import { useT } from "@/lib/hooks/useT";

// A contact field shown read-only on the lead forms (BO request 2026-11-04).
// The API stores none of them on the lead: POST/PUT /leads take only
// `contact_id`, so an edit here was silently dropped. Same look as the deal
// form's LockedField. The labels come from `t.leads.form.fields`.
export const LockedContactField = ({
  label,
  value,
  placeholder,
  helperText,
}: {
  label: string;
  value: string;
  placeholder?: string;
  helperText?: string;
}) => {
  const { t } = useT();
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium text-gray-700">{label}</Label>
      <AppInput
        disabled
        readOnly
        value={value}
        placeholder={placeholder}
        helperText={helperText ?? t.leads.form.lockedHelper}
        isBgWhite
        height="48px"
        rounded="8px"
      />
    </div>
  );
};
