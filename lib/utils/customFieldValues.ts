// lib/utils/customFieldValues.ts
//
// Client-side twin of the API's `custom_field_validation.validate_values`
// (spec E4). The SERVER decides; this exists so a form can show the same
// refusal under the same control before the round trip, and so read-only
// surfaces format stored values consistently. The default messages are the
// server's, verbatim, so a value refused here reads the same as one refused
// there; a form passes them in the app's language (t.customFieldInput).

import type {
  CustomFieldDefinitionLike,
  CustomFieldEntityType,
} from "@/lib/types/CustomFieldDefinition";
import { buildEntityVisibilityValues, isFieldVisible } from "./customFieldVisibility";
import { formatText } from "./language";

export type CustomFieldValidationMode = "strict" | "permissive";

/** The server's sentences. `{label}` is the field's label. */
export const DEFAULT_CUSTOM_FIELD_MESSAGES = {
  unknown: "Unknown custom field(s): {fields}",
  required: "Custom field '{label}' is required",
  text: "'{label}' must be text",
  number: "'{label}' must be a number",
  boolean: "'{label}' must be a boolean",
  date: "'{label}' must be a date (YYYY-MM-DD)",
  option: "Invalid value for '{label}' - must be one of [{options}]",
  list: "'{label}' must be a list of options",
};

export type CustomFieldMessages = Record<keyof typeof DEFAULT_CUSTOM_FIELD_MESSAGES, string>;

export interface CustomFieldValueError {
  /** A field_key, or "custom_fields" for the unknown-keys error. */
  field: string;
  message: string;
}

export interface ValidateCustomFieldValuesOptions {
  entityType: CustomFieldEntityType;
  /** Built-in values (product_type/status, quotation_status) for visibility. */
  builtIns?: Record<string, unknown> | null;
  /**
   * STRICT (product, quotation, crm_company): unknown keys refused, required
   * enforced. PERMISSIVE (contact): unknown keys pass through, an unchanged
   * value is skipped entirely, required is not enforced.
   */
  mode?: CustomFieldValidationMode;
  enforceRequired?: boolean;
  /**
   * The values already stored on the row (the edit form's seed). PERMISSIVE:
   * a defined key whose value is unchanged is skipped. STRICT: a stored key
   * with no active definition (one that was deactivated - "Nonaktifkan"
   * keeps stored values) is NOT reported as unknown, mirroring the API's
   * merge-update rule; a defined key is still always re-judged.
   */
  storedValues?: Record<string, unknown> | null;
  /** The messages in another language; the server's sentences by default. */
  messages?: CustomFieldMessages;
}

export interface ValidateCustomFieldValuesResult {
  /** Values with numbers normalised (numeric strings -> numbers). */
  values: Record<string, unknown>;
  errors: CustomFieldValueError[];
}

/** `null`, `undefined`, `""` and `[]` all mean "not filled in". */
export function isBlankCustomValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => sameValue(v, b[i]));
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch {
      return false;
    }
  }
  return false;
}

