// lib/utils/initials.ts
//
// Up to two initials for an avatar drawn on the page: "Budi Santoso" -> "BS".
// Drawn locally, so no name is sent to an avatar service.

export function getInitials(name?: string | null): string {
  const trimmed = (name || "").trim();
  if (!trimmed) return "?";
  return (
    trimmed
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  );
}
