"use client";

import { useRef, useState, useEffect } from "react";
import { Card } from "@mui/material";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useReactToPrint } from "react-to-print";
import { PrintableTable } from "@/components/ui/printable-table";
import { useManagedUsers, useDeleteManagedUser, useResendInvitation } from "@/lib/hooks/useManagedUser";
import { ManageUser } from "@/lib/types/manage-users";
import { useAuth } from "@/lib/context/AuthContext";
import {
  AddUsersModal,
  CardStatUsers,
  EditUsersModal,
  TableListUsers,
} from "@/components/users";
import { useRouter } from "next/navigation";

// Fitur SuperTable
import { AppButton } from "@/components/ui/app-button";
import { Plus, Printer } from "lucide-react";
import { SuperTableState } from "@/components/ui/super-table";
import { fetchManagedUsers } from "@/lib/api/manage-users";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { handleError } from "@/lib/utils/errorHandler";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";

export default function UsersClient() {
  const { t, nav } = useT();
  const text = t.users;
  const { token } = useAuth();
  
  // Modals Setup
  const [selectedUser, setSelectedUser] = useState<ManageUser | null>(null);
  const [openEdit, setOpenEdit] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);

  // Bulk Delete State & Hook
  const deleteMutation = useDeleteManagedUser();
  const resendInvitation = useResendInvitation();
  const router = useRouter();

  // Ported as-is from the deleted DeleteUserModal (users-modal/delete-users)
  const handleConfirmDelete = async () => {
    if (!selectedUser?.id) {
      notify.error(text.selectUser);
      return;
    }
    if (!token) {
      notify.error(text.notAuthorized, {
        description: text.loginFirst,
      });
      router.push("/login");
      return;
    }
    try {
      await deleteMutation.mutateAsync(selectedUser.id);
      notify.success(text.deleted);
      setOpenDelete(false);
    } catch (error: any) {
      const message = handleError(error, "Delete Managed User");
      notify.error(text.deleteFailed, {
        description: message,
      });
    }
  };
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // Printing Setup
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: text.printTitle,
  });

  const [allPositions, setAllPositions] = useState<string[]>([]);

  // SuperTable State Hook
  const [tableState, setTableState] = useState({
    pageIndex: 0,
    pageSize: 25,
    globalFilter: "",
    columnFilters: [] as { id: string; value: unknown }[],
    sorting: [] as { id: string; desc: boolean }[]
  });

  const handleTableStateChange = (state: SuperTableState) => {
    setTableState({
      pageIndex: state.pagination.pageIndex,
      pageSize: state.pagination.pageSize,
      globalFilter: state.globalFilter,
      columnFilters: state.columnFilters || [],
      sorting: state.sorting || []
    });
  };

  const getFilterValue = (id: string) => {
    const filter = tableState.columnFilters.find(
      (f: { id: string; value: unknown }) => f.id === id
    );
    return filter ? (filter.value as string) : "";
  };

  // Extract variables for API
  const pageParam = tableState.pageIndex + 1; // Backend 1-indexed
  const limitParam = tableState.pageSize;
  const searchParam = tableState.globalFilter || "";
  
  // Extract column filters
  const positionFilter = (() => {
    const val = getFilterValue("position");
    return val && val !== "All" ? val : undefined;
  })();
  const statusFilter = getFilterValue("status") || undefined;

  // Server-side sorting (sort_by/sort_order contract)
  const sortParam = tableState.sorting[0];
  const sortByParam = sortParam?.id;
  const sortOrderParam: "asc" | "desc" | undefined = sortParam
    ? (sortParam.desc ? "desc" : "asc")
    : undefined;

  // React Query Fetcher (Main Table Data)
  const {
    data: usersResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useManagedUsers(pageParam, limitParam, searchParam, positionFilter, statusFilter, sortByParam, sortOrderParam);

  // Error Handling
  useEffect(() => {
    if (isError && error) {
      const message = handleError(error, "Fetch Managed Users");
      notify.error(text.loadFailed, { description: message });
    }
  }, [isError, error, text]);

  const displayUsers = usersResponse?.data?.manage_users || [];
  const totalCount = usersResponse?.data?.total || 0;

  useEffect(() => {
    if (displayUsers && displayUsers.length > 0) {
      const positions = Array.from(
        new Set(displayUsers.map(u => u.position).filter(Boolean))
      );
      setAllPositions(prev => {
        const merged = new Set([...prev, ...positions]);
        return Array.from(merged);
      });
    }
  }, [displayUsers]);

  // Manual API Fetcher for Export Function (Do-While Loop)
  const handleExportRequest = async (params: { format: 'excel' | 'csv' }): Promise<ManageUser[]> => {
    if (!token) throw new Error("No authorization token");
    let allData: ManageUser[] = [];
    let currentPage = 1;
    let totalPages = 1;
    
    // We fetch without arbitrary limit restrictions to export everything reflecting current filters
    do {
      const resp = await fetchManagedUsers(
        token,
        currentPage,
        1000, // Safe large chunk threshold
        searchParam,
        positionFilter,
        statusFilter,
        sortByParam,
        sortOrderParam
      );
      
      if (!resp.success) {
        throw new Error("Failed to fetch page data for export");
      }
      
      allData = [...allData, ...resp.data.manage_users];
      
      // Calculate remaining pages assuming backend limits resp.data.limit per request
      totalPages = Math.ceil(resp.data.total / resp.data.limit);
      currentPage++;
      
    } while (currentPage <= totalPages);
    
    return allData;
  };

  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{
    users: ManageUser[];
    clearSelection: () => void;
  } | null>(null);

  const handleBulkDelete = async (
    selectedUsers: ManageUser[],
    clearSelection: () => void
  ) => {
    setBulkDeleteTarget({ users: selectedUsers, clearSelection });
  };

  const performBulkDelete = async () => {
    if (!bulkDeleteTarget) return;
    const { users: selectedUsers, clearSelection } = bulkDeleteTarget;
    setIsBulkDeleting(true);
    let successCount = 0;
    let failCount = 0;
    
    for (const user of selectedUsers) {
      try {
        await deleteMutation.mutateAsync(user.id);
        successCount++;
      } catch {
        failCount++;
      }
    }
    
    setIsBulkDeleting(false);
    setBulkDeleteTarget(null);
    clearSelection();

    if (successCount > 0) {
      notify.success(formatText(text.bulkDeleted, { count: successCount }));
    }
    if (failCount > 0) {
      notify.error(formatText(text.bulkDeleteFailed, { count: failCount }));
    }
  };

  const printableColumns = [
    { header: text.columns.user, accessorKey: "fullname" },
    { header: text.columns.email, accessorKey: "email" },
    { header: text.columns.position, accessorKey: "position" },
    { header: text.columns.employeeId, accessorKey: "employee_code" },
  ];

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <SettingsPageHeader
        title={nav("Users")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Users") }]}
      />

      {/* Card Statistik */}
      <CardStatUsers />

      {/* Card Table */}
      <Card
        sx={{
          borderRadius: "12px",
          boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.05)",
        }}
      >
        <div className="space-y-2 overflow-x-auto w-full">
          <TableListUsers
            users={displayUsers}
            positionOptions={["All", ...allPositions]}
            isLoading={isLoading}
            isError={isError}
            errorMessage={isError && error ? handleError(error, "Fetch Managed Users") : undefined}
            onRetry={() => refetch()}
            onAdd={() => setOpenAdd(true)}
            rowCount={totalCount}
            onStateChange={handleTableStateChange}
            onExportRequest={handleExportRequest}
            onBulkDelete={handleBulkDelete}
            isBulkDeleting={isBulkDeleting}
            onEdit={(user) => {
              setSelectedUser(user);
              setOpenEdit(true);
            }}
            onDelete={(user) => {
              setSelectedUser(user);
              setOpenDelete(true);
            }}
            onResendInvitation={(user) =>
              resendInvitation.mutate(String(user.id), {
                onSuccess: () =>
                  notify.success(text.invitationSent, {
                    description: formatText(text.invitationSentDescription, { email: user.email }),
                  }),
                onError: (error) =>
                  notify.error(text.invitationFailed, {
                    description: handleError(error, "Resend Invitation"),
                  }),
              })
            }
            renderTopLeftToolbar={() => (
              <>
                {/* Desktop */}
                <div className="hidden md:flex gap-2">
                  <AppButton onClick={() => setOpenAdd(true)}
                    startIcon={<Plus size={16} />}>
                    {text.add}
                  </AppButton>
                  <AppButton variantStyle="outline" onClick={handlePrint}
                    startIcon={<Printer size={16} />}>
                    {text.printPdf}
                  </AppButton>
                </div>

                {/* Mobile — icon only w-9 h-9 */}
                <div className="flex md:hidden gap-2">
                  <button onClick={() => setOpenAdd(true)}
                    className="flex items-center justify-center w-9 h-9 
                               rounded-md bg-[#5479EE] text-white 
                               hover:bg-[#3F66E0] transition-colors">
                    <Plus size={16} />
                  </button>
                  <button onClick={handlePrint}
                    className="flex items-center justify-center w-9 h-9 
                               rounded-md border border-[#5479EE] 
                               text-[#5479EE] hover:bg-blue-50 
                               transition-colors">
                    <Printer size={16} />
                  </button>
                </div>
              </>
            )}
          />

          <AddUsersModal open={openAdd} setOpen={setOpenAdd} />

          <ConfirmationPopup
            isOpen={openDelete}
            onClose={() => setOpenDelete(false)}
            onConfirm={handleConfirmDelete}
            title={text.deleteTitle}
            description={text.deleteDescription}
            confirmText={text.deleteUser}
            cancelText={text.cancel}
            variant="danger"
            isLoading={deleteMutation.isPending}
          />

          {selectedUser && (
            <EditUsersModal
              open={openEdit}
              setOpen={setOpenEdit}
              user={selectedUser}
            />
          )}

        </div>
      </Card>

      <div style={{ display: "none" }}>
        <PrintableTable
          ref={componentRef}
          title={text.printTitle}
          data={displayUsers}
          columns={printableColumns}
        />
      </div>

      <ConfirmationPopup
        isOpen={!!bulkDeleteTarget}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={performBulkDelete}
        title={formatText(text.bulkDeleteTitle, { count: bulkDeleteTarget?.users.length ?? 0 })}
        description={text.bulkDeleteDescription}
        confirmText={text.delete}
        cancelText={text.cancel}
        variant="danger"
        isLoading={isBulkDeleting}
      />
    </div>
  );
}
