"use client";

// components/email-marketing/OverviewClient.tsx
//
// The module's front door. `/email-marketing` used to 404: the route was in
// middleware's protected list and the sidebar had three children, but no page
// existed at the parent path.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Paper, Skeleton, Typography } from "@mui/material";
import { format } from "date-fns";
import {
  ArrowRight,
  ListChecks,
  Mail,
  MailOpen,
  Plus,
  Send,
  Users,
} from "lucide-react";

import PageHeader from "@/components/ui/page-header";
import { PageTour } from "@/components/tour/PageTour";
import { TourButton } from "@/components/tour/TourButton";
import { EMAIL_OVERVIEW_PREVIEWS } from "@/components/tour/previews/EmailOverviewPreviews";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { useEmailMarketingOverview } from "@/lib/hooks/useEmailMarketingOverview";
import { useCampaigns } from "@/lib/hooks/useCampaigns";
import { campaignStatusChipColor } from "@/lib/constants/campaign-status";
import { Chip } from "@mui/material";
import { useT } from "@/lib/hooks/useT";
import { usePageTour } from "@/lib/hooks/usePageTour";
import { EMAIL_OVERVIEW_EMPTY_TOUR, EMAIL_OVERVIEW_TOUR } from "@/lib/tours/emailOverview";
import { dateLocale, formatText, pluralText } from "@/lib/utils/language";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  isLoading,
  tour,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ElementType;
  href?: string;
  isLoading: boolean;
  /** Its `data-tour` name, for the page guide. */
  tour: string;
}) {
  const body = (
    <Paper
      variant="outlined"
      data-tour={tour}
      sx={{
        p: 2.5,
        borderRadius: 3,
        height: "100%",
        display: "flex",
        alignItems: "flex-start",
        gap: 2,
        transition: "border-color .2s, box-shadow .2s",
        ...(href
          ? {
              "&:hover": {
                borderColor: "primary.main",
                boxShadow: "0 2px 10px rgba(0,0,0,.05)",
              },
            }
          : {}),
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: 2,
          display: "grid",
          placeItems: "center",
          bgcolor: "primary.light",
          color: "primary.main",
          flexShrink: 0,
        }}
      >
        <Icon size={20} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: 500 }}>
          {label}
        </Typography>
        {isLoading ? (
          <Skeleton width={80} height={36} />
        ) : (
          <Typography
            variant="h5"
            sx={{ fontWeight: 700, lineHeight: 1.2, fontVariantNumeric: "tabular-nums" }}
          >
            {value}
          </Typography>
        )}
        {hint && !isLoading && (
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {hint}
          </Typography>
        )}
      </Box>
    </Paper>
  );

  return href ? (
    <Link href={href} style={{ textDecoration: "none", color: "inherit" }}>
      {body}
    </Link>
  ) : (
    body
  );
}

