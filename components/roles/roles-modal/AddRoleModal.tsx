import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import React, { useEffect, useState } from "react";
import { Poppins } from "next/font/google";
import { useAuth } from "@/lib/context/AuthContext";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { useRouter } from "next/navigation";
import useRoles from "@/lib/hooks/useRoles";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
});

type AddRoleProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

import PermissionSelector from "./PermissionSelector";
import { handleError } from "@/lib/utils/errorHandler";

export default function AddRoleDialog({ open, setOpen }: AddRoleProps) {
  const { t } = useT();
  const { users } = t;
  const text = t.roles.form;
  const handleClose = () => setOpen(false);
  const { token } = useAuth();
  const router = useRouter();
  const { addRole, isLoading: isFetching, isAdding, isError, error } = useRoles(1, 100, "");

  const [roleName, setRoleName] = useState<string>("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      if (!token) {
        notify.error(text.unauthorized, {
          description: text.loginToAdd,
        });
        router.push("/login");
        return;
      }

      // Convert all permissions to lower case
      const formattedPermissions = permissions;
      await addRole(roleName, formattedPermissions);

      notify.success(text.successTitle, {
        description: text.added,
      });
      handleClose();
    } catch (error) {
      const message = handleError(error, "Add Role");
      notify.error(users.form.errorTitle, {
        description: message,
      });
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
    handleClose();
  };

  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

  // Override handleClose for simple closing (used by success case)
  const closeDirectly = () => setOpen(false);

  const confirmClose = () => {
    setOpen(false);
  }

  return (
    <>
      <Dialog
        open={open}
        onClose={() => setShowCloseConfirmation(true)}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          className: "rounded-2xl! px-8 py-4",
          sx: {
            borderRadius: "16px",
          },
        }}
      >
        <DialogTitle className="px-0! pt-4 pb-2!">
          <h1
            className={`font-bold text-[#5479EE] text-2xl mb-2 ${poppins.className}`}
          >
            {t.roles.add}
          </h1>
          <p className={`text-[#262B43]/90 text-[14px] ${poppins.className}`}>
            {text.addDescription}
          </p>
        </DialogTitle>

        <div className="w-full h-px bg-[#E2E8F0] my-4" />

        {/* Content */}
        <form onSubmit={handleSubmit}>
          <DialogContent className="px-0! py-2! space-y-6!">
            {/* Role Name */}
            <div className="space-y-2">
              <h2
                className={`text-sm font-bold mb-1 text-[#262B43]/90 ${poppins.className}`}
              >
                {text.name}
              </h2>
              <AppInput
                placeholder={text.namePlaceholder}
                isBgWhite
                fullWidth
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
              />
            </div>

            {/* Permissions */}
            <div className="space-y-4">
              <h2
                className={`text-sm font-bold text-[#262B43]/90 ${poppins.className}`}
              >
                {text.permission}
              </h2>
              <div className="mt-3">
                <PermissionSelector
                  selected={permissions}
                  onToggle={(permission, checked) => {
                    if (checked) {
                      setPermissions([...permissions, permission]);
                    } else {
                      setPermissions(permissions.filter((p) => p !== permission));
                    }
                  }}
                />
              </div>
            </div>
          </DialogContent>

          {/* Footer */}
          <DialogActions className="px-0! pt-8 pb-4! flex gap-3 justify-end mt-4">
            <AppButton variantStyle="outline" onClick={() => confirmClose()}>
              {users.cancel}
            </AppButton>
            <AppButton
              variantStyle="primary"
              type="submit"
              isLoading={isSubmitting}
            >
              {isSubmitting ? users.form.saving : text.save}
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
        title={users.form.discardTitle}
        description={users.form.discardDescription}
        confirmText={users.form.discard}
        cancelText={users.cancel}
        variant="discard"
      />
    </>
  );
}
