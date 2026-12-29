// components/omnichannel/smsChannel.ts
import type { OmnichannelContact } from "@/lib/types/omnichannel";

/**
 * Whether SMS is offered for a contact. The API only answers an SMS: starting
 * one with a contact is refused for SMS (400 "Conversation creation with
 * contact is unsupported for this channel"), and the SMS tab lists only
 * contacts with an SMS conversation. So, like website chat, SMS shows only for
 * a contact who already has one; a phone number alone counts as WhatsApp.
 */
export function hasSmsChat(contact: Pick<OmnichannelContact, "channel_types">): boolean {
    return contact.channel_types.includes("sms");
}
