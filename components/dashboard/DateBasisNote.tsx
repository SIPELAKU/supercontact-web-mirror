"use client";

// components/dashboard/DateBasisNote.tsx
//
// Which deal date a page counts by, under its Filters title. The Dashboard
// (and its Export) counts a deal on the day it last changed; the Analytics
// Dashboard on its expected close date. The two can show different figures
// for the same period, on purpose (BE, 2026-12-29), and this says why.

import { Typography } from "@mui/material";
import { Info } from "lucide-react";

export default function DateBasisNote({ text }: { text: string }) {
  return (
    <Typography
      variant="body2"
      color="text.secondary"
      sx={{ display: "flex", alignItems: "flex-start", gap: 1, mb: 2 }}
    >
      <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
      <span>{text}</span>
    </Typography>
  );
}
