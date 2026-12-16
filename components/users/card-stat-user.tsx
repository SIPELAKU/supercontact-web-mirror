"use client";

import { Users, UserCheck, UserSearch } from "lucide-react";
import Grid from "@mui/material/Grid";

import CardStatistik, { UserStatType } from "../../components/ui/card-stat";
import useManagedUsers from "@/lib/hooks/useManagedUser";
import { useT } from "@/lib/hooks/useT";
import { dateLocale } from "@/lib/utils/language";

const CardStatUser = () => {
  const { t, language } = useT();
  const text = t.users.stats;
  const locale = dateLocale(language);
  const {
    data: usersResponse,
    isLoading,
  } = useManagedUsers(
    1,
    1000,
    "",
    "",
    "",
  );
  const stats = (usersResponse?.data as any)?.stats;

  const totalUsers = stats?.total ?? 0;
  const activeUsers = stats?.active ?? 0;
  const pendingUsers = stats?.pending ?? 0;

  const cardData: UserStatType[] = [
    {
      title: text.total,
      stats: totalUsers.toLocaleString(locale),
      avatarIcon: Users,
      avatarColor: "#5479EE",
      avatarBgColor: "#E4ECFF",
      trend: "positive",
      trendNumber: "0%",
      subtitle: text.total,
    },
    {
      title: text.active,
      stats: activeUsers.toLocaleString(locale),
      avatarIcon: UserCheck,
      avatarColor: "#22c55e",
      avatarBgColor: "#DCFCE7",
      trend: "negative",
      trendNumber: "0%",
      subtitle: text.lastWeek,
    },
    {
      title: text.pending,
      stats: pendingUsers.toLocaleString(locale),
      avatarIcon: UserSearch,
      avatarColor: "#f59e0b",
      avatarBgColor: "#FEF3C7",
      trend: "positive",
      trendNumber: "0%",
      subtitle: text.lastWeek,
    },
  ];

  return (
    <Grid container spacing={3} sx={{ mb: 4 }}>
      {cardData.map((item, i) => (
        <Grid item xs={12} md={4} key={i}>
          <CardStatistik {...item} isLoading={isLoading} />
        </Grid>
      ))}
    </Grid>
  );
};

export default CardStatUser;
