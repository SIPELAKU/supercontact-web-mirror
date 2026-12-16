/** Which of the installer's modules change how the system BEHAVES, and the
 *  modules' names. The distinction matters: behaviour modules land switched off
 *  and the wizard has to say so, or a tenant walks away thinking their SLA is
 *  running when it is not. */

import { valueLabel } from "@/lib/utils/language";

/** Installed switched OFF / as draft, because turning them on retroactively
 *  affects tickets and conversations that are already open.
 *
 *  Deliberately without `price_lists` (Phase 2): the seeded lists arrive
 *  `status='active'`, merely unassigned and with no product prices on the
 *  default one, so the amber "off" chip would tell the tenant something untrue.
 *  The server keeps `price_lists` in its own BEHAVIOR_MODULES for INSTALL
 *  ORDERING only - the two sets are not the same concept. And without
 *  `customer_types` (Phase 3): the seeded types arrive `status='active'` and no
 *  contact carries one on a fresh tenant, so the install is inert in substance
 *  without being switched off (spec A22). */
export const BEHAVIOUR_MODULES = new Set([
    "business_hours",
    "conversation_queues",
    "ticket_sla_policies",
    "conversation_sla_policies",
    "ticket_automation_rules",
    "qa_scorecards",
    "widget_quick_actions",
    "flows",
    "pipeline_stages",
]);

/** A module's name from the dictionary (`quickSetup.modules`); a key the API
 *  adds later shows in words. */
export function moduleLabel(key: string, labels: Record<string, string>): string {
    const label = valueLabel(labels, key);
    return label === key ? key.replace(/_/g, " ") : label;
}
