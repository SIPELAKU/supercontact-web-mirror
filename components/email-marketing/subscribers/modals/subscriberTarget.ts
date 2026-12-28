// components/email-marketing/subscribers/modals/subscriberTarget.ts
import type { CreateSubscriberData } from '@/lib/types/email-marketing';

// The API reads `mailing_list_ids` only with target "mailing_list", and refuses
// that target with no list (400). So the lists picked decide the target.
export function subscriberTarget(mailingListIds: string[]): CreateSubscriberData['target'] {
    return mailingListIds.length > 0 ? 'mailing_list' : 'subscriber';
}
