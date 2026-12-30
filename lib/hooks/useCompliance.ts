"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { markListsStale } from "./useListRefresh";
import {
    CreateDsrRequestPayload,
    CreateSuppressionEntryPayload,
    DsrRequestsResponse,
    DsrRequestStatus,
    SuppressionEntriesResponse,
    SuppressionEntryType,
} from "../types/compliance";
import {
    createDsrRequest,
    createSuppressionEntry,
    deleteDsrRequest,
    deleteSuppressionEntry,
    fetchDsrRequests,
    fetchSuppressionEntries,
    updateDsrRequestStatus,
} from "../api/compliance";

/** One batch of the Suppression List as the table asks for it. */
export interface SuppressionListParams {
    page: number;
    limit: number;
    /** Words looked for in the reason (at most 200 characters). */
    search: string;
    entry_type?: SuppressionEntryType;
}

export const suppressionEntriesKey = (params: SuppressionListParams) =>
    ["suppression-entries", params.page, params.limit, params.search, params.entry_type ?? ""] as const;

export function useSuppressionEntries(params: SuppressionListParams) {
    const { token } = useAuth();
    return useQuery<SuppressionEntriesResponse, Error>({
        queryKey: suppressionEntriesKey(params),
        queryFn: () => {
            if (!token) throw new Error("No authentication token");
            return fetchSuppressionEntries(token, params);
        },
        staleTime: 1000 * 30,
        refetchOnWindowFocus: false,
        enabled: !!token,
    });
}

export function useCreateSuppressionEntry() {
    const { token } = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: CreateSuppressionEntryPayload) => {
            if (!token) throw new Error("No authentication token");
            return createSuppressionEntry(token, data);
        },
        // The Suppression page refetches its list itself (useListRefresh).
        onSuccess: () => markListsStale(queryClient, ["suppression-entries"]),
    });
}

export function useDeleteSuppressionEntry() {
    const { token } = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => {
            if (!token) throw new Error("No authentication token");
            return deleteSuppressionEntry(token, id);
        },
        // The Suppression page refetches its list itself (useListRefresh).
        onSuccess: () => markListsStale(queryClient, ["suppression-entries"]),
    });
}

export function useDsrRequests(params?: { page?: number; limit?: number; status?: DsrRequestStatus }) {
    const { token } = useAuth();
    return useQuery<DsrRequestsResponse, Error>({
        queryKey: ["dsr-requests", params?.page, params?.limit, params?.status],
        queryFn: () => {
            if (!token) throw new Error("No authentication token");
            return fetchDsrRequests(token, params);
        },
        staleTime: 1000 * 30,
        refetchOnWindowFocus: false,
        enabled: !!token,
    });
}

export function useCreateDsrRequest() {
    const { token } = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: CreateDsrRequestPayload) => {
            if (!token) throw new Error("No authentication token");
            return createDsrRequest(token, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["dsr-requests"] });
        },
    });
}

export function useDeleteDsrRequest() {
    const { token } = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => {
            if (!token) throw new Error("No authentication token");
            return deleteDsrRequest(token, id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["dsr-requests"] });
        },
    });
}

export function useUpdateDsrRequestStatus() {
    const { token } = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, status }: { id: string; status: DsrRequestStatus }) => {
            if (!token) throw new Error("No authentication token");
            return updateDsrRequestStatus(token, id, status);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["dsr-requests"] });
            // A completed deletion request auto-creates a suppression entry
            // (see DsrService.update_status) - refresh that list too so the
            // Suppression tab reflects it without a manual reload.
            queryClient.invalidateQueries({ queryKey: ["suppression-entries"] });
        },
    });
}
