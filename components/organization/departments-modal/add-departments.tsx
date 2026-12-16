"use client";

import { useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { AppAutocomplete } from "@/components/ui/app-autocomplete";
import useDepartments from "@/lib/hooks/useDepartments";
import { Poppins } from "next/font/google";
import { useAuth } from "@/lib/context/AuthContext";
import { useUsers } from "@/lib/hooks/useUsers";
import { useMemo } from "react";
import { notify } from "@/lib/notifications";
import { useRouter } from "next/navigation";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { handleError } from "@/lib/utils/errorHandler";
import { useT } from "@/lib/hooks/useT";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
});

type AddDepartmentDialogProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

export default function AddDepartmentDialog({
  open,
  setOpen,
}: AddDepartmentDialogProps) {
  const { t } = useT();
  const { users } = t;
  const text = t.organization.form;
  const { token } = useAuth();
  const router = useRouter();
  const { addDepartment, isAdding, error: addError, isError: addIsError } = useDepartments();
  const [formData, setFormData] = useState({
    department: "",
    branch: "",
    // manager_id: "",
  });
  // const [managerName, setManagerName] = useState("");
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  // const { data: usersData, isLoading: isLoadingUsers } = useUsers(1, 20, managerName);

  // const managerOptions = useMemo(() => {
  //   return (usersData?.data?.users || []).map((user) => ({
  //     value: user.id,
  //     label: `${user.fullname} (${user.email})`,
  //   }));
  // }, [usersData]);

  const handleClose = () => {
    setIsPopupOpen(true)
    setOpen(false)
  };

  const handleConfirm = () => {
    setIsPopupOpen(false)
    setOpen(false)
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!token) {
        notify.error(text.notAuthenticated, {
          description: text.loginToAdd,
        });
        router.push("/login");
        return;
      }

      // if (!formData.manager_id) {
      //   notify.error("Please select a manager");
      //   return;
      // }

      await addDepartment({
        department: formData.department,
        branch: formData.branch,
        // manager_id: formData.manager_id
      });
      notify.success(text.added, {
        description: text.addedDescription,
      });
      // reset form
      setFormData({
        department: "",
        branch: "",
        // manager_id: "",
      });
      // setManagerName("");
      handleClose();
    } catch (error: any) {
      const message = handleError(error, "Adding department")

      notify.error(users.form.errorTitle, {
        description: message,
        duration: 20000,
      });
    }
  };

  const departmentOptions = [
    { value: "Marketing", label: "Marketing" },
    { value: "Sales", label: "Sales" },
    { value: "Customer Support", label: "Customer Support" },
    { value: "Human Resources", label: "Human Resources" },
  ];

  return (
    <>
      <Dialog
        open={open}
        onClose={() => {
          setIsPopupOpen(true);
          setFormData({
            department: "",
            branch: "",
            // manager_id: "",
          });
          // setManagerName("");
        }}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: { borderRadius: "16px", p: 2 },
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: "#5479EE" }}>
            {t.organization.add}
          </Typography>
        </DialogTitle>

        <div className="px-6 pb-3">
          <Typography
            variant="body2"
            sx={{ fontWeight: 600, color: "text.secondary" }}
          >
            {text.addDescription}
          </Typography>
        </div>

        <Divider />

        <form onSubmit={handleSubmit}>
          <DialogContent className="space-y-4 pt-6">
            <div className="grid grid-cols-1 gap-4">
              {/* Department */}
              <div className="space-y-2">
                <h2
                  className={`text-sm font-semibold mb-1 text-[#262B43]/90 ${poppins.className}`}
                >
                  {users.form.fields.department}
                </h2>
                <AppSelect
                  placeholder={users.form.departmentPlaceholder}
                  value={formData.department}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      department: e.target.value as string,
                    })
                  }
                  options={departmentOptions}
                  isBgWhite
                />
              </div>

              {/* Branch */}
              <div className="space-y-2">
                <h2
                  className={`text-sm font-semibold mb-1 text-[#262B43]/90 ${poppins.className}`}
                >
                  {users.form.fields.branch}
                </h2>
                <AppInput
                  placeholder={text.branchPlaceholder}
                  value={formData.branch}
                  onChange={(e) =>
                    setFormData({ ...formData, branch: e.target.value })
                  }
                  isBgWhite
                />
              </div>

              {/* Manager */}
              {/* <div className="space-y-2">
                <h2
                  className={`text-sm font-semibold mb-1 text-[#262B43]/90 ${poppins.className}`}
                >
                  Manager
                </h2>
                <AppAutocomplete
                  options={managerOptions}
                  placeholder="Search for a Manager"
                  value={managerOptions.find(opt => opt.value === formData.manager_id) || null}
                  onChange={(_, newValue) => {
                    setFormData({
                      ...formData,
                      manager_id: newValue && typeof newValue !== 'string' ? (newValue as any).value : ""
                    });
                  }}
                  onInputChange={(_, value) => setManagerName(value)}
                  isBgWhite
                />
                <Typography variant="caption" className="text-gray-500 block mt-1">
                  Assign an existing manager. Their manager ID will be linked automatically
                </Typography>
              </div> */}
            </div>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 4, pt: 2, gap: 2 }}>
            <AppButton
              variantStyle="outline"
              color="gray"
              onClick={() => {
                setFormData({
                  department: "",
                  branch: "",
                  // manager_id: "",
                });
                handleClose();
              }}
              sx={{ px: 4 }}
            >
              {users.cancel}
            </AppButton>

            <AppButton
              variantStyle="primary"
              type="submit"
              sx={{ px: 4 }}
              isLoading={isAdding}
            >
              {text.save}
            </AppButton>
          </DialogActions>
        </form>
      </Dialog>
      <ConfirmationPopup
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        onConfirm={() => {
          setIsPopupOpen(false)
          handleConfirm()
        }}
        title={users.form.discardTitle}
        description={users.form.discardDescription}
        confirmText={users.form.discard}
        cancelText={users.cancel}
        variant="discard"
        isLoading={isAdding}
      />
    </>
  );
}
