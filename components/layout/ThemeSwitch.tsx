"use client";

// Light/Dark switch on the public pages that already have their dark colours
// (isDarkReadyPath); the app Topbar has it in DisplayMenu. Hidden while
// HIDDEN_FEATURES.themeSwitch is true, and on a page that would stay light.

import { Tooltip } from "@mui/material";
import { Moon, Sun } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { isFeatureHidden } from "@/lib/config/featureFlags";
import { SHARED_TEXT } from "@/lib/constants/i18n/shared";
import { useLanguage } from "@/lib/context/LanguageContext";
import { useThemeMode } from "@/lib/context/ThemeModeContext";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { isDarkReadyPath } from "@/lib/config/appRoutes";

export default function ThemeSwitch({ className }: { className?: string }) {
  const { mode, setTheme } = useThemeMode();
  const pathname = usePathname();
  const text = SHARED_TEXT[useLanguage().appLanguage].themeSwitch;
  if (isFeatureHidden("themeSwitch") || !isDarkReadyPath(pathname)) return null;

  const dark = mode === "dark";
  const label = dark ? text.toLight : text.toDark;
  return (
    <Tooltip title={label}>
      <AppButton
        variantStyle="text"
        aria-label={label}
        aria-pressed={dark}
        onClick={() => setTheme(dark ? "light" : "dark")}
        className={cn("h-9 w-9 min-w-0 p-0 text-gray-700 hover:bg-gray-100", className)}
      >
        {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </AppButton>
    </Tooltip>
  );
}
