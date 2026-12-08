"use client";

import { cn } from "@/lib/utils";
import {
  Box,
  IconButton,
  Button as MuiButton,
  Popover,
  styled,
  Typography,
} from "@mui/material";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { PickersDay, PickersDayProps } from "@mui/x-date-pickers/PickersDay";
import { format, isSameDay, isWithinInterval, startOfDay } from "date-fns";
import { Calendar as CalendarIcon, ChevronDown, X } from "lucide-react";
import React, { useMemo, useState } from "react";
import { themed } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

// --- Design Tokens ---
// themed(): the light colour as is, a dark one in dark mode.
const INPUT_BG = themed("field", "#FAFAF6");
const INPUT_BG_WHITE = themed("field", "white");
const BORDER_COLOR = themed("line", "#D1D5DB");
const FOCUS_COLOR = "#5479EE";
const PRIMARY_COLOR = "#2563eb";

// --- Types ---
export type DatePickerValue = Date | null | [Date | null, Date | null];

interface AppDatePickerProps {
  label?: string;
  placeholder?: string;
  value?: DatePickerValue;
  onChange?: (value: DatePickerValue) => void;
  mode?: "single" | "range";
  fullWidth?: boolean;
  className?: string;
  isBgWhite?: boolean;
  error?: boolean;
  helperText?: string;
  /** Earliest day that can be picked; earlier days are disabled. */
  minDate?: Date;
  maxDate?: Date;
}

// --- Styled Components ---
const TriggerButton = styled(Box, {
  shouldForwardProp: (prop) => prop !== "isBgWhite" && prop !== "isFocused" && prop !== "isError",
})<{ isBgWhite?: boolean; isFocused?: boolean; isError?: boolean }>(
  ({ isBgWhite, isFocused, isError }) => ({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: isBgWhite ? INPUT_BG_WHITE : INPUT_BG,
    border: `1px solid ${isError ? "#EF4444" : isFocused ? FOCUS_COLOR : BORDER_COLOR}`,
    borderRadius: "8px",
    padding: "10px 14px",
    cursor: "pointer",
    transition: "all 0.2s ease",
    minHeight: "48px",
    width: "100%",
    boxShadow: isError ? "none" : isFocused ? `0 0 0 2px ${FOCUS_COLOR}33` : "none",
    "&:hover": {
      borderColor: isError ? "#EF4444" : isFocused ? FOCUS_COLOR : themed("muted", "#9CA3AF"),
    },
  }),
);

// Custom PickersDay for range selection
const CustomPickersDay = styled(PickersDay, {
  shouldForwardProp: (prop) =>
    prop !== "isSelected" &&
    prop !== "isStart" &&
    prop !== "isEnd" &&
    prop !== "isInRange",
})<{
  isSelected?: boolean;
  isStart?: boolean;
  isEnd?: boolean;
  isInRange?: boolean;
}>(({ theme, isSelected, isStart, isEnd, isInRange }) => ({
  ...(isInRange && {
    borderRadius: 0,
    backgroundColor: `${PRIMARY_COLOR}1A`, // light blue background for range
    "&:hover": {
      backgroundColor: `${PRIMARY_COLOR}33`,
    },
  }),
  ...(isStart && {
    borderTopLeftRadius: "50%",
    borderBottomLeftRadius: "50%",
    backgroundColor: PRIMARY_COLOR,
    color: "white",
    "&:hover": {
      backgroundColor: PRIMARY_COLOR,
    },
  }),
  ...(isEnd && {
    borderTopRightRadius: "50%",
    borderBottomRightRadius: "50%",
    backgroundColor: PRIMARY_COLOR,
    color: "white",
    "&:hover": {
      backgroundColor: PRIMARY_COLOR,
    },
  }),
  ...(isSelected &&
    !isStart &&
    !isEnd && {
    backgroundColor: PRIMARY_COLOR,
    color: "white",
    "&:hover": {
      backgroundColor: PRIMARY_COLOR,
    },
  }),
}));

