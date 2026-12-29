"use client";

import { useAuth } from "@/lib/context/AuthContext";
import { holdsAnyExactly } from "@/lib/utils/permissionMatch";

export function usePermission() {
    const { hasPermission, permissions } = useAuth();

    const can = (perm: string | string[]): boolean => {
        if (Array.isArray(perm)) {
            return perm.some((p) => hasPermission(p));
        }
        return hasPermission(perm);
    };

    /**
     * Like `can`, without the old flat "tickets" counting as any tickets:*
     * permission: for an API that asks for the permission itself (the ticket
     * reports, for one, refuse a role that has only "tickets").
     */
    const canExactly = (perm: string | string[]): boolean => holdsAnyExactly(permissions, perm);

    return { can, canExactly };
}
