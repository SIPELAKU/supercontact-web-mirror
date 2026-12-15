import {
  createMailingList,
  deleteMailingList,
  deleteMailingListSubscriber,
  fetchMailingListCampaigns,
  fetchMailingListDetail,
  fetchMailingLists,
  updateMailingList,
  bulkDeleteMailingListSubscribers,
  deleteAllMailingListSubscribers
} from '@/lib/api';

import type {
  CreateMailingListData,
  MailingListDetailResponse,
  MailingListsResponse,
  UpdateMailingListData
} from '@/lib/types/email-marketing';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Cookies from 'js-cookie';
import { markListsStale } from './useListRefresh';

/** Query key of one batch of the mailing lists list. */
export const mailingListsKey = (
  page: number,
  limit: number,
  search?: string,
  sortBy?: string,
  sortOrder?: 'asc' | 'desc'
) => ['mailing-lists', page, limit, search, sortBy, sortOrder] as const;

/** Query key of one batch of a mailing list's subscribers (the detail page). */
export const mailingListDetailKey = (
  mailingListId: string,
  page: number,
  limit: number,
  search?: string
) => ['mailing-list', mailingListId, page, limit, search] as const;

// Writes below mark the lists stale only. The page that shows the list
// refreshes it itself with useListRefresh (MailingListsClient,
// MailingListDetailClient): a plain refetch of a lazy SuperTable drops an
// edit, because the batch keeps the same rows (see useListRefresh). A stale
// list on any other screen refetches the next time it is shown.

export function useMailingLists(
  page: number = 1,
  limit: number = 10,
  search?: string,
  sortBy?: string,
  sortOrder?: 'asc' | 'desc'
) {
  return useQuery<MailingListsResponse>({
    queryKey: mailingListsKey(page, limit, search, sortBy, sortOrder),
    queryFn: () => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return fetchMailingLists(token, page, limit, search, sortBy, sortOrder);
    },
    placeholderData: keepPreviousData,
  });
}

export function useMailingListDetail(mailingListId: string, page: number = 1, limit: number = 10, search?: string) {
  return useQuery<MailingListDetailResponse>({
    queryKey: mailingListDetailKey(mailingListId, page, limit, search),
    queryFn: () => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return fetchMailingListDetail(token, mailingListId, page, limit, search);
    },
    enabled: !!mailingListId,
    placeholderData: keepPreviousData,
  });
}

export function useMailingListCampaigns(mailingListId: string, page: number = 1, limit: number = 10, search?: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ['mailing-list-campaigns', mailingListId, page, limit, search],
    queryFn: () => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return fetchMailingListCampaigns(token, mailingListId, page, limit, search);
    },
    enabled: !!mailingListId && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateMailingList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateMailingListData) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return createMailingList(token, data);
    },
    onSuccess: () => {
      markListsStale(queryClient, ['mailing-lists']);
    },
  });
}

export function useUpdateMailingList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ mailingListId, data }: { mailingListId: string; data: UpdateMailingListData }) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return updateMailingList(token, mailingListId, data);
    },
    onSuccess: (_, variables) => {
      markListsStale(queryClient, ['mailing-lists']);
      markListsStale(queryClient, ['mailing-list', variables.mailingListId]);
    },
  });
}

export function useDeleteMailingList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (mailingListId: string) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return deleteMailingList(token, mailingListId);
    },
    onSuccess: () => {
      markListsStale(queryClient, ['mailing-lists']);
    },
  });
}

export function useDeleteMailingListSubscriber() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ mailingListId, subscriberId }: { mailingListId: string; subscriberId: string }) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return deleteMailingListSubscriber(token, mailingListId, subscriberId);
    },
    onSuccess: (_, variables) => {
      markListsStale(queryClient, ['mailing-list', variables.mailingListId]);
      markListsStale(queryClient, ['subscribers']);
    },
  });
}

export function useBulkDeleteMailingListSubscribers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ mailingListId, contactIds }: { mailingListId: string; contactIds: string[] }) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return bulkDeleteMailingListSubscribers(token, mailingListId, contactIds);
    },
    onSuccess: (_, variables) => {
      markListsStale(queryClient, ['mailing-list', variables.mailingListId]);
      markListsStale(queryClient, ['subscribers']);
    },
  });
}
export function useDeleteAllMailingListSubscribers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (mailingListId: string) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return deleteAllMailingListSubscribers(token, mailingListId);
    },
    onSuccess: (_, mailingListId) => {
      markListsStale(queryClient, ['mailing-list', mailingListId]);
      markListsStale(queryClient, ['subscribers']);
    },
  });
}

