// Where a mailing list or a broadcast group opens, and who may open it (the
// permission of its menu). Used wherever a subscriber's lists or a recipient's
// groups are shown as links.

export const MAILING_LIST_PERMISSION = "mailing_lists";
export const mailingListHref = (id: string) => `/email-marketing/mailing-lists/${id}`;

export const GROUP_PERMISSION = "broadcast_groups";
export const groupHref = (id: string) => `/whatsapp-marketing/group-broadcasting/${id}`;
