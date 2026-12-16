// lib/constants/custom-field-entities.ts
//
// The four entities the generic custom-field table serves, and the built-in
// names a visibility clause may reference per entity. Their labels are in the
// dictionary (`catalogSettings.customFields`), by value. Mirrors the API's
// BUILTIN_CONDITION_FIELDS_BY_ENTITY exactly - a clause naming anything else
// is refused server-side with a 400.

import type { CustomFieldEntityType, CustomFieldType } from "@/lib/types/CustomFieldDefinition";

export const CUSTOM_FIELD_ENTITY_TYPES: CustomFieldEntityType[] = ["product", "contact", "crm_company", "quotation"];

/** The columns a clause may reference next to the custom fields. */
export type BuiltinConditionName = "product_type" | "status" | "quotation_status" | "customer_type_id" | "region_id";

export interface BuiltinConditionField {
  value: BuiltinConditionName;
  /** Known value set, so the clause builder can offer a picker instead of free text. */
  options: string[];
}

export const BUILTIN_CONDITION_FIELDS_BY_ENTITY: Record<CustomFieldEntityType, BuiltinConditionField[]> = {
  product: [
    {
      value: "product_type",
      options: ["goods", "service", "subscription", "bundle", "digital"],
    },
    { value: "status", options: ["active", "archived"] },
  ],
  quotation: [
    {
      value: "quotation_status",
      options: ["draft", "pending_approval", "sent", "accepted", "rejected", "expired"],
    },
  ],
  // Phase 3: the two commercial reference columns. Mirrors the API's
  // BUILTIN_CONDITION_FIELDS_BY_ENTITY (spec E10) - this is the list a tenant
  // `field_key` may NOT shadow, so a custom "region_id" is refused rather than
  // quietly shadowing the real column. The value sets are per-tenant uuids, so
  // there is no closed option list to offer; a clause on them is free text.
  contact: [
    { value: "customer_type_id", options: [] },
    { value: "region_id", options: [] },
  ],
  crm_company: [
    { value: "customer_type_id", options: [] },
    { value: "region_id", options: [] },
  ],
};

/** Just the reserved names for an entity - what a field_key may NOT shadow. */
export function builtinNamesFor(entityType: CustomFieldEntityType): string[] {
  return (BUILTIN_CONDITION_FIELDS_BY_ENTITY[entityType] ?? []).map((f) => f.value);
}

export const FIELD_TYPES: CustomFieldType[] = ["text", "number", "date", "boolean", "select", "multi_select"];

/** Same rule as the API: a lower-case slug, letter first, at most 60 chars. */
export const FIELD_KEY_PATTERN = /^[a-z][a-z0-9_]{0,59}$/;

export const MAX_ACTIVE_DEFINITIONS_PER_ENTITY = 100;

/** Types whose definition carries `select_options`. */
export function usesOptions(fieldType: CustomFieldType): boolean {
  return fieldType === "select" || fieldType === "multi_select";
}
