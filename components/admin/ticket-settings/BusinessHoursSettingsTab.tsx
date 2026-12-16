"use client";

import { useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableRow } from "@mui/material";
import { Clock, Plus, Trash2, Pencil } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import {
    useBusinessHours,
    useCreateBusinessHours,
    useUpdateBusinessHours,
    useDeleteBusinessHours,
} from "@/lib/hooks/useBusinessHours";
import {
    BusinessHoursCalendar,
    DEFAULT_WEEKLY_HOURS,
    WeekdayHours,
} from "@/lib/types/TicketSettings";

/** Monday first; the keys of `weekly_hours`. */
const WEEKDAY_ORDER = ["1", "2", "3", "4", "5", "6", "7"] as const;

export default function BusinessHoursSettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.businessHours;
    const common = t.ticketSettings.common;
    const { data, isLoading, isError, refetch } = useBusinessHours();
    const calendars = data?.data?.data || [];
    const createMutation = useCreateBusinessHours();
    const updateMutation = useUpdateBusinessHours();
    const deleteMutation = useDeleteBusinessHours();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [timezone, setTimezone] = useState("Asia/Jakarta");
    const [isDefault, setIsDefault] = useState(false);
    const [weeklyHours, setWeeklyHours] = useState<Record<string, WeekdayHours>>(DEFAULT_WEEKLY_HOURS);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setTimezone("Asia/Jakarta");
        setIsDefault(false);
        setWeeklyHours(DEFAULT_WEEKLY_HOURS);
        setIsFormOpen(false);
    };

    const handleEdit = (calendar: BusinessHoursCalendar) => {
        setEditingId(calendar.id);
        setName(calendar.name);
        setTimezone(calendar.timezone);
        setIsDefault(calendar.is_default);
        setWeeklyHours({ ...DEFAULT_WEEKLY_HOURS, ...calendar.weekly_hours });
        setIsFormOpen(true);
    };

    const updateDay = (day: string, patch: Partial<WeekdayHours>) => {
        setWeeklyHours((prev) => ({ ...prev, [day]: { ...prev[day], ...patch } }));
    };

    const handleSave = async () => {
        if (!name.trim()) {
            notify.warning(common.validationTitle, { description: text.nameRequired });
            return;
        }
        try {
            if (editingId) {
                await updateMutation.mutateAsync({
                    id: editingId,
                    data: { name: name.trim(), timezone, weekly_hours: weeklyHours, is_default: isDefault },
                });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync({
                    name: name.trim(),
                    timezone,
                    weekly_hours: weeklyHours,
                    is_default: isDefault,
                });
                notify.success(text.added);
            }
            resetForm();
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error.message });
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            notify.success(text.removed);
            setDeleteTarget(null);
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error.message });
        }
    };

    const columns = useMemo<MRT_ColumnDef<BusinessHoursCalendar>[]>(
        () => [
            {
                accessorKey: "name",
                header: common.name,
            },
            {
                accessorKey: "timezone",
                header: text.columns.timezone,
            },
            {
                id: "is_default",
                accessorFn: (row) => (row.is_default ? common.yes : common.no),
                header: text.columns.default,
            },
        ],
        [text, common]
    );

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500 max-w-lg">{text.description}</p>
                {!isFormOpen && (
                    <AppButton onClick={() => setIsFormOpen(true)} startIcon={<Plus size={16} />}>
                        {text.add}
                    </AppButton>
                )}
            </div>

            {isFormOpen && (
                <div className="rounded-xl border border-gray-200 p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500">{common.name}</label>
                            <AppInput
                                isBgWhite
                                fullWidth
                                placeholder={text.namePlaceholder}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500">{text.timezoneLabel}</label>
                            <AppInput
                                isBgWhite
                                fullWidth
                                placeholder="Asia/Jakarta"
                                value={timezone}
                                onChange={(e) => setTimezone(e.target.value)}
                            />
                        </div>
                        <div className="flex items-end">
                            <label className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                                <input
                                    type="checkbox"
                                    checked={isDefault}
                                    onChange={(e) => setIsDefault(e.target.checked)}
                                    className="h-4 w-4"
                                />
                                {text.defaultCalendar}
                            </label>
                        </div>
                    </div>

                    {/* Weekly-hours editor - a form grid, deliberately not a SuperTable */}
                    <div className="overflow-x-auto rounded-lg border border-gray-200">
                        <Table>
                            <TableHead>
                                <TableRow className="bg-[#EEF2FD]!">
                                    <TableCell sx={{ color: "#6B7280", fontWeight: 600 }}>{text.day}</TableCell>
                                    <TableCell sx={{ color: "#6B7280", fontWeight: 600 }}>{text.start}</TableCell>
                                    <TableCell sx={{ color: "#6B7280", fontWeight: 600 }}>{text.end}</TableCell>
                                    <TableCell sx={{ color: "#6B7280", fontWeight: 600 }}>{text.closed}</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {WEEKDAY_ORDER.map((day) => {
                                    const hours = weeklyHours[day] || DEFAULT_WEEKLY_HOURS[day];
                                    return (
                                        <TableRow key={day}>
                                            <TableCell>{text.weekdays[day]}</TableCell>
                                            <TableCell>
                                                <AppInput
                                                    isBgWhite
                                                    type="time"
                                                    value={hours.start}
                                                    disabled={hours.closed}
                                                    onChange={(e) => updateDay(day, { start: e.target.value })}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <AppInput
                                                    isBgWhite
                                                    type="time"
                                                    value={hours.end}
                                                    disabled={hours.closed}
                                                    onChange={(e) => updateDay(day, { end: e.target.value })}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <input
                                                    type="checkbox"
                                                    checked={hours.closed}
                                                    onChange={(e) => updateDay(day, { closed: e.target.checked })}
                                                    className="h-4 w-4"
                                                />
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>

                    <div className="flex justify-end gap-2">
                        <AppButton variantStyle="outline" onClick={resetForm}>
                            {common.cancel}
                        </AppButton>
                        <AppButton
                            onClick={handleSave}
                            disabled={createMutation.isPending || updateMutation.isPending}
                        >
                            {editingId ? text.saveChanges : text.add}
                        </AppButton>
                    </div>
                </div>
            )}

            <SuperTable<BusinessHoursCalendar>
                entityLabel={text.entity}
                searchPlaceholder={text.searchPlaceholder}
                tableId="business-hours-table"
                urlKey="hours"
                columns={columns}
                data={calendars}
                isLoading={isLoading}
                isError={isError}
                errorMessage={text.loadFailed}
                onRetry={() => refetch()}
                rowActions={[
                    {
                        id: "edit",
                        label: common.edit,
                        icon: <Pencil size={16} />,
                        onClick: (row) => handleEdit(row),
                    },
                    {
                        id: "delete",
                        label: common.delete,
                        icon: <Trash2 size={16} />,
                        destructive: true,
                        onClick: (row) => setDeleteTarget({ id: row.id, name: row.name }),
                    },
                ]}
                renderEmptyState={() => (
                    <EmptyState
                        icon={Clock}
                        title={text.empty}
                        description={text.emptyDescription}
                    />
                )}
                features={{          urlSync: true,
 columnFilters: false }}
            />

            <ConfirmationPopup
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
                title={text.deleteTitle}
                description={formatText(text.deleteDescription, { name: deleteTarget?.name ?? "" })}
                confirmText={common.delete}
                cancelText={common.cancel}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
        </div>
    );
}
