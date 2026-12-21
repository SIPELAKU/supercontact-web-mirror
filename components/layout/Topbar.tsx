"use client"

import { AssistantTopbarButton } from "@/components/assistant/TopbarButton"
import { AppButton } from "@/components/ui/app-button"
import { useSidebar } from "@/lib/context/SidebarContext"
import { useNotifications } from "@/lib/context/NotificationsContext"
import { Bell, Menu } from "lucide-react"
import Notification from "../modal/Notification"
import ProfileDropdown from "./ProfileDropdown"
import LanguageSwitch from "./LanguageSwitch"
import ThemeSwitch from "./ThemeSwitch"
import { TOPBAR_BADGE, TOPBAR_ICON_BUTTON } from "./topbarButton"
import { useT } from "@/lib/hooks/useT"
import { cn } from "@/lib/utils"
import { formatText } from "@/lib/utils/language"
import { useState } from "react"

export default function Header() {
  const { t } = useT()
  const { toggleDesktop, toggleMobile } = useSidebar()
  const { unreadCount } = useNotifications()
  const [notifAnchorEl, setNotifAnchorEl] = useState<null | HTMLElement>(null);
  const notifOpen = Boolean(notifAnchorEl);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-white px-6 h-[52px]">
      <div className="flex items-center gap-3">
        <div className="lg:hidden">
          <AppButton
            variantStyle="text"
            aria-label={t.topbar.toggleNavigation}
            className="h-9 w-9 min-w-0 p-0 text-gray-700 hover:bg-gray-100"
            onClick={() => toggleMobile()}
          >
            <Menu className="h-6 w-6 text-gray-700" />
          </AppButton>
        </div>

        <div className="hidden lg:block">
          <AppButton
            variantStyle="text"
            aria-label={t.topbar.toggleSidebar}
            className="h-9 w-9 min-w-0 p-0 text-gray-700 hover:bg-gray-100"
            onClick={() => toggleDesktop()}
          >
            <Menu className="h-6 w-6 text-gray-700" />
          </AppButton>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <ThemeSwitch className={TOPBAR_ICON_BUTTON} />
        <LanguageSwitch />
        <AssistantTopbarButton />
        <AppButton
          onClick={(e) => setNotifAnchorEl(e.currentTarget)}
          variantStyle="text"
          aria-label={unreadCount > 0 ? formatText(t.topbar.notificationsUnread, { count: unreadCount }) : t.topbar.notifications}
          className={cn(TOPBAR_ICON_BUTTON, "text-gray-700 hover:bg-gray-100")}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className={TOPBAR_BADGE}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </AppButton>

        <ProfileDropdown />
      </div>
      <Notification
        anchorEl={notifAnchorEl}
        open={notifOpen}
        onClose={() => setNotifAnchorEl(null)}
      />
    </header>
  )
}
