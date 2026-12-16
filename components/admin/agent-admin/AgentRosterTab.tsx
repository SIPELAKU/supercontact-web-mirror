"use client";

import { useMemo, useState } from "react";
import { Chip, Tooltip } from "@mui/material";
import { SlidersHorizontal, Star, Users } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import type { AgentRosterItem } from "@/lib/types/agents";
import { useAgentRoster } from "@/lib/hooks/useAgents";
import AgentManageModal from "./AgentManageModal";

interface AgentRosterTabProps {
  /** Gates the per-agent manage action; false = read-only viewer. */
  canManage: boolean;
}

// Roster of every support agent, one row per agent. Search / column filters are
// handled client-side by SuperTable's built-in global filter. Managers get a
// per-row action to edit seat type, capacity and skills.
export default function AgentRosterTab({ canManage }: AgentRosterTabProps) {
  const { t } = useT();
  const agentText = t.ticketSettings.agents;
  const text = agentText.roster;
  const common = t.ticketSettings.common;
  const { data: agents = [], isLoading, isError, refetch } = useAgentRoster();

  // Track the managed agent by id and re-derive from the live roster so its
  // skill chips refresh in place after an assign/remove.
  const [manageId, setManageId] = useState<string | null>(null);
  const manageAgent = useMemo(
    () => agents.find((a) => a.id === manageId) ?? null,
    [agents, manageId]
  );

  const columns = useMemo<MRT_ColumnDef<AgentRosterItem>[]>(
    () => [
      {
        accessorKey: "fullname",
        header: common.name,
        Cell: ({ row }) => (
          <span
            className={
              row.original.is_active ? "font-semibold text-gray-800" : "font-semibold text-gray-400"
            }
          >
            {row.original.fullname}
          </span>
        ),
      },
      {
        accessorKey: "email",
        header: text.columns.email,
        Cell: ({ cell }) => <span className="text-gray-600">{cell.getValue<string>()}</span>,
      },
      {
        accessorKey: "role_name",
        header: text.columns.role,
        Cell: ({ cell }) => {
          const value = cell.getValue<string | null>();
          return value ? (
            <span className="text-gray-700">{value}</span>
          ) : (
            <span className="text-gray-300">—</span>
          );
        },
      },
      {
        id: "seat_type",
        header: text.columns.seat,
        accessorFn: (row) => agentText.seats[row.seat_type === "light" ? "light" : "full"],
        Cell: ({ row }) => {
          const isLight = row.original.seat_type === "light";
          return (
            <Tooltip
              title={isLight ? text.lightSeatHint : text.fullSeatHint}
              arrow
            >
              <span
                className={
                  isLight
                    ? "inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700"
                    : "inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700"
                }
              >
                {isLight ? agentText.seats.light : agentText.seats.full}
              </span>
            </Tooltip>
          );
        },
      },
      {
        id: "skills",
        header: agentText.tabs.skills,
        // Flatten to skill names so the global search can match on them.
        accessorFn: (row) => (row.skills ?? []).map((s) => s.name).join(", "),
        enableSorting: false,
        Cell: ({ row }) => {
          const skills = row.original.skills ?? [];
          if (!skills.length) return <span className="text-gray-300">—</span>;
          return (
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <Chip
                  key={s.id}
                  size="small"
                  label={s.name}
                  sx={{
                    backgroundColor: "#5479EE1A",
                    color: "#5479EE",
                    fontWeight: 500,
                  }}
                />
              ))}
            </div>
          );
        },
      },
      {
        id: "groups",
        header: agentText.tabs.groups,
        // Flatten to group names so the global search can match on them.
        accessorFn: (row) => row.groups.map((g) => g.name).join(", "),
        enableSorting: false,
        Cell: ({ row }) => {
          const groups = row.original.groups;
          if (!groups.length) return <span className="text-gray-300">—</span>;
          return (
            <div className="flex flex-wrap gap-1.5">
              {groups.map((g) => {
                const isLead = g.role === "lead";
                return (
                  <Tooltip
                    key={g.group_id}
                    title={formatText(isLead ? text.leadOf : text.memberOf, { name: g.name })}
                    arrow
                  >
                    <Chip
                      size="small"
                      icon={isLead ? <Star size={12} /> : undefined}
                      label={g.name}
                      sx={
                        isLead
                          ? {
                              backgroundColor: "#FEF3C7",
                              color: "#B45309",
                              fontWeight: 600,
                              "& .MuiChip-icon": { color: "#D97706", marginLeft: "4px" },
                            }
                          : {
                              backgroundColor: "#5479EE1A",
                              color: "#5479EE",
                              fontWeight: 500,
                            }
                      }
                    />
                  </Tooltip>
                );
              })}
            </div>
          );
        },
      },
      {
        accessorKey: "is_active",
        header: text.columns.status,
        Cell: ({ row }) => {
          const active = row.original.is_active;
          return (
            <span
              className={
                active
                  ? "inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700"
                  : "inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500"
              }
            >
              {active ? common.active : common.inactive}
            </span>
          );
        },
      },
    ],
    [agentText, text, common]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
      <p className="text-sm text-gray-500 max-w-2xl">
        {richText(canManage ? text.introManage : text.intro, {
          groups: <span className="font-medium text-gray-700">{agentText.tabs.groups}</span>,
          manage: <span className="font-medium text-gray-700">{text.manageAction}</span>,
        })}
      </p>

      <SuperTable<AgentRosterItem>
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        tableId="agent-roster-table"
        urlKey="roster"
        columns={columns}
        data={agents}
        isLoading={isLoading}
        isError={isError}
        errorMessage={text.loadFailed}
        onRetry={() => refetch()}
        // Class A: the agent record is scalar and has no page of its own, so the
        // row opens the same manage modal the kebab does. Only for managers -
        // the modal below is not even mounted for a read-only viewer.
        onRowClick={canManage ? (row) => setManageId(row.id) : undefined}
        rowActions={[
          {
            id: "manage",
            label: text.manage,
            icon: <SlidersHorizontal size={16} />,
            hidden: () => !canManage,
            onClick: (row) => setManageId(row.id),
          },
        ]}
        renderEmptyState={() => (
          <EmptyState
            icon={Users}
            title={text.empty}
            description={text.emptyDescription}
          />
        )}
        features={{          urlSync: true,
 columnFilters: false }}
      />

      {canManage && (
        <AgentManageModal
          agent={manageAgent}
          open={!!manageId}
          onClose={() => setManageId(null)}
        />
      )}
    </div>
  );
}
