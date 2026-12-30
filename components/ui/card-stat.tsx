"use client";

import React from "react";

import Avatar from "@mui/material/Avatar";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { CircularProgress } from "@mui/material";
import { darkTint } from "@/lib/constants/theme";
import { statTrendSign, statTrendTone, type StatTrend } from "@/lib/utils/statTrend";

export type UserStatType = {
  title: string;
  stats: React.ReactNode;
  avatarIcon: React.ElementType;
  avatarColor?: string;
  avatarBgColor?: string;
  /** The change against the previous period. "neutral" = no change: grey,
   *  without a sign. Leave both out for a card with nothing to compare. */
  trend?: StatTrend;
  trendNumber?: string;
  /** For a figure where less is better, such as a resolution time: a rise
   *  is then red and a fall green. The sign still follows the direction. */
  lowerIsBetter?: boolean;
  subtitle: string;
  isLoading?: boolean;
};

const CardStatistik = (props: UserStatType) => {
  const {
    title,
    stats,
    avatarIcon: Icon,
    avatarColor = "#64748b",
    avatarBgColor = "#fff",
    trend = "neutral",
    trendNumber,
    lowerIsBetter = false,
    subtitle,
    isLoading,
  } = props;
  const tone = statTrendTone(trend, lowerIsBetter);

  return (
    <Card
      sx={{
        width: "100%",
        height: "100%",
        borderRadius: "12px",
        boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.05)",
      }}
    >
      <CardContent className="flex justify-between items-start h-full">
        <div className="flex flex-col gap-2 flex-1 min-w-0 pr-2">
          <Typography
            variant="body2"
            sx={{ color: "text.secondary", fontWeight: 500 }}
          >
            {title}
          </Typography>

          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: "text.primary",
              mb: 0.5,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              fontSize: { xs: "1.25rem", sm: "1.1rem", md: "1.2rem", lg: "1.1rem", xl: "1.25rem" },
            }}
          >
            {isLoading ? <CircularProgress size={20} /> : stats}
          </Typography>

          <div className="flex items-center gap-2 flex-wrap">
            {trendNumber !== undefined && (
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  color: tone === "bad" ? "error.main" : tone === "good" ? "success.main" : "text.secondary",
                }}
              >
                {isLoading ? (
                  <CircularProgress size={20} />
                ) : (
                  `(${statTrendSign(trend)}${trendNumber})`
                )}
              </Typography>
            )}
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              {subtitle}
            </Typography>
          </div>
        </div>

        <Avatar
          sx={{
            width: 48,
            height: 48,
            backgroundColor: avatarBgColor,
            color: avatarColor,
            borderRadius: "12px",
            flexShrink: 0,
            // The pastel tile glows on a dark card; a faint tint of the icon colour instead.
            ".dark &": { backgroundColor: darkTint(avatarColor) },
          }}
        >
          <Icon size={24} />
        </Avatar>
      </CardContent>
    </Card>
  );
};

export default CardStatistik;
