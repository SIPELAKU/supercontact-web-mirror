"use client";

// A text of the app dictionary (lib/constants/i18n) inside a SERVER component,
// so the page can stay a static server component:
//
//   <PageHeader title={<T k="dashboard.title" />} />
//
// The server only writes the key; this small client piece shows the text in
// the chosen language and changes it right away when the language changes
// (no reload, no server request). Client components use useT() directly.
// App pages only: the public site keeps lib/utils/strings.ts, so the HTML
// Google reads stays Indonesian.

import { useT } from "@/lib/hooks/useT";
import { lookup, type TextKey } from "@/lib/utils/language";

export function T({ k }: { k: TextKey }) {
  const { t } = useT();
  return <>{lookup(t, k)}</>;
}
