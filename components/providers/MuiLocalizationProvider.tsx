"use client";

import React, { useMemo } from "react";
import { LocalizationProvider } from "@mui/x-date-pickers";
import type { LocalizationProviderProps } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFnsV3";
import { useT } from "@/lib/hooks/useT";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";
import type { Dictionary } from "@/lib/constants/i18n";
import type { Locale } from "date-fns";

// The calendar's own texts in Indonesian (MUI has no Indonesian pack). English
// gets none: MUI's built-in English is the text the app shows today.
function calendarText(text: Dictionary["common"]["calendar"]): LocalizationProviderProps<Date, Locale>["localeText"] {
  return {
    previousMonth: text.previousMonth,
    nextMonth: text.nextMonth,
    openPreviousView: text.openPreviousView,
    openNextView: text.openNextView,
    calendarViewSwitchingButtonAriaLabel: (view) => (view === "year" ? text.yearViewOpen : text.calendarViewOpen),
    start: text.start,
    end: text.end,
    cancelButtonLabel: text.cancel,
    clearButtonLabel: text.clear,
    okButtonLabel: text.ok,
    todayButtonLabel: text.today,
    datePickerToolbarTitle: text.selectDate,
    dateTimePickerToolbarTitle: text.selectDateTime,
    timePickerToolbarTitle: text.selectTime,
    fieldClearLabel: text.clearValue,
    dateTableLabel: text.pickDate,
    timeTableLabel: text.pickTime,
  };
}

/** Every MUI date picker in the app: month and day names, and the calendar's
 *  buttons, in the chosen language. */
export function MuiLocalizationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t, language } = useT();
  const localeText = useMemo(
    () => (language === "id" ? calendarText(t.common.calendar) : undefined),
    [language, t],
  );
  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      adapterLocale={dateFnsLocale(language)}
      localeText={localeText}
    >
      {children}
    </LocalizationProvider>
  );
}