/** Number as sent when numeric, else a parsed numeric string; `undefined` when invalid. */
function coerceNumber(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "string" && value.trim() !== "") {
    // Decimal('12.5') parses; "12,5" or "abc" does not.
    if (!/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(value.trim())) return undefined;
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

export function validateCustomFieldValues(
  definitions: CustomFieldDefinitionLike[],
  values: Record<string, unknown> | null | undefined,
  options: ValidateCustomFieldValuesOptions
): ValidateCustomFieldValuesResult {
  const mode = options.mode ?? "strict";
  const enforceRequired = options.enforceRequired ?? true;
  const messages = options.messages ?? DEFAULT_CUSTOM_FIELD_MESSAGES;
  const input: Record<string, unknown> = { ...(values ?? {}) };
  const out: Record<string, unknown> = { ...input };
  const errors: CustomFieldValueError[] = [];

  const active = definitions.filter((d) => d.is_active !== false);
  const known = new Set(active.map((d) => d.field_key));

  if (mode === "strict") {
    // A key the row already holds (its definition was deactivated) is not
    // unknown - there is no control to clear it and the server keeps it.
    const stored = options.storedValues ?? null;
    const unknown = Object.keys(input).filter(
      (key) => !known.has(key) && !(stored && Object.prototype.hasOwnProperty.call(stored, key))
    );
    if (unknown.length > 0) {
      errors.push({
        field: "custom_fields",
        message: formatText(messages.unknown, { fields: unknown.join(", ") }),
      });
    }
  }

  const visibilityValues = buildEntityVisibilityValues(options.entityType, options.builtIns, input);

  for (const def of active) {
    const key = def.field_key;
    const { label } = def;
    const present = Object.prototype.hasOwnProperty.call(input, key);
    const value = input[key];

    if (mode === "permissive") {
      // A defined key whose submitted value is what is already stored is not
      // re-checked (legacy values must keep saving untouched - spec A22).
      if (!present) continue;
      if (options.storedValues && sameValue(value, options.storedValues[key])) continue;
    }

    if (!isFieldVisible(def.visibility_condition ?? null, visibilityValues)) continue;

    if (isBlankCustomValue(value)) {
      if (enforceRequired && def.is_required) {
        errors.push({ field: key, message: formatText(messages.required, { label }) });
      }
      continue;
    }

    switch (def.field_type) {
      case "text":
        if (typeof value !== "string") errors.push({ field: key, message: formatText(messages.text, { label }) });
        break;
      case "number": {
        const num = typeof value === "boolean" ? undefined : coerceNumber(value);
        if (num === undefined) errors.push({ field: key, message: formatText(messages.number, { label }) });
        else out[key] = num;
        break;
      }
      case "boolean":
        if (typeof value !== "boolean") errors.push({ field: key, message: formatText(messages.boolean, { label }) });
        break;
      case "date":
        if (typeof value !== "string" || !isIsoDate(value)) {
          errors.push({ field: key, message: formatText(messages.date, { label }) });
        }
        break;
      case "select": {
        const options = def.select_options ?? [];
        if (Array.isArray(value) || typeof value === "object" || !options.includes(String(value))) {
          errors.push({
            field: key,
            message: formatText(messages.option, { label, options: options.join(", ") }),
          });
        }
        break;
      }
      case "multi_select": {
        const options = def.select_options ?? [];
        if (!Array.isArray(value) || value.some((v) => typeof v !== "string")) {
          errors.push({ field: key, message: formatText(messages.list, { label }) });
          break;
        }
        const list = value as string[];
        const unique = new Set(list).size === list.length;
        if (!unique || list.some((v) => !options.includes(v))) {
          errors.push({
            field: key,
            message: formatText(messages.option, { label, options: options.join(", ") }),
          });
        }
        break;
      }
      default:
        break;
    }
  }

  return { values: out, errors };
}

/** `{ field_key: message }` - the shape a form drops under its controls. */
export function customFieldErrorsByKey(errors: CustomFieldValueError[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const err of errors) {
    out[err.field] = out[err.field] ? `${out[err.field]}; ${err.message}` : err.message;
  }
  return out;
}

/**
 * The `custom_fields` of an update request (PUT of a contact, subscriber or
 * recipient). The API keeps every key it is not sent and removes a key sent as
 * `null` (API 1.196.2 and later), so a field the user removed goes as `null`;
 * removing them all sends each one as `null`, never `{}`. Undefined when there
 * is nothing to send: no field before and none now.
 */
export function customFieldsUpdate<T>(
  stored: Record<string, unknown> | null | undefined,
  current: Record<string, T>
): Record<string, T | null> | undefined {
  const update: Record<string, T | null> = { ...current };
  for (const key of Object.keys(stored ?? {})) {
    if (!Object.prototype.hasOwnProperty.call(current, key)) update[key] = null;
  }
  return Object.keys(update).length > 0 ? update : undefined;
}

export interface CustomFieldValueFormat {
  yes: string;
  no: string;
  /** Groups a number's digits, e.g. "id-ID". */
  locale: string;
}

/** Indonesian: what the quotation PDF (lib/quotation/templateContext.ts) prints. */
const DEFAULT_VALUE_FORMAT: CustomFieldValueFormat = { yes: "Ya", no: "Tidak", locale: "id-ID" };

/**
 * A stored value as a read-only surface prints it: boolean Ya/Tidak,
 * multi_select joined by ", ", numbers in id-ID, objects as JSON so a legacy
 * nested contact value renders instead of crashing React. Blank -> "-".
 * `format` writes the same in another language.
 */
export function formatCustomFieldValue(
  value: unknown,
  fieldType?: CustomFieldDefinitionLike["field_type"] | null,
  format: CustomFieldValueFormat = DEFAULT_VALUE_FORMAT
): string {
  if (isBlankCustomValue(value)) return "-";
  if (typeof value === "boolean") return value ? format.yes : format.no;
  if (typeof value === "number") return value.toLocaleString(format.locale);
  if (Array.isArray(value)) return value.map((v) => formatCustomFieldValue(v, null, format)).join(", ");
  if (typeof value === "string") {
    if (fieldType === "number") {
      const num = coerceNumber(value);
      if (num !== undefined) return num.toLocaleString(format.locale);
    }
    if (fieldType === "boolean") {
      if (value === "true") return format.yes;
      if (value === "false") return format.no;
    }
    return value;
  }
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}
