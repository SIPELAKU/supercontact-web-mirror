"use client";

import { useState, useMemo } from "react";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { AppButton } from "@/components/ui/app-button";
import { useCreateManagedUser } from "@/lib/hooks/useManagedUser";
import useRoles from "@/lib/hooks/useRoles";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { handleError } from "@/lib/utils/errorHandler";
import { BranchPicker } from "./BranchPicker";
import { departmentOptions, LEVEL_OPTIONS, positionOptionsFor } from "./userFormOptions";

type AddUserDialogProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
};


export default function AddUserDialog({ open, setOpen }: AddUserDialogProps) {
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
  const { mutateAsync: createManagedUser, isPending: isSubmitting } =
    useCreateManagedUser();

  const handleClose = () => {
    setOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setEmployeeId("");
    setDepartmentName("");
    setDepartmentUuid("");
    setBranchName("");
    setLevel("Staff");
    setPosition("");
    setStatus("Active");
    setRoleId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missingFields = [];
    if (!fullName.trim()) missingFields.push(text.fields.fullName);
    if (!email) missingFields.push(text.fields.email);
    if (!departmentName) missingFields.push(text.fields.department);
    if (!branchName) missingFields.push(text.fields.branch);
    if (!roleId) missingFields.push(text.fields.role);
    if (!position) missingFields.push(text.fields.position);

    if (missingFields.length > 0) {
      notify.error(
        formatText(text.missingFields, { fields: missingFields.join(", ") }),
      );
      return;
    }

    if (!departmentUuid) {
      notify.error(text.errorTitle, {
        description: text.branchRequired,
        duration: 2000,
      });
      return;
    }

    try {
      await createManagedUser({
        fullname: fullName.trim(),
        email: email,
        employee_code: employeeId,
        department_id: departmentUuid,
        user_level: level,
        position: position,
        role_id: roleId,
        status: status,
      });
      notify.success(text.added, {
        description: formatText(text.addedDescription, { email }),
      });
      handleClose();
    } catch (error: any) {
      console.error("Failed to create user:", error);
      const message = handleError(error, "Create Managed User");
      notify.error(text.addFailed, {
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

  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

  const confirmClose = () => {
    setOpen(false);
    resetForm();
  }

  const positionOptions = positionOptionsFor(departmentName);

  return (
    <>
      <Dialog
        open={open}
        onClose={() => setShowCloseConfirmation(true)}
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
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            <span className="text-2xl font-bold text-[#5479EE]">{t.users.add}</span>
          </DialogTitle>

          <div className="px-6 pb-3">
            <Typography
              component="p"
              variant="body2"
              className="text-md mt-0 font-semibold text-gray-600"
            >
              {text.addDescription}
            </Typography>
          </div>

          <Divider />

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
                    const newDept = e.target.value as string;
                    setDepartmentName(newDept);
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

          <DialogActions className="flex justify-end gap-3 px-6 pb-4">
            <AppButton variantStyle="outline" onClick={() => confirmClose()}>
              {t.users.cancel}
            </AppButton>

            <AppButton
              variantStyle="primary"
              type="submit"
              disabled={isSubmitting || !email}
            >
              {isSubmitting ? text.saving : text.save}
            </AppButton>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmationPopup
        isOpen={showCloseConfirmation}
        onClose={() => setShowCloseConfirmation(false)}
        onConfirm={() => {
          setShowCloseConfirmation(false);
          confirmClose();
        }}
        title={text.discardTitle}
        description={text.discardDescription}
        confirmText={text.discard}
        cancelText={t.users.cancel}
        variant="discard"
      />
    </>
  );
}
