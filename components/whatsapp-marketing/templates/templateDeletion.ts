// components/whatsapp-marketing/templates/templateDeletion.ts
//
// Which templates the list lets you delete. An Approved template is live on
// WhatsApp and may be used by broadcasts, so it cannot be deleted from here.

import type { BroadcastTemplate } from '@/lib/types/whatsapp-marketing';
import { en } from '@/lib/constants/i18n/en';
import { pluralText } from '@/lib/utils/language';

type WithApproval = Pick<BroadcastTemplate, 'whatsapp_approval_status'>;


export const isDeletableTemplate = (template: WithApproval) =>
  template.whatsapp_approval_status !== 'Approved';

/** Why a bulk delete of `rows` is blocked, or null when it is not. `forms` is
 *  the sentence in the user's language (English by default). */
export function bulkDeleteBlockReason(
  rows: WithApproval[],
  forms: { one: string; other: string } = en.waTemplates.bulkDeleteBlocked,
  locale?: string,
): string | null {
  const approved = rows.filter((row) => !isDeletableTemplate(row)).length;
  if (approved === 0) return null;
  return pluralText(forms, approved, locale);
}
