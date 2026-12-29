"use client";

// components/whatsapp-marketing/NoWhatsAppAccountNotice.tsx
//
// Shown in the broadcast Create window and on the Create Template page when the
// company has no WhatsApp account yet. Someone who may connect one gets a link
// to the page that does it; anyone else is told who can.

import Link from "next/link";
import { Alert, AlertTitle } from "@mui/material";
import { usePermission } from "@/lib/hooks/usePermission";
import { useT } from "@/lib/hooks/useT";
import { WHATSAPP_SETTINGS_HREF, WHATSAPP_SETUP_PERMISSION } from "./whatsappAccount";

export default function NoWhatsAppAccountNotice() {
  const { t } = useT();
  const text = t.waNoAccount;
  const { can } = usePermission();
  const canConnect = can(WHATSAPP_SETUP_PERMISSION);

  return (
    <Alert severity="warning">
      <AlertTitle>{text.title}</AlertTitle>
      {text.description}{" "}
      {canConnect ? (
        <Link href={WHATSAPP_SETTINGS_HREF} className="font-semibold underline">
          {text.connect}
        </Link>
      ) : (
        text.askAdmin
      )}
    </Alert>
  );
}
