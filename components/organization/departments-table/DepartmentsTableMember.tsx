"use client";

import React, { useMemo } from "react";
import { Avatar, Box } from "@mui/material";
import { SuperTable, MRT_ColumnDef, SuperTableState } from "@/components/ui/super-table";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Users, Plus, Trash2 } from "lucide-react";

// Hoisted out of the column def, where it lived as `filterSelectOptions`.
// These are the positions the member list can be filtered by.
const MEMBER_POSITIONS = [
  "Brand Manager", "Content Writer", "Customer Service", "Data Analyst",
  "Finance Manager", "HR Manager", "IT Support", "Marketing Manager",
  "Operations Manager", "Product Manager", "Sales Manager",
  "Software Engineer", "UI/UX Designer", "Business Development",
];

interface FormattedMember {
  id: string;
  fullName: string;
  email: string;
  position: string;
  status: string;
  avatar_initial: string;
  id_employee: string;
  department_id: string;
}

interface DepartmentsTableMemberProps {
  members: FormattedMember[];
  isLoading: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onAdd?: () => void;
  rowCount?: number;
  departmentId: string;
  onStateChange?: (state: SuperTableState) => void;
  onExportRequest?: (params: any) => Promise<FormattedMember[]>;
  onDelete: (departmentId: string, memberId: string) => void;
  onBulkDelete?: (members: FormattedMember[], clearSelection: () => void) => Promise<void>;
  isBulkDeleting?: boolean;
  renderTopLeftToolbar?: () => React.ReactNode;
}

type StatusLabels = { active: string; pending: string; inactive: string };

const getStatusBadge = (status: string, labels: StatusLabels) => {
  const s = status.toLowerCase();
  if (s === "active") return <span className="rounded-full px-3 py-1 text-xs capitalize bg-green-100 text-green-700">{labels.active}</span>;
  if (s === "pending") return <span className="rounded-full px-3 py-1 text-xs capitalize bg-yellow-100 text-yellow-700">{labels.pending}</span>;
  if (s === "inactive") return <span className="rounded-full px-3 py-1 text-xs capitalize bg-gray-100 text-gray-500">{labels.inactive}</span>;
  return <span className="rounded-full px-3 py-1 text-xs capitalize bg-gray-100 text-gray-500">{status}</span>;
};

export default function DepartmentsTableMember({
  members,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onAdd,
  rowCount = 0,
  departmentId,
  onStateChange,
  onExportRequest,
  onDelete,
  onBulkDelete,
  isBulkDeleting = false,
  renderTopLeftToolbar,
}: DepartmentsTableMemberProps) {
  const { t } = useT();
  const { users } = t;
  const text = t.organization.members;
  const statusLabels = useMemo<StatusLabels>(() => ({
    active: users.filters.statuses.Active,
    pending: users.filters.statuses.Pending,
    inactive: text.inactive,
  }), [users, text]);
  const columns = useMemo<MRT_ColumnDef<FormattedMember>[]>(() => [
    {
      id: "user",
      accessorFn: (row) => row.fullName,
      header: users.columns.user,
      enableColumnFilter: false,
      Cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar sx={{ backgroundColor: "#dbeafe", color: "#2563eb", width: 32, height: 32 }}>
            {row.original.avatar_initial}
          </Avatar>
          <div className="flex flex-col">
            <span className="font-medium">{row.original.fullName}</span>
            <span className="text-xs text-gray-500">{row.original.email}</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "position",
      header: users.columns.position,
      Cell: ({ row }) => (
        <span className="capitalize">{row.original.position}</span>
      ),
    },
    {
      accessorKey: "id_employee",
      header: "ID",
      enableColumnFilter: false,
    },
    {
      accessorKey: "status",
      header: users.columns.status,
      Cell: ({ row }) => getStatusBadge(row.original.status, statusLabels),
    },
  ], [users, statusLabels]);

  return (
    <Box sx={{ width: "100%", overflowX: "auto" }} className="super-table-container">
      <SuperTable<FormattedMember>
        tableId="department-members-table"
        data={members}
        columns={columns}
        rowCount={rowCount}
        manualFiltering={true}
        manualPagination={true}
        manualSorting={true}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={onRetry}
        renderEmptyState={() => (
          <EmptyState
            icon={Users}
            title={text.empty}
            description={text.emptyDescription}
            action={
              onAdd
                ? { label: text.add, onClick: onAdd, icon: <Plus size={16} /> }
                : undefined
            }
          />
        )}
        onStateChange={onStateChange}
        onExportRequest={onExportRequest}
        renderTopLeftToolbar={renderTopLeftToolbar}
        rowActions={[
          {
            id: "delete",
            label: users.delete,
            icon: <Trash2 size={16} />,
            destructive: true,
            onClick: (row) => onDelete(departmentId, row.id),
          },
        ]}
        renderBulkActions={onBulkDelete ? ({ selectedRows, clearSelection }) => (
          <AppButton
            variantStyle="danger"
            disabled={isBulkDeleting}
            onClick={() => {
              onBulkDelete(
                selectedRows as FormattedMember[],
                clearSelection
              );
            }}
          >
            {isBulkDeleting
              ? users.deleting
              : formatText(users.deleteSelected, { count: selectedRows.length })}
          </AppButton>
        ) : undefined}
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        filters={[
          {
            id: "position",
            label: users.columns.position,
            type: "select",
            options: MEMBER_POSITIONS.map((v) => ({ value: v, label: v })),
          },
          {
            id: "status",
            label: users.columns.status,
            type: "select",
            options: [
              { value: "Active", label: statusLabels.active },
              { value: "Pending", label: statusLabels.pending },
              { value: "Inactive", label: statusLabels.inactive },
            ],
          },
        ]}
        features={{
          pagination: true,
          globalFilter: true,
          // (filters moved to the declarative `filters` prop)
          sorting: true,
          urlSync: true,
          rowSelection: "multi",
          export: { excel: true, csv: true },
          densityToggle: true,
          fullScreenToggle: true,
        }}
      />
    </Box>
  );
}
