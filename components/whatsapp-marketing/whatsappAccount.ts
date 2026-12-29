// components/whatsapp-marketing/whatsappAccount.ts
//
// Broadcasts and templates are sent through one of the company's WhatsApp
// accounts. Without one, the broadcast Create window and the Create Template
// page say so (NoWhatsAppAccountNotice) instead of leaving a dead form.

/** Where a WhatsApp account is connected. */
export const WHATSAPP_SETTINGS_HREF = "/settings/whatsapp";
/** The permission that page needs (lib/config/settingsNav.ts). */
export const WHATSAPP_SETUP_PERMISSION = "omnichannel:setup";

/**
 * Whether the company has no WhatsApp account: known only once the account
 * list has loaded without an error, so nothing flashes while it loads.
 */
export function hasNoWhatsAppAccount(query: { isPending: boolean; isError: boolean; data?: unknown[] }): boolean {
  return !query.isPending && !query.isError && (query.data?.length ?? 0) === 0;
}
