"use client";

import { Loader2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { useAcceptConversation } from "@/lib/hooks/useOmnichannel";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import type { WidgetReplyState } from "@/lib/utils/widgetReplyGate";

interface WidgetReplyGateProps {
  conversationId: string;
  state: Exclude<WidgetReplyState, "open">;
  ownerName?: string | null;
}

// Stands in for the reply box on a web widget chat the agent does not hold
// (W5): an Accept button, or who holds it.
export function WidgetReplyGate({ conversationId, state, ownerName }: WidgetReplyGateProps) {
  const text = useT().t.omnichannel.accept;
  const accept = useAcceptConversation();

  if (state === "loading") {
    return <div aria-busy="true" className="h-14 animate-pulse rounded-xl bg-gray-100" />;
  }

  if (state === "ended") {
    return (
      <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
        {text.ended}
      </p>
    );
  }

  if (state === "taken") {
    return (
      <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
        {formatText(text.taken, { name: ownerName || text.anotherAgent })}
      </p>
    );
  }

  const handleAccept = () =>
    accept.mutate(conversationId, {
      onError: (error) => {
        const { status, code } = error as { status?: number; code?: string };
        if (code === "CONVERSATION_ENDED") {
          notify.info(text.endedTitle, { description: text.endedDescription });
        } else if (status === 409) {
          notify.info(text.takenTitle, { description: text.takenDescription });
        } else {
          notify.error(text.failed, { description: error.message });
        }
      },
    });

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#5479EE] bg-[#EEF2FD] px-4 py-3">
      <p className="text-sm text-gray-700">{text.prompt}</p>
      <AppButton onClick={handleAccept} disabled={accept.isPending} variantStyle="primary">
        {accept.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : text.accept}
      </AppButton>
    </div>
  );
}
