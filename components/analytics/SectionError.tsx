"use client";

import { Box, Button, Typography } from "@mui/material";
import { darkTint } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";
import { getErrorMessage } from "@/lib/utils/errorHandler";

interface SectionErrorProps {
  /** The failed request's error: its API message is shown as is (not translated). */
  error: unknown;
  /** Loads this part again. */
  onRetry: () => void;
  /** This part is being loaded again: the button waits. */
  retrying: boolean;
}

/**
 * One part of the Analytics dashboard could not be loaded: a red box in its
 * place, with the API's message and Coba lagi for that part only. The other
 * parts keep showing. The same colours as the Home page's error box.
 */
export function SectionError({ error, onRetry, retrying }: SectionErrorProps) {
  const { t } = useT();
  const message = getErrorMessage(error, "");
  return (
    <Box
      role="alert"
      sx={{
        borderRadius: "12px",
        border: "1px solid #fecaca",
        bgcolor: "#fef2f2",
        p: 2,
        ".dark &": { borderColor: darkTint("#EF4444", 40), bgcolor: darkTint("#EF4444", 12) },
      }}
    >
      <Typography color="error" variant="body2" fontWeight={600}>
        ⚠️ {t.analyticsDashboard.loadFailed}
      </Typography>
      {message && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, wordBreak: "break-word" }}>
          {message}
        </Typography>
      )}
      <Button size="small" onClick={onRetry} disabled={retrying} sx={{ mt: 1, textTransform: "none" }}>
        {t.dashboard.tryAgain}
      </Button>
    </Box>
  );
}
