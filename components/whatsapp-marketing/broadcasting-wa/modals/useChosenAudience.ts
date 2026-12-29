// components/whatsapp-marketing/broadcasting-wa/modals/useChosenAudience.ts
//
// What a draft broadcast is sent to, loaded in full for the Edit window. The
// window used to match the draft's ids to the first 1,000 recipients and
// 1,000 groups only, and saving sent just the matches: the rest were dropped.

import { useQuery } from '@tanstack/react-query';
import Cookies from 'js-cookie';
import { fetchBroadcastRecipients } from '@/lib/api/whatsapp-marketing';
import { fetchGroupBroadcastDetail } from '@/lib/hooks/useGroupBroadcasts';
import type { GroupBroadcast, WaRecipient } from '@/lib/types/whatsapp-marketing';
import { CHOSEN_PAGE_SIZE, loadAllPages } from './broadcastAudience';

function token(): string {
  const value = Cookies.get('access_token');
  if (!value) throw new Error('No authentication token');
  return value;
}

// Loaded fresh every time the window opens (gcTime 0) and never refetched
// while it is open, so a background refetch cannot undo the user's changes.
// `version` (the draft's updated_at) keeps a saved draft from reusing an
// older copy.
const ONCE_PER_OPEN = {
  staleTime: Infinity,
  gcTime: 0,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

/**
 * Every recipient chosen for a draft, page by page from
 * GET /broadcasts/{id}/recipients (the API asks for pages, not
 * `is_limit=false`, as a draft can hold thousands).
 */
export function useChosenRecipients(broadcastId: string | undefined, version: string | undefined, enabled: boolean) {
  return useQuery<WaRecipient[]>({
    queryKey: ['broadcast-chosen-recipients', broadcastId, version],
    queryFn: () => {
      const auth = token();
      return loadAllPages(async (page) => {
        const json = await fetchBroadcastRecipients(auth, broadcastId as string, { page, limit: CHOSEN_PAGE_SIZE });
        return { items: json.data?.recipients ?? [], totalPages: json.data?.total_pages ?? 1 };
      });
    },
    enabled: enabled && !!broadcastId,
    ...ONCE_PER_OPEN,
  });
}

/**
 * The groups chosen for a draft, each read on its own (a deleted group leaves
 * the draft by itself, so every id exists).
 */
export function useChosenGroups(groupIds: string[], version: string | undefined, enabled: boolean) {
  return useQuery<GroupBroadcast[]>({
    queryKey: ['broadcast-chosen-groups', groupIds.join(','), version],
    queryFn: () => {
      const auth = token();
      return Promise.all(
        groupIds.map(async (id) => {
          const { data } = await fetchGroupBroadcastDetail(auth, id, { page: 1, limit: 1 });
          return {
            id: data.id,
            name: data.name,
            recipient_count: data.recipient_count,
            created_at: data.created_at,
            updated_at: data.updated_at,
          };
        })
      );
    },
    enabled: enabled && groupIds.length > 0,
    ...ONCE_PER_OPEN,
  });
}
