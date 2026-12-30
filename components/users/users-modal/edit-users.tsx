"use client";

import { useState, useMemo, useEffect } from "react";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { AppButton } from "@/components/ui/app-button";
import { useUpdateManagedUser } from "@/lib/hooks/useManagedUser";
import useRoles from "@/lib/hooks/useRoles";
import { ManageUser } from "@/lib/types/manage-users";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { handleError } from "@/lib/utils/errorHandler";
import { BranchPicker } from "./BranchPicker";
import { departmentOptions, LEVEL_OPTIONS, positionOptionsFor } from "./userFormOptions";
import { sendsInvitationOnEdit } from "@/components/users/invitationOnEdit";
import { formatText } from "@/lib/utils/language";



type EditUserDialogProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
  user: ManageUser;
};

export default function EditUserDialog({
  open,
  setOpen,
  user,
}: EditUserDialogProps) {
  const { t } = useT();
  const text = t.users.form;
  // Form State
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [departmentUuid, setDepartmentUuid] = useState("");
  const [branchName, setBranchName] = useState("");
  const [level, setLevel] = useState("Staff");
  const [position, setPosition] = useState("");
  const [status, setStatus] = useState("Active");
  const [roleId, setRoleId] = useState("");

  // Hooks
  const { roles: rolesData } = useRoles(1, 100);
  const { mutateAsync: updateManagedUser, isPending: isSubmitting } =
    useUpdateManagedUser();

  // Populate form with user data
  useEffect(() => {
    if (user) {
      setFullName(user.fullname || "");
      setEmail(user.email || "");
      setEmployeeId(user.employee_code || "");
      if (user.status) {
        setStatus(
          user.status.charAt(0).toUpperCase() + user.status.slice(1) || "Active",
        );
      }
      setPosition(user.position || "");
      setDepartmentName(user.department?.department_name || "");
      setBranchName(user.department?.branch || "");
      setDepartmentUuid(user.department?.id || "");
      setRoleId(user.role?.id || "");
      setLevel(user.level || "Staff");
    }
  }, [user]);

  const handleClose = () => {
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!departmentUuid || !roleId) {
      notify.error(text.departmentAndRoleRequired);
      return;
    }

    try {
      const response = await updateManagedUser({
        id: String(user.id),
        data: {
          fullname: fullName.trim(),
          email: email,
          employee_code: employeeId,
          department_id: departmentUuid,
          user_level: level,
          position: position,
          role_id: roleId,
          status: status,
        },
      });
      // A new email of a pending user gets a new invitation, sent in the background.
      if (sendsInvitationOnEdit(user.status, user.email, email)) {
        notify.success(text.edited, { description: formatText(text.editedInvitationDescription, { email }) });
      } else {
        notify.success(text.edited);
      }
      handleClose();
    } catch (error: any) {
      console.log("error", error);
      console.error("Failed to edit user:", error);
      const message = handleError(error, "Edit Managed User");
      notify.error(text.editFailed, {
        description: message,
      });
    }
  };




  const roleOptions = useMemo(() => {
    if (!rolesData?.roles) return [];
    return rolesData.roles.map((r: any) => ({
      value: r.id,
      label: r.role_name,
    }));
  }, [rolesData]);

  const positionOptions = positionOptionsFor(departmentName);

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: {
          borderRadius: 3,
          p: 1,
          boxShadow: 3,
        },
      }}
    >
      <DialogTitle>
        <span className="text-2xl font-bold text-[#5479EE]">{text.editTitle}</span>
      </DialogTitle>

      <div className="px-6 pb-3">
        <Typography
          component="p"
          variant="body2"
          className="text-md mt-0 font-semibold text-gray-600"
        >
          {text.editDescription}
        </Typography>
      </div>

      <Divider />

      <form onSubmit={handleSubmit}>
        <DialogContent className="space-y-6 pt-6 overflow-visible">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 overflow-visible">
            {/* Email */}
            <div className="relative">
              <div className="py-1">
                <label className="text-sm font-medium">{text.fields.email}</label>
              </div>
              <AppInput
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                }}
                isBgWhite
                autoComplete="off"
              />
            </div>

            {/* Full Name */}
            <div className="relative">
              <div className="py-1">
                <label className="text-sm font-medium">{text.fields.fullName}</label>
              </div>
              <AppInput
                placeholder={text.fullNamePlaceholder}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                isBgWhite
                autoComplete="off"
              />
            </div>

            {/* Employee ID */}
            <div className="relative">
              <div className="py-1">
                <label className="text-sm font-medium">{text.fields.employeeId}</label>
              </div>
              <AppInput
                placeholder={text.employeeIdPlaceholder}
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                isBgWhite
                autoComplete="off"
              />
            </div>

            {/* Department */}
            <div>
              <div className="py-1">
                <label className="text-sm font-medium">{text.fields.department}</label>
              </div>
              <AppSelect
                options={departmentOptions(text.departmentPlaceholder)}
                placeholder={text.departmentPlaceholder}
                value={departmentName}
                onChange={(e) => {
                  setDepartmentName(e.target.value as string);
                  setBranchName("");
                  setDepartmentUuid("");
                  setPosition(""); // Reset position when department changes
                }}
                isBgWhite
              />
            </div>

            {/* Branch */}
            <BranchPicker
              department={departmentName}
              value={branchName}
              selectedId={departmentUuid}
              onChange={(branch, id) => {
                setBranchName(branch);
                setDepartmentUuid(id);
              }}
            />

            {/* Level */}
            <div>
              <div className="py-1">
                <label className="text-sm font-medium">{text.fields.level}</label>
              </div>
              <AppSelect
                options={LEVEL_OPTIONS}
                placeholder={text.levelPlaceholder}
                value={level}
                onChange={(e) => setLevel(e.target.value as string)}
                isBgWhite
              />
            </div>

            {/* Role / Role Access */}
            <div>
              <div className="py-1">
                <label className="text-sm font-medium">{text.fields.role}</label>
              </div>
              <AppSelect
                options={roleOptions}
                placeholder={text.rolePlaceholder}
                value={roleId}
                onChange={(e) => setRoleId(e.target.value as string)}
                isBgWhite
              />
            </div>

            {/* Position */}
            <div>
              <div className="py-1">
                <label className="text-sm font-medium">{text.fields.position}</label>
              </div>
              <AppSelect
                options={positionOptions}
                placeholder={
                  departmentName ? text.positionPlaceholder : text.departmentFirst
                }
                value={position}
                onChange={(e) => setPosition(e.target.value as string)}
                isBgWhite
                disabled={!departmentName}
              />
            </div>
          </div>
        </DialogContent>

        <DialogActions className="flex justify-end gap-3 px-2 pb-4">
          <AppButton variantStyle="outline" onClick={handleClose}>
            {t.users.cancel}
          </AppButton>

          <AppButton
            variantStyle="primary"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? text.saving : text.save}
          </AppButton>
        </DialogActions>
      </form>
    </Dialog>
  );
}
