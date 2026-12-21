"use client";

import { TOPBAR_BADGE, TOPBAR_ICON_BUTTON } from "@/components/layout/topbarButton";
import { AppButton } from "@/components/ui/app-button";
import { isFeatureHidden } from "@/lib/config/featureFlags";
import { useT } from "@/lib/hooks/useT";
import { useAssistantPanel } from "@/lib/store/assistantPanel";
import { cn } from "@/lib/utils";
import { assistantOutsideClick } from "@/lib/utils/assistantOutsideClick";
import { formatText } from "@/lib/utils/language";
import { RobotIcon } from "./icons";

/** Opens the assistant from the top bar, and brings its round button back when it was hidden. */
export const AssistantTopbarButton = () => {
  const { t } = useT();
  const { open, hidden, unread, setOpen } = useAssistantPanel();
  if (isFeatureHidden("aiAssistant")) return null;

  // The round button shows the number while it is there.
  const count = hidden ? unread : 0;
  const label = open
    ? t.assistant.close
    : count > 0
      ? formatText(t.assistant.openUnread, { count })
      : t.assistant.open;

  return (
    <AppButton
      variantStyle="text"
      aria-label={label}
      title={label}
      aria-expanded={open}
      onPointerDownCapture={assistantOutsideClick.pressInside}
      onClick={() => setOpen(!open)}
      className={cn(TOPBAR_ICON_BUTTON, "text-gray-700 hover:bg-gray-100", open && "bg-[#5479EE]/15!")}
    >
      <RobotIcon className="h-5 w-5" />
      {count > 0 && (
        <span className={TOPBAR_BADGE} aria-hidden>
          {count > 99 ? "99+" : count}
        </span>
      )}
    </AppButton>
  );
};