export const AppDatePicker: React.FC<AppDatePickerProps> = ({
  label,
  placeholder: placeholderProp,
  value,
  onChange,
  mode = "single",
  fullWidth = true,
  className,
  isBgWhite = false,
  error,
  helperText,
  minDate,
  maxDate,
}) => {
  const { t, language } = useT();
  const text = t.common.datePicker;
  const placeholder = placeholderProp ?? text.placeholder;
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null);

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);
  const id = open ? "datepicker-popover" : undefined;

  const handleDateChange = (newDate: Date | null) => {
    if (!newDate) return;

    if (mode === "single") {
      onChange?.(newDate);
      handleClose();
    } else {
      // Range mode
      const [start, end] = Array.isArray(value) ? value : [null, null];

      if (!start || (start && end)) {
        // Start new range
        onChange?.([newDate, null]);
      } else {
        // Complete the range
        if (newDate < start) {
          onChange?.([newDate, start]);
        } else {
          onChange?.([start, newDate]);
        }
        // handleClose(); // Keep open to see the range? Usually users want it closed but let's see.
      }
    }
  };

  const dayRenderer = (props: PickersDayProps<Date>) => {
    if (mode === "single") {
      return <PickersDay {...props} />;
    }

    const [start, end] = Array.isArray(value) ? value : [null, null];
    const currentDay = startOfDay(props.day);

    const isStart = start ? isSameDay(currentDay, startOfDay(start)) : false;
    const isEnd = end ? isSameDay(currentDay, startOfDay(end)) : false;
    const isInRange =
      start && end
        ? isWithinInterval(currentDay, {
          start: startOfDay(start),
          end: startOfDay(end),
        })
        : false;

    return (
      <CustomPickersDay
        {...(props as any)}
        isStart={isStart}
        isEnd={isEnd}
        isInRange={isInRange}
        isSelected={isStart || isEnd}
      />
    );
  };

  const displayText = useMemo(() => {
    // "07 Des 2026" in Indonesian, "07 Dec 2026" in English.
    const locale = dateFnsLocale(language);
    const show = (date: Date, pattern: string) => format(date, pattern, { locale });
    if (!value) return placeholder;

    if (mode === "single") {
      if (value instanceof Date) {
        return show(value, "dd MMM yyyy");
      }
      return placeholder;
    } else {
      const [start, end] = Array.isArray(value) ? value : [null, null];
      if (!start) return placeholder;
      if (!end) return `${show(start, "dd MMM yyyy")} - ...`;
      return `${show(start, "dd MMM")} - ${show(end, "dd MMM yyyy")}`;
    }
  }, [value, mode, placeholder, language]);

  const hasValue = useMemo(() => {
    if (!value) return false;
    if (mode === "single") return value instanceof Date;
    if (Array.isArray(value)) return !!value[0];
    return false;
  }, [value, mode]);

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange?.(mode === "single" ? null : [null, null]);
  };

  return (
    <Box
      className={cn("flex flex-col gap-1.5", className)}
      sx={{ width: fullWidth ? "100%" : "auto" }}
    >
      {label && (
        <Typography variant="body2" sx={{ fontWeight: 500, color: themed("muted", "#6B7280") }}>
          {label}
        </Typography>
      )}

      <TriggerButton
        onClick={handleClick}
        isBgWhite={isBgWhite}
        isFocused={open}
        isError={error}
      >
        <Box className="flex items-center gap-2 overflow-hidden">
          <CalendarIcon size={18} className="text-gray-400 shrink-0" />
          <Typography
            variant="body2"
            noWrap
            sx={{
              color: hasValue ? themed("text", "#111827") : themed("muted", "#9CA3AF"),
              fontSize: "0.875rem",
            }}
          >
            {displayText}
          </Typography>
        </Box>
        <Box className="flex items-center gap-1">
          {hasValue && (
            <IconButton
              size="small"
              onClick={handleClear}
              aria-label={text.clear}
              sx={{ p: 0.5, "&:hover": { color: "#EF4444" } }}
            >
              <X size={14} />
            </IconButton>
          )}
          <ChevronDown
            size={18}
            className={cn(
              "text-gray-500 transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        </Box>
      </TriggerButton>
      {helperText && (
        <Typography
          variant="caption"
          sx={{
            color: "#EF4444",
            mt: 0.5,
            display: "block",
            fontSize: "0.75rem",
          }}
        >
          {helperText}
        </Typography>
      )}

      <Popover
        id={id}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "left",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "left",
        }}
        PaperProps={{
          sx: {
            mt: 1,
            borderRadius: "12px",
            boxShadow:
              "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
            border: `1px solid ${themed("raised", "#E5E7EB")}`,
          },
        }}
      >
        <Box sx={{ p: 1 }}>
          <DateCalendar
            value={mode === "single" ? (value as Date) : null}
            onChange={handleDateChange}
            minDate={minDate}
            maxDate={maxDate}
            slots={{
              day: dayRenderer,
            }}
            sx={{
              "& .MuiPickersDay-root.Mui-selected": {
                backgroundColor: PRIMARY_COLOR,
                "&:hover": {
                  backgroundColor: PRIMARY_COLOR,
                },
              },
            }}
          />
          {mode === "range" && (
            <Box className="px-4 pb-3 flex justify-between items-center border-t border-gray-100 pt-3">
              <Typography variant="caption" color="textSecondary">
                {text.rangeHint}
              </Typography>
              <MuiButton
                size="small"
                onClick={handleClose}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                {text.done}
              </MuiButton>
            </Box>
          )}
        </Box>
      </Popover>
    </Box>
  );
};
