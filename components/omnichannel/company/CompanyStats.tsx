import CompanyStatsCard from "@/components/ui/company-stats-card";
import { MyTargetCompaniesSummary } from "@/lib/types/company-intelligence";
import { useT } from "@/lib/hooks/useT";
import { dateLocale } from "@/lib/utils/language";

interface CompanyStatsProps {
  summary?: MyTargetCompaniesSummary;
}

export default function CompanyStats({ summary }: CompanyStatsProps) {
  const { t, language } = useT();
  const text = t.companies.stats;
  const locale = dateLocale(language);
  const data = [
    {
      title: text.total,
      value: summary?.total_companies.toLocaleString(locale) || "0",
      subtitle: text.totalHint
    },
    {
      title: text.newThisWeek,
      value: summary?.new_this_week.toLocaleString(locale) || "0",
      subtitle: text.newThisWeekHint
    },
    {
      title: text.active,
      value: summary?.active_recent.toLocaleString(locale) || "0",
      subtitle: text.activeHint,
    },
    {
      title: text.connections,
      value: summary ? `${summary.active_percentage}%` : "0%",
      subtitle: text.connectionsHint
    },
  ];

  return (
    <>
      {data.map((item, index) => (
        <CompanyStatsCard key={index} title={item.title} value={item.value} subtitle={item.subtitle} />
      ))}
    </>
  );
}
