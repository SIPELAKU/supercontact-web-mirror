// Type definitions for Email Marketing module

// Subscriber/Contact types
export interface Subscriber {
  id: string;
  name: string;
  email: string;
  phone_number: string;
  position: string;
  company: string;
  address: string;
  is_subscribed: boolean;
  custom_fields?: Record<string, string>;
  /**
   * Why campaigns skip this address (API 1.199.0+, list and detail only):
   * unsubscribed, complained or hard_bounced; null or absent when they don't.
   */
  suppression_reason?: string | null;
  /** The mailing lists it is in, sorted by name (API 1.200.0+, list and detail); [] for none. */
  mailing_lists?: { id: string; name: string }[];
  created_at: string;
  updated_at: string;
}

export interface CampaignSubscriber extends Subscriber {
  status: 'pending' | 'sent' | 'delivered' | 'opened' | 'clicked' | 'bounced' | 'dropped' | 'complained' | 'failed' | 'simulated';
  error_message: string | null;
}

/** The `sort_by` keys `GET /campaigns/{id}/subscribers` accepts; others fall back to its default order. */
export const CAMPAIGN_SUBSCRIBER_SORT_KEYS = [
  'name',
  'email',
  'phone_number',
  'company',
  'position',
  'address',
  'status',
  'created_at',
  'updated_at',
] as const;
export type CampaignSubscriberSortBy = (typeof CAMPAIGN_SUBSCRIBER_SORT_KEYS)[number];

/**
 * One request of a campaign's subscribers table, as a single object so a new
 * filter is one more field, not one more positional argument down the chain.
 * `status` is cumulative like the stats cards.
 */
export interface CampaignSubscribersQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: CampaignSubscriber['status'];
  sortBy?: CampaignSubscriberSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface SubscribersResponse {
  success: boolean;
  data: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
    contacts: Subscriber[];
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface CampaignSubscribersResponse {
  success: boolean;
  data: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
    contacts: CampaignSubscriber[];
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface CreateSubscriberData {
  target: 'subscriber' | 'mailing_list';
  type_request: 'manual' | 'from_contacts';
  new_contact?: {
    name: string;
    email: string;
    phone_number: string;
    position: string;
    company: string;
    address: string;
  };
  contact_ids?: string[];
  mailing_list_ids?: string[];
}

export interface CreateSubscriberResponse {
  success: boolean;
  data: {
    subscriber_count: number;
    subscribers: Subscriber[];
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface DeleteSubscriberResponse {
  success: boolean;
  data: {
    id: string;
    deleted: boolean;
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

// Mailing List types
export interface MailingList {
  id: string;
  name: string;
  subscriber_count: number;
  created_at: string;
  updated_at: string;
}

export interface MailingListsResponse {
  success: boolean;
  data: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
    mailing_lists: MailingList[];
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface MailingListDetailResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    subscriber_count: number;
    created_at: string;
    updated_at: string;
    subscribers: {
      total: number;
      page: number;
      limit: number;
      total_pages: number;
      contacts: Subscriber[];
    };
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface CreateMailingListData {
  name: string;
}

export interface UpdateMailingListData {
  name: string;
}

// Campaign types
export interface Campaign {
  id: string;
  user_fullname: string;
  subject: string;
  html_content: string;
  status: string;
  failure_reason?: string | null;
  total_target: number;
  recipient_source: string;
  mailing_list_ids?: string[];
  contact_ids?: string[];
  editor_type?: 'simple_editor' | 'visual_builder';
  mail_sender_id?: string;
  mail_server_id?: string;
  sent_at: string | null;
  stats: {
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
    bounced: number;
    dropped: number;
    complained: number;
    simulated: number;
    // Server-computed - see CampaignLogStats.bounce_rate/complaint_rate.
    // bounce_rate is measured against `sent`, complaint_rate against
    // `delivered` - deliberately different denominators, not a typo.
    bounce_rate: number;
    complaint_rate: number;
  };
  created_at: string;
  updated_at: string;
}

export interface CampaignsResponse {
  success: boolean;
  data: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
    campaigns: Campaign[];
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface CampaignDetailResponse {
  success: boolean;
  data: Campaign;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface CreateCampaignData {
  recipient_source?: 'mailing_list' | 'subscriber';
  editor_type: 'simple_editor' | 'visual_builder';
  subject: string;
  html_content?: string;
  action: 'send' | 'draft';
  contact_ids?: string[];
  mailing_list_ids?: string[];
  mail_sender_id?: string;
  mail_server_id?: string | null;
}

export interface UpdateCampaignData {
  recipient_source?: 'mailing_list' | 'subscriber';
  editor_type?: 'simple_editor' | 'visual_builder';
  subject?: string;
  html_content?: string;
  action: 'send' | 'draft' | 'stop';
  contact_ids?: string[];
  mailing_list_ids?: string[];
  mail_sender_id?: string;
  mail_server_id?: string | null;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
}

// Bulk Jobs types
// One background import job, the same shape for Subscribers, Contacts and
// Recipients (`GET /{subscribers|contacts|recipients}/bulk`).
export interface BulkJob {
  id: string;
  target: string;
  // `Uploading`: a Contact/Recipient file is still being sent in parts; nothing
  // is processed until the last part arrives.
  // `Waiting for Review`: an import paused at a row that conflicts with an
  // existing contact (API 1.165.0). It can be stopped or rolled back.
  status: 'Uploading' | 'Queued for Processing' | 'Processing' | 'Waiting for Review' | 'Completed' | 'Failed' | 'Stopped' | 'Rolled Back' | 'Queued for Rollback' | 'Rollback Processing';
  file_name: string;
  mailing_list_ids: string[];
  broadcast_group_ids?: string[];
  total_rows: number;
  processed_rows: number;
  created_rows: number;
  skipped_rows: number;
  failed_rows: number;
  // Existing contacts the import changed (API 1.165.0): blanks filled in
  // automatically, or a Replace/Update answer.
  updated_rows?: number;
  // The row a `Waiting for Review` job waits on (API 1.165.0); read it with
  // `readPendingDuplicate` (lib/utils/importDuplicate.ts).
  pending_duplicate?: Record<string, unknown> | null;
  // Shared by every part of one file (API 1.165.0).
  import_group_id?: string | null;
  // "Apply to all" was answered: later conflicts in the file take this.
  duplicate_policy?: "skip" | "replace" | null;
  error_summary: string | null;
  messages?: string[];
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BulkJobsResponse {
  success: boolean;
  data: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
    items: BulkJob[];
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}
