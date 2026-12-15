"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Box, Stack, Typography } from "@mui/material";
import { CalendarToday, CheckCircle, Email, LocationOn, Lock, Person, Phone, Star } from "@mui/icons-material";
import { fetchProfile } from "@/lib/api";
import { useAuth } from "@/lib/context/AuthContext";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText } from "@/lib/utils/language";
import { formatJoinedDate } from "@/lib/utils/profileFormat";
import { AppButton } from "../ui/app-button";
import PageHeader from "../ui/page-header";
import { ProfileHeroCard } from "./ProfileHeroCard";
import { ProfileInfoCard } from "./ProfileInfoCard";

const iconSx = { color: "text.secondary", fontSize: 20 };

export default function ProfileClient() {
  const router = useRouter();
  const { getToken } = useAuth();
  const { t, language } = useT();
  const text = t.profile;
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error('No authentication token');
        const res = await fetchProfile(token);
        if (res.success) {
          setProfile(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) return <Box p={4}>{text.loading}</Box>;

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <Stack spacing={4}>
        <PageHeader
          title={text.title}
          breadcrumbs={[{ label: text.home, href: "/" }, { label: text.title }]}
        />

        <ProfileHeroCard
          name={profile?.fullname || text.noName}
          avatarUrl={profile?.avatar_url || "/assets/Avatar-profile.png"}
          meta={[
            { icon: <Person fontSize="small" />, text: profile?.role || text.noRole },
            { icon: <LocationOn fontSize="small" />, text: profile?.country || text.noLocation },
            { icon: <CalendarToday fontSize="small" />, text: formatText(text.joined, { date: formatJoinedDate(profile?.joined_date, dateLocale(language)) }) },
          ]}
          action={
            <AppButton startIcon={<Lock />} onClick={() => router.push('/profile-user-setting')} variantStyle={"primary"}>
              {text.settings}
            </AppButton>
          }
        />

        <ProfileInfoCard
          sections={[
            {
              heading: text.about,
              rows: [
                { icon: <Person sx={iconSx} />, label: text.fullName, value: profile?.fullname || "-" },
                {
                  icon: <CheckCircle sx={iconSx} />,
                  label: text.status,
                  value: (
                    <Typography variant="body2" fontWeight={600} color="success.main">
                      {text.active}
                    </Typography>
                  ),
                },
                { icon: <Star sx={iconSx} />, label: text.role, value: profile?.role || text.noRole },
                { icon: "🏳️", label: text.country, value: profile?.country || "-" },
                { icon: "🌐", label: text.language, value: profile?.language || "English" },
              ],
            },
            {
              heading: text.contacts,
              rows: [
                { icon: <Phone sx={iconSx} />, label: text.contact, value: profile?.phone || "-" },
                { icon: <Email sx={iconSx} />, label: text.email, value: profile?.email || "-" },
                { icon: "💬", label: "Skype", value: profile?.skype || "-" },
              ],
            },
          ]}
        />
      </Stack>
    </div>
  );
}
