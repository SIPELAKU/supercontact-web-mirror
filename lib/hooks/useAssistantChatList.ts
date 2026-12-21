// lib/hooks/useAssistantChatList.ts
"use client";

// The list of the user's chats, loaded each time it is opened. Opening and
// deleting one changes the chat on screen, so those are in useAssistantChat.

import { keepPreviousData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { AssistantApiError, getAssistantChats, renameAssistantChat } from "@/lib/api/assistant";
import { useAuth } from "@/lib/context/AuthContext";
import { chatsOf, nextChatPage, withoutChat, withTitle, type ChatPages } from "@/lib/utils/assistantChatList";

const LIST_KEY = ["assistant-chats"];

export function useAssistantChatList(search: string) {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  const token = async () => {
    const value = await getToken();
    if (!value) throw new AssistantApiError(401, "No authentication token");
    return value;
  };

  const query = useInfiniteQuery({
    queryKey: [...LIST_KEY, search],
    queryFn: async ({ pageParam, signal }) => getAssistantChats(await token(), { search, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: nextChatPage,
    placeholderData: keepPreviousData,
    staleTime: 0,
    // Nothing is kept once the list closes: the next user on this computer
    // must not see it, not even for a moment.
    gcTime: 0,
  });

  const change = (update: (pages: ChatPages | undefined) => ChatPages | undefined) =>
    queryClient.setQueriesData<ChatPages>({ queryKey: LIST_KEY }, update);
  const reload = () => queryClient.invalidateQueries({ queryKey: LIST_KEY });

  /** Shows the new name at once; back to the old one when it was not saved. */
  const rename = async (id: string, title: string, before: string | null) => {
    await queryClient.cancelQueries({ queryKey: LIST_KEY });
    change((pages) => withTitle(pages, id, title));
    try {
      await renameAssistantChat(await token(), id, title);
    } catch (error) {
      change((pages) => withTitle(pages, id, before));
      throw error;
    } finally {
      void reload();
    }
  };

  /** Takes a chat that is gone off the list. */
  const remove = (id: string) => {
    change((pages) => withoutChat(pages, id));
    void reload();
  };

  return { ...query, chats: chatsOf(query.data), rename, remove };
}
