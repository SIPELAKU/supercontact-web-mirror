"use client";

import { Box, Typography } from "@mui/material";
import { en, type Dictionary } from "@/lib/constants/i18n/en";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

// Centered placeholder rendered inside a ChartCard when the series array
// for a chart comes back empty - keeps cards from showing a bare axis grid.
export function ChartEmptyState({ height = 260 }: { height?: number }) {
    const { t } = useT();
    return (
        <Box
            sx={{
                height,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}
        >
            <Typography variant="body2" sx={{ color: "text.disabled" }}>
                {t.supportAnalytics.noData}
            </Typography>
        </Box>
    );
}

// Null-safe minutes formatter: null/undefined -> null (caller renders the
// em dash), under an hour -> "42m", otherwise -> "3h 24m". `units` are the
// words of the app language (supportAnalytics.duration), English by default.
export function formatMinutes(
    value: number | null | undefined,
    units: Dictionary["supportAnalytics"]["duration"] = en.supportAnalytics.duration,
): string | null {
    if (value === null || value === undefined || Number.isNaN(value)) return null;
    const total = Math.round(value);
    if (total < 60) return formatText(units.minutes, { m: total });
    const hours = Math.floor(total / 60);
    const mins = total % 60;
    return formatText(units.hoursMinutes, { h: hours, m: mins });
}

// Shared em dash for null-safe cells/stats.
export const DASH = "—";
