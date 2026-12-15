import { describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/query-core';

// The Subscribers, Mailing List and Campaigns pages refresh their lazy table after a
// write with useListRefresh, which refetches batch 1 by its EXACT query key.
// If the key a page builds differs from the key the hook queries with, that
// refetch matches nothing and an edit stays invisible until F5 - the bug this
// guards. The writes themselves only mark lists stale, so the page's refresh
// is the one request.

const ctx = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: (options: unknown) => options,
  useMutation: (options: unknown) => options,
  useQueryClient: () => ctx.client,
}));
vi.mock('js-cookie', () => ({ default: { get: () => 'test-token' } }));

import {
  subscribersKey,
  useBulkDeleteSubscribers,
  useCreateSubscriber,
  useDeleteAllSubscribers,
  useDeleteSubscriber,
  useDuplicateSubscribers,
  useSubscribers,
  useUpdateSubscriber,
} from './useSubscribers';
import {
  mailingListDetailKey,
  mailingListsKey,
  useBulkDeleteMailingListSubscribers,
  useCreateMailingList,
  useDeleteAllMailingListSubscribers,
  useDeleteMailingList,
  useDeleteMailingListSubscriber,
  useMailingListDetail,
  useMailingLists,
  useUpdateMailingList,
} from './useMailingLists';

import {
  campaignsKey,
  useCampaigns,
  useCreateCampaign,
  useDeleteCampaign,
  useDuplicateCampaigns,
  useUpdateCampaign,
} from './useCampaigns';

const keyOf = (options: unknown) => (options as { queryKey: unknown }).queryKey;

describe('email marketing list keys', () => {
  it('subscribersKey is the key useSubscribers queries with', () => {
    expect(keyOf(useSubscribers(1, 25, '', undefined, undefined))).toEqual(
      subscribersKey(1, 25, '', undefined, undefined)
    );
    expect(keyOf(useSubscribers(1, 25, 'tes', 'name', 'desc'))).toEqual(
      subscribersKey(1, 25, 'tes', 'name', 'desc')
    );
  });

  it('mailingListsKey is the key useMailingLists queries with', () => {
    expect(keyOf(useMailingLists(1, 25, '', 'created_at', 'asc'))).toEqual(
      mailingListsKey(1, 25, '', 'created_at', 'asc')
    );
  });

  it('mailingListDetailKey is the key useMailingListDetail queries with', () => {
    expect(keyOf(useMailingListDetail('ml-1', 1, 25, undefined))).toEqual(
      mailingListDetailKey('ml-1', 1, 25, undefined)
    );
  });

  it('campaignsKey is the key useCampaigns queries with', () => {
    expect(keyOf(useCampaigns(1, 25, '', 'In Queue', 'sent_at', 'desc'))).toEqual(
      campaignsKey(1, 25, '', 'In Queue', 'sent_at', 'desc')
    );
  });
});

describe('email marketing writes', () => {
  // Every list key a write touches, and how: a refetch now, or stale only.
  function runOnSuccess(hook: () => unknown, ...args: unknown[]) {
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries');
    ctx.client = client;
    const options = hook() as { onSuccess: (...a: unknown[]) => unknown };
    options.onSuccess(...args);
    return spy.mock.calls.map(([filters]) => filters as { queryKey: unknown[]; refetchType?: string });
  }

  const subscriberWrites: [string, () => unknown][] = [
    ['create', useCreateSubscriber],
    ['update', useUpdateSubscriber],
    ['delete', useDeleteSubscriber],
    ['bulk delete', useBulkDeleteSubscribers],
    ['delete all', useDeleteAllSubscribers],
    ['duplicate', useDuplicateSubscribers],
  ];
  it.each(subscriberWrites)('subscriber %s marks the lists stale without refetching', (_, hook) => {
    const calls = runOnSuccess(hook, {}, {});
    expect(calls.map((c) => c.queryKey)).toEqual([['subscribers'], ['mailing-lists'], ['mailing-list']]);
    expect(calls.every((c) => c.refetchType === 'none')).toBe(true);
  });

  it('mailing list create, update and delete mark the lists stale without refetching', () => {
    const create = runOnSuccess(useCreateMailingList, {}, {});
    const update = runOnSuccess(useUpdateMailingList, {}, { mailingListId: 'ml-1' });
    const remove = runOnSuccess(useDeleteMailingList, {}, 'ml-1');
    expect(create.map((c) => c.queryKey)).toEqual([['mailing-lists']]);
    expect(update.map((c) => c.queryKey)).toEqual([['mailing-lists'], ['mailing-list', 'ml-1']]);
    expect(remove.map((c) => c.queryKey)).toEqual([['mailing-lists']]);
    expect([...create, ...update, ...remove].every((c) => c.refetchType === 'none')).toBe(true);
  });

  it('removing subscribers from a list marks the lists stale without refetching', () => {
    const one = runOnSuccess(useDeleteMailingListSubscriber, {}, { mailingListId: 'ml-1', subscriberId: 's1' });
    const many = runOnSuccess(useBulkDeleteMailingListSubscribers, {}, { mailingListId: 'ml-1', contactIds: ['s1'] });
    const all = runOnSuccess(useDeleteAllMailingListSubscribers, {}, 'ml-1');
    for (const calls of [one, many, all]) {
      expect(calls.map((c) => c.queryKey)).toEqual([['mailing-list', 'ml-1'], ['subscribers']]);
      expect(calls.every((c) => c.refetchType === 'none')).toBe(true);
    }
  });

  it('campaign create, delete and duplicate mark the lists stale without refetching', () => {
    for (const hook of [useCreateCampaign, useDeleteCampaign, useDuplicateCampaigns]) {
      const calls = runOnSuccess(hook, {}, {});
      expect(calls).toEqual([{ queryKey: ['campaigns'], refetchType: 'none' }]);
    }
  });

  it('a campaign update marks the lists stale but refetches the campaign itself', () => {
    const calls = runOnSuccess(useUpdateCampaign, {}, { campaignId: 'c-1', data: { action: 'stop' } });
    expect(calls).toEqual([
      { queryKey: ['campaigns'], refetchType: 'none' },
      { queryKey: ['campaigns', 'c-1'] },
    ]);
  });
});
