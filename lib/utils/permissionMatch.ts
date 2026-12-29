/**
 * True when the account holds at least one of `perm` exactly as written.
 * Unlike AuthContext.hasPermission there is no fallback: the old flat
 * "tickets" does not count as any tickets:* permission. Use it for an API
 * that checks the permission itself (the ticket reports refuse "tickets").
 */
export function holdsAnyExactly(permissions: readonly string[], perm: string | readonly string[]): boolean {
    const wanted: readonly string[] = typeof perm === "string" ? [perm] : perm;
    return wanted.some((p) => permissions.includes(p));
}
