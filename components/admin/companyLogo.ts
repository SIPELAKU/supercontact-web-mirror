// The rules POST /internal/company-profile/logo applies, checked before the
// upload so a wrong file fails at once with a clear message.

const LOGO_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const LOGO_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp"];

/** For the file picker. */
export const LOGO_ACCEPT = LOGO_TYPES.join(",");

export const LOGO_MAX_BYTES = 10 * 1024 * 1024;

/** Why this file can't be the logo (a key of the dictionary's logo.fileErrors),
 *  or null when it can. */
export function logoFileError(file: { name: string; type: string; size: number }): "type" | "size" | null {
  // Some systems hand over no MIME type; the extension decides then.
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const isImage = file.type ? LOGO_TYPES.includes(file.type) : LOGO_EXTENSIONS.includes(extension);
  if (!isImage) return "type";
  if (file.size > LOGO_MAX_BYTES) return "size";
  return null;
}
