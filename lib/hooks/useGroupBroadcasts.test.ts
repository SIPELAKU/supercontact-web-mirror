import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/query-core';

// The group page: its recipients list and taking people out of the group.

const ctx = vi.hoisted(() => ({ client: null as unknown, token: 'test-token' as string | undefined }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: (options: unknown) => options,
  useMutation: (options: unknown) => options,
  useQueryClient: () => ctx.client,
}));
vi.mock('js-cookie', () => ({ default: { get: () => ctx.token } }));

import { groupBroadcastDetailKey, useGroupBroadcastDetail, useRemoveGroupRecipients } from './useGroupBroadcasts';

type RemoveArgs = { groupId: string; recipientIds: string[] | 'all' };
const useRemove = () =>
  useRemoveGroupRecipients() as unknown as {
    mutationFn: (args: RemoveArgs) => Promise<unknown>;
    onSuccess: (data: unknown, args: RemoveArgs) => void;
  };

const respond = (status: number, body: unknown) =>
  vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  ctx.client = new QueryClient();
  ctx.token = 'test-token';
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useGroupBroadcastDetail', () => {
  it('queries with groupBroadcastDetailKey, which the page refetches after a write', () => {
    const options = useGroupBroadcastDetail('g-1', 1, 25) as unknown as { queryKey: unknown };

    expect(options.queryKey).toEqual(groupBroadcastDetailKey('g-1', 1, 25));
  });
});

describe('useRemoveGroupRecipients', () => {
  it('sends the ids of the people to take out', async () => {
    const fetchMock = respond(200, { success: true, data: { deleted_count: 2 } });
    vi.stubGlobal('fetch', fetchMock);

    await useRemove().mutationFn({ groupId: 'g-1', recipientIds: ['r-1', 'r-2'] });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/broadcast-groups\/g-1\/recipients$/);
    expect(init?.method).toBe('DELETE');
    expect(JSON.parse(String(init?.body))).toEqual({ recipient_ids: ['r-1', 'r-2'] });
  });

  it('empties the group without sending ids', async () => {
    const fetchMock = respond(200, { success: true, data: { deleted_count: 9 } });
    vi.stubGlobal('fetch', fetchMock);

    await useRemove().mutationFn({ groupId: 'g-1', recipientIds: 'all' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/broadcast-groups\/g-1\/recipients\/all$/);
    expect(init?.method).toBe('DELETE');
    expect(init?.body).toBeUndefined();
  });

  it.each([
    [401, { success: false }, 'UNAUTHORIZED'],
    [403, { success: false, error: { message: 'Forbidden' } }, 'Forbidden'],
    [404, { success: false, error: { message: 'Group broadcast not found' } }, 'Group broadcast not found'],
    [500, { success: false }, 'Failed to remove recipients from group'],
  ])('rejects on %i with the reason', async (status, body, message) => {
    vi.stubGlobal('fetch', respond(status, body));

    await expect(useRemove().mutationFn({ groupId: 'g-1', recipientIds: ['r-1'] })).rejects.toThrow(message);
  });

  it('sends nothing without a session', () => {
    const fetchMock = respond(200, {});
    vi.stubGlobal('fetch', fetchMock);
    ctx.token = undefined;

    expect(() => useRemove().mutationFn({ groupId: 'g-1', recipientIds: ['r-1'] })).toThrow('No authentication token');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('marks this group and the group counts stale without refetching', () => {
    const spy = vi.spyOn(ctx.client as QueryClient, 'invalidateQueries');

    useRemove().onSuccess({}, { groupId: 'g-1', recipientIds: 'all' });

    expect(spy.mock.calls.map(([filters]) => filters)).toEqual([
      { queryKey: ['group-broadcast-detail', 'g-1'], refetchType: 'none' },
      { queryKey: ['group-broadcasts'], refetchType: 'none' },
    ]);
  });
});
