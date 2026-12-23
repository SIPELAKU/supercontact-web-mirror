// components/smart-capture/magnetRules.ts
//
// What the API allows for a lead magnet, and the texts that follow from it.
// Agreed with BE on 23 Dec 2026 (doc "bug fixing/TASK_2026_12_22_BE_smart_capture_bugs.md").

import type { Dictionary } from "@/lib/constants/i18n";
import type { SmartCaptureStatus } from "@/lib/models/types";
import { formatText, pluralText } from "@/lib/utils/language";

/** What `PATCH /smart-captures/status` accepts, in the order the status window offers it. */
export const SETTABLE_STATUSES = ["Active", "Inactive"] as const satisfies readonly SmartCaptureStatus[];
export type SettableStatus = (typeof SETTABLE_STATUSES)[number];

/** Only a Draft's content can change. The API refuses the rest, Inactive too: it can be activated again. */
export const canEditContent = (status: SmartCaptureStatus) => status === "Draft";

type ListText = Dictionary["smartCapture"]["list"];

/**
 * The question before deleting magnets. Deleting a magnet deletes all its
 * leads too, and the link of an active one stops working.
 */
export function deleteDescription(text: ListText, statuses: readonly SmartCaptureStatus[], locale?: string): string {
  const active = statuses.filter((status) => status === "Active").length;
  return [
    formatText(text.deleteQuestion, { count: statuses.length }),
    pluralText(text.deleteLeads, statuses.length, locale),
    active > 0 ? pluralText(text.deleteActiveLinks, active, locale) : "",
  ]
    .filter(Boolean)
    .join(" ");
}

type PhoneErrorText = Dictionary["smartCapture"]["submissions"]["phoneErrors"];

/**
 * Why a lead's phone number is not valid. The API sends a code (`phone_error`)
 * and the web writes the sentence; a code it does not know yet reads as "not valid".
 */
export function phoneErrorText(text: PhoneErrorText, code: string | null | undefined): string {
  if (!code) return "";
  return Object.prototype.hasOwnProperty.call(text, code) ? text[code as keyof PhoneErrorText] : text.invalid;
}
