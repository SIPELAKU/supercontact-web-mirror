// lib/config/appRoutes.ts
//
// The logged-in app's pages, by path prefix. One list for the middleware
// (which sends a visitor without a session to /login) and for the theme
// (dark mode applies to these pages only; the public site stays light).

export const APP_ROUTE_PREFIXES = [
  "/analytics",
  "/contact",
  "/dashboard",
  "/data-intelligence",
  "/demo",
  "/email-marketing",
  "/inbox",
  "/knowledge-base",
  "/lead-management",
  "/notes",
  "/notifications",
  "/omnichannel",
  "/profile",
  "/sales",
  "/settings",
  "/smart-capture",
  "/support",
  "/test",
  "/whatsapp-marketing",
] as const;

export function isAppPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return APP_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Public pages that already have their dark colours. Dark mode (and its
 * switch) works on the app pages and on these; the rest of the public site
 * stays light until its group is done. Prefixes, like APP_ROUTE_PREFIXES.
 */
export const DARK_READY_PUBLIC_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/new-password",
  "/email-verification",
  "/price",
  "/company",
  "/produk",
] as const;

/** Public pages done that are matched whole, not as a prefix ("/" would
 *  otherwise take in every page). */
export const DARK_READY_PUBLIC_EXACT = ["/"] as const;

/** A page that may show dark: an app page, or a public page already done. */
export function isDarkReadyPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return (
    isAppPath(pathname) ||
    (DARK_READY_PUBLIC_EXACT as readonly string[]).includes(pathname) ||
    DARK_READY_PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  );
}
