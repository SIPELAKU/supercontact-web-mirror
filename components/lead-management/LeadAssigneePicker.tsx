"use client";

import { useState } from "react";
import { AppInput } from "@/components/ui/app-input";
import { User } from "@/lib/api";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useUsers } from "@/lib/hooks/useUsers";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

/** How many people the dropdown lists, before and while typing. */
const LIST_SIZE = 5;

/**
 * Assigned To of a lead (Create Lead and Lead detail). Focusing the field
 * lists the first people right away, without typing; typing searches the API,
 * so everyone in the company can be found, not only the first page.
 * `lead_assignee`: Admin / Manager get every member, other roles only
 * themselves.
 *
 * The parent owns the text (`name`) because it fills it with the current
 * assignee and clears it on reset. Typing clears the selection
 * (`onNameChange`); picking a row selects (`onSelect`).
 */
export function LeadAssigneePicker({
  name,
  onNameChange,
  onSelect,
  error,
  helperText,
}: {
  name: string;
  onNameChange: (text: string) => void;
  onSelect: (user: User) => void;
  error?: boolean;
  helperText?: string;
}) {
  const { t } = useT();
  const text = t.leads.assignee;
  const [open, setOpen] = useState(false);
  // What was typed since the field got focus. The current assignee's name in
  // the field is not a search: focusing it still lists everyone.
  const [query, setQuery] = useState("");
  const debounced = useDebounce(query.trim(), 300);
  const { data, isLoading, error: loadError } = useUsers(
    1, LIST_SIZE, debounced || undefined, undefined, undefined, "lead_assignee"
  );
  const users = data?.data?.users ?? [];

  return (
    <>
      <AppInput
        type="text"
        placeholder={text.placeholder}
        value={name}
        onChange={(e) => {
          setQuery(e.target.value);
          onNameChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => {
          setQuery("");
          setOpen(true);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        error={error}
        helperText={helperText}
        isBgWhite
        height="48px"
        rounded="8px"
        autoComplete="off"
      />
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {isLoading ? (
            <div className="px-4 py-3 text-gray-500 text-center">{text.loading}</div>
          ) : loadError ? (
            <div className="px-4 py-3 text-red-500 text-center">
              {formatText(text.loadFailed, { message: loadError.message })}
            </div>
          ) : users.length > 0 ? (
            users.map((user) => (
              <div
                key={user.id}
                // mousedown + preventDefault keeps the input from blurring
                // first: the blur re-validates the form, the layout shifts,
                // and a plain click misses.
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(user);
                  setOpen(false);
                }}
                className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
              >
                <div className="font-medium text-gray-900">{user.fullname}</div>
                <div className="text-sm text-gray-500">{user.email}</div>
                <div className="text-sm text-gray-500 capitalize">{user.position}</div>
              </div>
            ))
          ) : (
            <div className="px-4 py-3 text-gray-500 text-center">{text.empty}</div>
          )}
        </div>
      )}
    </>
  );
}
