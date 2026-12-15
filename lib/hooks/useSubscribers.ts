import {
  bulkDeleteSubscribers,
  createSubscriber,
  deleteAllSubscribers,

  deleteSubscriber,
  fetchSubscribers,
  updateSubscriber,
  duplicateSubscribers,
} from '@/lib/api';
import type {
  CreateSubscriberData,
  CreateSubscriberResponse,
  DeleteSubscriberResponse,
  SubscribersResponse
} from '@/lib/types/email-marketing';
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import Cookies from 'js-cookie';
import { UpdateSubscriberData } from '@/lib/api/email-marketing/subscribers';
import { markListsStale } from './useListRefresh';

/** Query key of one batch of the subscribers list. */
export const subscribersKey = (
  page: number,
  limit: number,
  search?: string,
  sortBy?: string,
  sortOrder?: 'asc' | 'desc'
) => ['subscribers', page, limit, search, sortBy, sortOrder] as const;

// Writes below mark the lists stale only. The page that shows the list
// refreshes it itself with useListRefresh (SubscribersClient,
// MailingListDetailClient): a plain refetch of a lazy SuperTable drops an
// edit, because the batch keeps the same rows (see useListRefresh). A stale
// list on any other screen refetches the next time it is shown.
function markSubscriberListsStale(queryClient: QueryClient) {
  markListsStale(queryClient, ['subscribers']);
  markListsStale(queryClient, ['mailing-lists']);
  markListsStale(queryClient, ['mailing-list']);
}

export function useSubscribers(
  page: number = 1,
  limit: number = 10,
  search?: string,
  sortBy?: string,
  sortOrder?: 'asc' | 'desc'
) {
  return useQuery<SubscribersResponse>({
    queryKey: subscribersKey(page, limit, search, sortBy, sortOrder),
    queryFn: () => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return fetchSubscribers(token, page, limit, search, sortBy, sortOrder);
    },
    // Without this the table dropped to a skeleton on every keystroke, page
    // change and sort - the single biggest source of the "kaku" feel. Keeping
    // the previous rows visible turns those into a progress bar over live data.
    placeholderData: keepPreviousData,
  });
}

export function useCreateSubscriber() {
  const queryClient = useQueryClient();

  return useMutation<CreateSubscriberResponse, Error, CreateSubscriberData>({
    mutationFn: (data: CreateSubscriberData) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return createSubscriber(token, data);
    },
    onSuccess: () => {
      markSubscriberListsStale(queryClient);
    },
  });
}

export function useDeleteSubscriber() {
  const queryClient = useQueryClient();

  return useMutation<DeleteSubscriberResponse, Error, string>({
    mutationFn: (subscriberId: string) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return deleteSubscriber(token, subscriberId);
    },
    onSuccess: () => {
      markSubscriberListsStale(queryClient);
    },
  });
}

export function useBulkDeleteSubscribers() {
  const queryClient = useQueryClient();

  return useMutation<DeleteSubscriberResponse, Error, string[]>({
    mutationFn: (contactIds: string[]) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return bulkDeleteSubscribers(token, contactIds);
    },
    onSuccess: () => {
      markSubscriberListsStale(queryClient);
    },
  });
}

export function useDeleteAllSubscribers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');

      return deleteAllSubscribers(token);
    },
    onSuccess: () => {
      markSubscriberListsStale(queryClient);
    },
  });
}

export function useUpdateSubscriber() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ subscriberId, data }: { subscriberId: string; data: UpdateSubscriberData }) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return updateSubscriber(token, subscriberId, data);
    },
    onSuccess: () => {
      markSubscriberListsStale(queryClient);
    },
  });
}

export function useDuplicateSubscribers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      target: 'subscriber' | 'mailing_list';
      contact_ids: string[];
      mailing_list_ids?: string[];
    }) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return duplicateSubscribers(token, data);
    },
    onSuccess: () => {
      markSubscriberListsStale(queryClient);
    },
  });
}