export default function OverviewClient() {
  const router = useRouter();
  const { t, language, nav } = useT();
  const text = t.emailOverview;
  const locale = dateLocale(language);
  const { data, isLoading, isError, refetch } = useEmailMarketingOverview();
  const overview = data?.data;

  // Reuses the campaigns list endpoint rather than duplicating "latest N" on
  // the server — same data, one contract.
  const { data: recentData, isLoading: isLoadingRecent } = useCampaigns(
    1,
    5,
    "",
    undefined,
    "created_at",
    "desc"
  );
  const recent = recentData?.data?.campaigns || [];
  const hasLoaded = !isLoading && !isLoadingRecent;
  const tour = usePageTour(recent.length === 0 ? EMAIL_OVERVIEW_EMPTY_TOUR : EMAIL_OVERVIEW_TOUR, { ready: hasLoaded });

  const rate = (value: number | null | undefined) =>
    value === null || value === undefined
      ? "—"
      : `${value.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={nav("Email Marketing")}
        description={text.description}
        breadcrumbs={[{ label: nav("Email Marketing") }]}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        actions={
          <AppButton
            data-tour="email-add-campaign"
            variantStyle="primary"
            startIcon={<Plus size={16} />}
            onClick={() => router.push("/email-marketing/campaigns/new")}
          >
            {text.addCampaign}
          </AppButton>
        }
      />

      {isError ? (
        <EmptyState
          icon={Mail}
          title={text.loadFailedTitle}
          description={text.loadFailedDescription}
          action={{ label: text.tryAgain, onClick: () => refetch() }}
        />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              lg: "repeat(4, 1fr)",
            },
            gap: 2,
          }}
        >
          <StatCard
            label={text.stats.subscribers}
            value={(overview?.total_subscribers ?? 0).toLocaleString(locale)}
            icon={Users}
            href="/email-marketing/subscribers"
            isLoading={isLoading}
            tour="email-stat-audience"
          />
          <StatCard
            label={text.stats.mailingLists}
            value={(overview?.total_mailing_lists ?? 0).toLocaleString(locale)}
            icon={ListChecks}
            href="/email-marketing/mailing-lists"
            isLoading={isLoading}
            tour="email-stat-audience"
          />
          <StatCard
            label={text.stats.sent30}
            value={(overview?.campaigns_sent_last_30_days ?? 0).toLocaleString(locale)}
            hint={pluralText(text.stats.totalCampaigns, overview?.total_campaigns ?? 0, locale)}
            icon={Send}
            href="/email-marketing/campaigns"
            isLoading={isLoading}
            tour="email-stat-sent"
          />
          <StatCard
            label={text.stats.openRate30}
            value={rate(overview?.open_rate_last_30_days)}
            hint={
              overview?.open_rate_all_time !== null &&
              overview?.open_rate_all_time !== undefined
                ? formatText(text.stats.allTime, {
                    rate: rate(overview.open_rate_all_time),
                    count: overview.delivered_all_time.toLocaleString(locale),
                  })
                : text.stats.noDelivery
            }
            icon={MailOpen}
            isLoading={isLoading}
            tour="email-stat-open-rate"
          />
        </Box>
      )}

      <Paper
        variant="outlined"
        data-tour={recent.length === 0 ? "email-latest-empty" : undefined}
        sx={{ borderRadius: 3, overflow: "hidden" }}
      >
        <Box
          data-tour={recent.length > 0 ? "email-latest-head" : undefined}
          sx={{
            px: 3,
            py: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
            {text.latest}
          </Typography>
          <AppButton
            variantStyle="text"
            endIcon={<ArrowRight size={16} />}
            onClick={() => router.push("/email-marketing/campaigns")}
          >
            {text.viewAll}
          </AppButton>
        </Box>

        {isLoadingRecent ? (
          <Box sx={{ p: 3 }}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={44} />
            ))}
          </Box>
        ) : recent.length === 0 ? (
          <Box sx={{ p: 2 }}>
            <EmptyState
              icon={Mail}
              title={text.emptyTitle}
              description={text.emptyDescription}
              action={{
                label: text.addCampaign,
                onClick: () => router.push("/email-marketing/campaigns/new"),
                icon: <Plus size={16} />,
              }}
            />
          </Box>
        ) : (
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {recent.map((campaign) => (
              <Box
                key={campaign.id}
                component="li"
                data-tour="email-latest-row"
                sx={{
                  px: 3,
                  py: 1.75,
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  borderTop: "1px solid",
                  borderColor: "divider",
                  "&:first-of-type": { borderTop: "none" },
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {campaign.subject}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "text.secondary" }}>
                    {campaign.sent_at
                      ? formatText(text.sentAt, {
                          date: format(new Date(campaign.sent_at), "dd MMM yyyy, HH:mm", {
                            locale: dateFnsLocale(language),
                          }),
                        })
                      : text.notSent}
                    {" · "}
                    {pluralText(text.recipients, campaign.total_target ?? 0, locale)}
                  </Typography>
                </Box>
                <Chip
                  data-tour="email-campaign-status"
                  size="small"
                  label={campaign.status}
                  color={campaignStatusChipColor(campaign.status)}
                />
              </Box>
            ))}
          </Box>
        )}
      </Paper>
      <PageTour tour={tour} text={t.tour.emailOverview} previews={EMAIL_OVERVIEW_PREVIEWS} />
    </div>
  );
}
