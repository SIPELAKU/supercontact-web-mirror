"use client";

import React, { useMemo } from "react";
import { Avatar, Box } from "@mui/material";
import { SuperTable, MRT_ColumnDef, SuperTableState } from "@/components/ui/super-table";
import { ManageUser } from "@/lib/types/manage-users";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { UserRound, Pencil, Plus, Send, Trash2 } from "lucide-react";

interface TableListUsersProps {
  users: ManageUser[];
  positionOptions?: string[];
  isLoading: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onAdd?: () => void;
  rowCount?: number;
  onStateChange?: (state: SuperTableState) => void;
  onExportRequest?: (params: any) => Promise<ManageUser[]>;
  onEdit: (user: ManageUser) => void;
  onDelete: (user: ManageUser) => void;
  /** Only offered for a user whose invitation is still Pending. */
  onResendInvitation?: (user: ManageUser) => void;
  onBulkDelete?: (users: ManageUser[], clearSelection: () => void) => Promise<void>;
  isBulkDeleting?: boolean;
  renderTopLeftToolbar?: () => React.ReactNode;
}

export default function TableListUsers({
  users,
  positionOptions = [],
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onAdd,
  rowCount = 0,
  onStateChange,
  onExportRequest,
  onEdit,
  onDelete,
  onResendInvitation,
  onBulkDelete,
  isBulkDeleting,
  renderTopLeftToolbar,
}: TableListUsersProps) {
  const { t } = useT();
  const text = t.users;
  const columns = useMemo<MRT_ColumnDef<ManageUser>[]>(() => [
    {
      id: "fullname",
      accessorFn: (row) => row.fullname,
      header: text.columns.user,
      enableColumnFilter: false,
      Cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex items-center gap-3">
            <Avatar sx={{ backgroundColor: "#dbeafe", color: "#2563eb" }}>
              {user.fullname.charAt(0).toUpperCase()}
            </Avatar>
            <div className="flex flex-col">
              <span className="font-medium text-gray-900">{user.fullname}</span>
              <span className="text-xs text-gray-500">{user.email}</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "position",
      header: text.columns.position,
      Cell: ({ cell }) => (
        <span className="capitalize">{cell.getValue<string>()}</span>
      )
    },
    {
      accessorKey: "employee_code",
      header: text.columns.employeeId,
      enableColumnFilter: false,
    },
    {
      accessorKey: "status",
      header: text.columns.status,
      Cell: ({ cell }) => {
        const val = cell.getValue<string>();
        return (
          <span
            className={`rounded-full px-3 py-1 text-xs capitalize ${
              val === "Active"
                ? "bg-green-100 text-green-700"
                : val === "Pending"
                ? "bg-yellow-100 text-yellow-700"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            {val}
          </span>
        );
      },
    },
  ], [positionOptions, text]);

  return (
    <Box sx={{ width: "100%", overflowX: "auto" }} className="super-table-container">
      <SuperTable<ManageUser>
        tableId="users-table"
        data={users}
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
            icon={UserRound}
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
        onRowClick={(row) => onEdit(row)}
        rowActions={[
          {
            id: "edit",
            label: text.edit,
            icon: <Pencil size={16} />,
            onClick: (row) => onEdit(row),
          },
          ...(onResendInvitation
            ? [
                {
                  id: "resend-invitation",
                  label: text.resend,
                  icon: <Send size={16} />,
                  hidden: (row: ManageUser) => row.status !== "Pending",
                  onClick: (row: ManageUser) => onResendInvitation(row),
                },
              ]
            : []),
          {
            id: "delete",
            label: text.delete,
            icon: <Trash2 size={16} />,
            destructive: true,
            onClick: (row) => onDelete(row),
          },
        ]}
        renderBulkActions={({ selectedRows, clearSelection }) => (
          <AppButton
            variantStyle="danger"
            disabled={isBulkDeleting}
            onClick={() => {
              if (onBulkDelete) {
                onBulkDelete(selectedRows as ManageUser[], clearSelection);
              }
            }}
          >
            {isBulkDeleting 
              ? text.deleting
              : formatText(text.deleteSelected, { count: selectedRows.length })}
          </AppButton>
        )}
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        // Same two ids UsersClient already reads out of `columnFilters`
        // (`position`, `status`), so no page wiring changed - only where the
        // control lives. `positionOptions` is still derived from the live data.
        filters={[
          {
            id: "position",
            label: text.columns.position,
            type: "select",
            // "All" is UsersClient's own entry; the rest are the positions of the users.
            options: positionOptions.map((v: string) => ({ value: v, label: v === "All" ? text.filters.all : v })),
            anyLabel: text.filters.anyPosition,
          },
          {
            id: "status",
            label: text.columns.status,
            type: "select",
            options: [
              { value: "Active", label: text.filters.statuses.Active },
              { value: "Pending", label: text.filters.statuses.Pending },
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
