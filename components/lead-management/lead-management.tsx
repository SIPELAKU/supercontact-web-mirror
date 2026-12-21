"use client";

import { DataTable } from "./lead-management-table/data-table";
import KanbanView from "./lead-management-table/kanban-view";
import { useViewMode } from "@/lib/hooks/useLeadStore";
import { useLeads } from "@/lib/hooks/useLeads";
import { Tab, Tabs, Box, CircularProgress } from "@mui/material";
import AddLeadForm from "@/components/lead-management/add-lead-form";
import { Lead } from "@/lib/models/types";
import { useState, useMemo, useCallback, useRef } from "react";
import type { SuperTableState } from "@/components/ui/super-table";
import { themed } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

export default function LeadManagement() {
  const { viewMode, setViewMode } = useViewMode();
  const { t } = useT();
  const text = t.leads;

  const { data: leadsResponse, isLoading, error, refetch } = useLeads(1, 100);
  const leadsRaw = leadsResponse?.data?.leads;
  const leads = useMemo(() => leadsRaw || [], [leadsRaw]);

  // --- Shared Filter State dari SuperTable ---
  const [tableColumnFilters, setTableColumnFilters] = useState<
    { id: string; value: unknown }[]
  >([]);

  const prevColumnFilters = useRef<string>('[]');

  const handleTableStateChange = useCallback(
    (state: SuperTableState) => {
      const newFilters = JSON.stringify(state.columnFilters || []);
      if (newFilters !== prevColumnFilters.current) {
        prevColumnFilters.current = newFilters;
        setTableColumnFilters(
          (state.columnFilters || []) as { id: string; value: unknown }[]
        );
      }
    },
    []
  );

  // --- Filtered Leads untuk Kanban (parsing columnFilters dari SuperTable) ---
  const filteredLeads = useMemo(() => {
    let filtered = [...leads];

    for (const filter of tableColumnFilters) {
      const { id, value } = filter;

      if (!value) continue;

      switch (id) {
        case "lead_status":
          if (typeof value === "string" && value) {
            filtered = filtered.filter(
              (l) =>
                l.lead_status?.toLowerCase() === value.toLowerCase()
            );
          }
          break;

        case "lead_source":
          if (typeof value === "string" && value) {
            filtered = filtered.filter(
              (l) =>
                l.lead_source?.toLowerCase() === value.toLowerCase()
            );
          }
          break;

        case "user":
          if (typeof value === "string" && value) {
            filtered = filtered.filter(
              (l) =>
                l.user?.fullname?.trim().toLowerCase() ===
                value.trim().toLowerCase()
            );
          }
          break;

        case "last_contacted": {
          // MRT date-range filter sends [Date | null, Date | null] as value
          const dateFilter = value as [Date | null, Date | null] | undefined;
          if (Array.isArray(dateFilter) && (dateFilter[0] || dateFilter[1])) {
            const [start, end] = dateFilter;
            filtered = filtered.filter((l) => {
              const dateString = l.contact?.last_contacted?.created_at;
              if (!dateString) return false;
              const leadDate = new Date(dateString);
              if (start && leadDate < new Date(start)) return false;
              if (end && leadDate > new Date(end)) return false;
              return true;
            });
          }
          break;
        }
      }
    }

    return filtered;
  }, [leads, tableColumnFilters]);

  return (
    <div className="w-full">
      {/* Toolbar: Tabs + Add Lead */}
      <Box
        sx={{
          p: 2,
          px: 3,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 2,
        }}
      >
        <Tabs
          data-tour="lead-views"
          value={viewMode}
          onChange={(_, val) =>
            setViewMode(val as "table-view" | "kanban-view")
          }
          sx={{
            minHeight: "unset",
            padding: "4px",
            backgroundColor: themed("field", "#f0f2f5"),
            borderRadius: "8px",
            "& .MuiTabs-indicator": {
              display: "none",
            },
          }}
        >
          <Tab
            label={text.views.table}
            value="table-view"
            disableRipple
            sx={{
              textTransform: "none",
              fontWeight: 500,
              minHeight: "32px",
              minWidth: "auto",
              padding: "6px 16px",
              borderRadius: "6px",
              fontSize: "14px",
              color: themed("muted", "#64748B"),
              transition: "all 0.2s",
              "&.Mui-selected": {
                color: themed("text", "#0F172A"),
                backgroundColor: themed("raised", "#FFFFFF"),
                boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.06)",
              },
            }}
          />
          <Tab
            label={text.views.kanban}
            value="kanban-view"
            disableRipple
            sx={{
              textTransform: "none",
              fontWeight: 500,
              minHeight: "32px",
              minWidth: "auto",
              padding: "6px 16px",
              borderRadius: "6px",
              fontSize: "14px",
              color: themed("muted", "#64748B"),
              transition: "all 0.2s",
              "&.Mui-selected": {
                color: themed("text", "#0F172A"),
                backgroundColor: themed("raised", "#FFFFFF"),
                boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.06)",
              },
            }}
          />
        </Tabs>
        <AddLeadForm />
      </Box>

      <Box sx={{ p: viewMode === "table-view" ? 0 : 2 }}>
        {viewMode === "table-view" ? (
          // Table view: SuperTable owns loading skeleton, error + retry states
          <DataTable
            initialData={leads}
            isLoading={isLoading}
            isError={!!error}
            errorMessage={error?.message}
            onRetry={() => refetch()}
            onStateChange={handleTableStateChange}
          />
        ) : isLoading ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              height: 120,
            }}
          >
            <CircularProgress size={30} />
          </Box>
        ) : error ? (
          <Box sx={{ p: 6, textAlign: "center", color: "error.main" }}>
            {formatText(text.loadFailed, { message: error.message })}
          </Box>
        ) : (
          <>
            {viewMode === "kanban-view" && (
              <div className="overflow-x-auto">
                <KanbanView
                  data={
                    {
                      ...leadsResponse,
                      data: {
                        ...leadsResponse?.data,
                        leads: filteredLeads,
                      },
                    } as any
                  }
                  isLoading={isLoading}
                  error={error}
                />
              </div>
            )}
          </>
        )}
      </Box>
    </div>
  );
}
