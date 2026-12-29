// components/dashboard/exportFailure.ts
//
// The message when a download from GET /sales/dashboard/export fails. Used by
// the Dashboard and the Analytics Dashboard, which share that endpoint. Since
// API 1.198.0 it needs the "analytics" permission: a 403 says so; anything
// else gets the general "try again".

import { notify } from "@/lib/notifications";

type ExportTexts = { exportFailed: string; exportFailedDescription: string; exportNoAccess: string };

export function exportFailureDescription(err: unknown, text: ExportTexts): string {
  const status = (err as { response?: { status?: number } } | null)?.response?.status;
  return status === 403 ? text.exportNoAccess : text.exportFailedDescription;
}

export function notifyExportFailed(err: unknown, text: ExportTexts): void {
  notify.error(text.exportFailed, { description: exportFailureDescription(err, text) });
}
