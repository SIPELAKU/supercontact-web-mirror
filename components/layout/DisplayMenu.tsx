"use client";

// The Topbar's theme-and-language menu: one ⌄ button that opens a small panel
// below it, with the Light/Dark switch and the ID/EN choice, so the Topbar
// keeps fewer buttons (on a phone above all). The language is the same choice
// as the public site's Navbar button. The public pages keep ThemeSwitch.

import { AppButton } from "@/components/ui/app-button";
import { isFeatureHidden } from "@/lib/config/featureFlags";
import { isDarkReadyPath } from "@/lib/config/appRoutes";
import { LANGUAGE_OPTIONS } from "@/lib/constants/i18n";
import { useLanguage } from "@/lib/context/LanguageContext";
import { useThemeMode } from "@/lib/context/ThemeModeContext";
import { useT } from "@/lib/hooks/useT";
import { cn } from "@/lib/utils";
import { Popover, Switch, ToggleButton, ToggleButtonGroup, Tooltip } from "@mui/material";
import { ChevronDown, Languages, Moon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { DISPLAY_MENU_LANGUAGES, displayMenuLabelKey, displayMenuRows } from "./displayMenuRows";
import { TOPBAR_ICON_BUTTON } from "./topbarButton";

export default function DisplayMenu() {
  const { t, language } = useT();
  const { setLanguage } = useLanguage();
  const { mode, setTheme } = useThemeMode();
  const pathname = usePathname();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const languageLabelId = useId();

  const rows = displayMenuRows({
    themeHidden: isFeatureHidden("themeSwitch"),
    languageHidden: isFeatureHidden("languageSwitch"),
    darkReadyPage: isDarkReadyPath(pathname),
  });
  if (!rows.theme && !rows.language) return null;

  const open = Boolean(anchorEl);
  const label = t.topbar[displayMenuLabelKey(rows)];
  const dark = mode === "dark";
  const languages = DISPLAY_MENU_LANGUAGES.map((value) => LANGUAGE_OPTIONS.find((option) => option.value === value)!);

  return (
    <>
      <Tooltip title={open ? "" : label}>
        <AppButton
          variantStyle="text"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={(event) => setAnchorEl(event.currentTarget)}
          className={cn(TOPBAR_ICON_BUTTON, "text-gray-700 hover:bg-gray-100", open && "bg-gray-100")}
        >
          <ChevronDown className={cn("h-5 w-5 transition-transform", open && "rotate-180")} />
        </AppButton>
      </Tooltip>
      <Popover
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-label": label,
            sx: { mt: 1, width: 272, maxWidth: "calc(100vw - 2rem)", borderRadius: 3, p: 1 },
          },
        }}
      >
        {rows.theme && (
          <label className="flex cursor-pointer items-center gap-3 rounded-lg py-1 pl-2 hover:bg-gray-50">
            <Moon className="h-5 w-5 shrink-0 text-gray-700" aria-hidden />
            <span className="flex-1 text-sm font-medium text-gray-900">{t.topbar.darkMode}</span>
            <Switch checked={dark} onChange={() => setTheme(dark ? "light" : "dark")} />
          </label>
        )}
        {rows.language && (
          <div className="flex items-center gap-3 rounded-lg py-1.5 pl-2 pr-1">
            <Languages className="h-5 w-5 shrink-0 text-gray-700" aria-hidden />
            <span id={languageLabelId} className="flex-1 text-sm font-medium text-gray-900">
              {t.topbar.language}
            </span>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={language}
              onChange={(_, value) => value && setLanguage(value)}
              aria-labelledby={languageLabelId}
            >
              {languages.map((option) => (
                <ToggleButton
                  key={option.value}
                  value={option.value}
                  lang={option.value}
                  aria-label={option.label}
                  sx={{ px: 1.5, py: 0.25, fontSize: 13, fontWeight: 600, lineHeight: 1.6 }}
                >
                  {option.short}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
        )}
      </Popover>
    </>
  );
}
