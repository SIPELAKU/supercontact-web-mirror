"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Avatar,
  Box,
  Card,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { notify } from "@/lib/notifications";
import { fetchProfile, updateProfile, UpdateProfileData, uploadAvatar, deactivateAccount, changePassword, ChangePasswordData, fetchRecentDevices, DeviceSession } from "@/lib/api";
import { handleError, getErrorMessage } from "@/lib/utils/errorHandler";
import { useAuth } from "@/lib/context/AuthContext";
import PageHeader from "../ui/page-header";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { useT } from "@/lib/hooks/useT";

type SettingsTab = "account" | "security";
const VALID_TABS: SettingsTab[] = ["account", "security"];


// Rebuilding the URL from a template silently discards every OTHER query
// param - the table's own ?p / ?q / ?sort included - so switching tabs threw
// away the page and search the user had set. Merge instead of replace.
function withTab(pathname: string, current: URLSearchParams, tab: string) {
  const params = new URLSearchParams(current.toString());
  params.set("tab", tab);
  return `${pathname}?${params.toString()}`;
}

export default function ProfileUserSettingClient() {
  const { getToken, reloadProfile, logout } = useAuth();
  const { t, language, nav } = useT();
  const text = t.profileSettings;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<SettingsTab>(() => {
    const fromUrl = searchParams.get("tab") as SettingsTab | null;
    return fromUrl && VALID_TABS.includes(fromUrl) ? fromUrl : "account";
  });

  const handleTabChange = (newTab: SettingsTab) => {
    setTab(newTab);
    router.replace(withTab(`/profile-user-setting`, searchParams, newTab), { scroll: false });
  };
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [recentDevices, setRecentDevices] = useState<DeviceSession[]>([]);
  const [isLoadingDevices, setIsLoadingDevices] = useState(false);
  const [isConfirmDeactivateOpen, setIsConfirmDeactivateOpen] = useState(false);

  const [profileData, setProfileData] = useState<UpdateProfileData>({
    fullname: "",
    email: "",
    company: "",
    country: "",
    language: "",
    bio: "",
    address: "",
    currency: "",
    state: "",
    timezone: "",
    zip_code: "",
    phone: "",
    skype: "",
  });

  // Password form data
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // API Key form data
  const [apiType, setApiType] = useState("");
  const [apiName, setApiName] = useState("");

  const loadRecentDevices = async () => {
    try {
      setIsLoadingDevices(true);
      const token = await getToken();
      if (!token) throw new Error("No authentication token");
      const response = await fetchRecentDevices(token);
      if (response.success && response.data) {
        setRecentDevices(response.data);
      }
    } catch (err) {
      console.error("Failed to load recent devices:", err);
    } finally {
      setIsLoadingDevices(false);
    }
  };

  useEffect(() => {
    if (tab === "security") {
      loadRecentDevices();
    }
  }, [tab, getToken]);

  // Load profile data on component mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);

        const token = await getToken();
        if (!token) throw new Error("No authentication token");
        const response = await fetchProfile(token);

        if (response.success && response.data) {
          const profile = response.data;
          setAvatar(profile.avatar || profile.avatar_url || null);
          setProfileData({
            fullname: profile.fullname || "",
            email: profile.email || "",
            company: profile.company || "",
            country: profile.country || "",
            language: profile.language || "",
            bio: profile.bio || "",
            address: profile.address || "",
            currency: profile.currency || "",
            state: profile.state || "",
            timezone: profile.timezone || "",
            zip_code: profile.zip_code || "",
            phone: profile.phone || "",
            skype: profile.skype || "",
          });
          if (profile.avatar_url) {
            setAvatar(profile.avatar_url);
          }
        } else {
          notify.error(text.loadFailed);
        }
      } catch (err) {
        const errorMessage = handleError(err, "Load Profile");
        notify.error(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
    // Only a new load shows the toast; a language change does not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getToken]);

  const handleInputChange =
    (field: keyof UpdateProfileData) =>
      (event: React.ChangeEvent<HTMLInputElement>) => {
        setProfileData((prev) => ({
          ...prev,
          [field]: event.target.value,
        }));
      };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);

      const token = await getToken();
      if (!token) throw new Error("No authentication token");

      // 1. Upload Avatar if changed
      if (avatarFile) {
        try {
          await uploadAvatar(token, avatarFile);
          setAvatarFile(null); // Clear file after successful upload
        } catch (avatarErr: any) {
          console.error("Avatar upload failed, continuing with profile update...", avatarErr);
          // We continue with profile update even if avatar fails
        }
      }

      // 2. Update Profile Data
      const response = await updateProfile(token, profileData);

      if (response.success) {
        notify.success(text.updated);
      } else {
        notify.error(getErrorMessage(response, text.updateFailed));
      }
    } catch (err) {
      const errorMessage = handleError(err, "Update Profile");
      notify.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivateAccount = () => {
    if (!confirmDeactivate) {
      notify.error(text.deactivate.confirmFirst);
      return;
    }
    setIsConfirmDeactivateOpen(true);
  };

  const confirmDeactivationAction = async () => {
    try {
      setIsDeactivating(true);
      const token = await getToken();
      if (!token) throw new Error("No authentication token");

      const response = await deactivateAccount(token);

      if (response.success) {
        notify.success(text.deactivate.done);
        setIsConfirmDeactivateOpen(false);
        // Logout user after successful deactivation
        setTimeout(() => {
          logout();
          window.location.href = "/login";
        }, 2000);
      } else {
        notify.error(text.deactivate.failed);
      }
    } catch (err) {
      const errorMessage = handleError(err, "Deactivate Account");
      notify.error(text.deactivate.failedTitle, { description: errorMessage });
    } finally {
      setIsDeactivating(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      notify.error(text.password.fillAll);
      return;
    }

    if (newPassword !== confirmPassword) {
      notify.error(text.password.mismatch);
      return;
    }

    if (newPassword.length < 8) {
      notify.error(text.password.tooShort);
      return;
    }

    try {
      setIsChangingPassword(true);
      const token = await getToken();
      if (!token) throw new Error("No authentication token");

      const response = await changePassword(token, {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      if (response.success) {
        notify.success(text.password.changed);
        // Clear fields
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        notify.error(getErrorMessage(response, text.password.changeFailed));
      }
    } catch (err) {
      const errorMessage = handleError(err, "Change Password");
      notify.error(text.password.changeFailedTitle, { description: errorMessage });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleResetPasswordFields = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleResetProfile = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) throw new Error("No authentication token");
      const response = await fetchProfile(token);

      if (response.success && response.data) {
        const profile = response.data;
        setProfileData({
          fullname: profile.fullname || "",
          email: profile.email || "",
          company: profile.company || "",
          country: profile.country || "",
          language: profile.language || "",
          bio: profile.bio || "",
          address: profile.address || "",
          currency: profile.currency || "",
          state: profile.state || "",
          timezone: profile.timezone || "",
          zip_code: profile.zip_code || "",
          phone: profile.phone || "",
          skype: profile.skype || "",
        });
        if (profile.avatar_url) {
          setAvatar(profile.avatar_url);
        }
        notify.success(text.resetDone);
      }
    } catch (err) {
      const errorMessage = handleError(err, "Reset Profile");
      notify.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setAvatar(reader.result as string);
    reader.readAsDataURL(file);
    setAvatarFile(file);
  };

  const [apiKeys] = useState<
    {
      name: string;
      type: "Full Access" | "Read Only";
      key: string;
      createdAt: string;
    }[]
  >([]);

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-12 space-y-6">
      <Stack spacing={3}>
        {/* HEADER */}
        <PageHeader
          title={text.title}
          breadcrumbs={[{ label: nav("Home"), href: "/" }, { label: t.profile.title, href: "/profile" }, { label: text.title }]}
        />

        {/* TABS */}
        <Box sx={{ width: "fit-content" }}>
          <Tabs
            value={tab}
            onChange={(_, val) => handleTabChange(val as SettingsTab)}
            sx={{
              minHeight: "unset",
              padding: "4px",
              backgroundColor: "#f0f2f5",
              borderRadius: "8px",
              "& .MuiTabs-indicator": {
                display: "none",
              },
            }}
          >
            <Tab
              label={text.account}
              value="account"
              disableRipple
              sx={{
                textTransform: "none",
                fontWeight: 500,
                minHeight: "32px",
                minWidth: "auto",
                padding: "6px 16px",
                borderRadius: "6px",
                fontSize: "14px",
                color: "#64748B",
                transition: "all 0.2s",
                "&.Mui-selected": {
                  color: "#0F172A",
                  backgroundColor: "#FFFFFF",
                  boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.06)",
                },
              }}
            />
            <Tab
              label={text.security}
              value="security"
              disableRipple
              sx={{
                textTransform: "none",
                fontWeight: 500,
                minHeight: "32px",
                minWidth: "auto",
                padding: "6px 16px",
                borderRadius: "6px",
                fontSize: "14px",
                color: "#64748B",
                transition: "all 0.2s",
                "&.Mui-selected": {
                  color: "#0F172A",
                  backgroundColor: "#FFFFFF",
                  boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.06)",
                },
              }}
            />
          </Tabs>
        </Box>

        {/* ================= ACCOUNT TAB ================= */}
        {tab === "account" && (
          <Stack spacing={3}>
            {/* AVATAR + FORM */}
            <Card sx={{ p: 4 }}>
              {/* Avatar */}
              <Stack direction="row" spacing={3} alignItems="center" mb={4}>
                <Avatar
                  src={avatar || "/assets/avatar-profile.png"}
                  sx={{ width: 80, height: 80 }}
                />

                <Stack spacing={1}>
                  <Stack direction="row" spacing={2}>
                    <AppButton component="label">
                      {text.uploadPhoto}
                      <input
                        hidden
                        type="file"
                        accept="image/*"
                        onChange={handleUpload}
                      />
                    </AppButton>
                    <AppButton
                      variantStyle="outline"
                      color="danger"
                      onClick={() => {
                        setAvatar(null);
                        setAvatarFile(null);
                      }}
                    >
                      {text.reset}
                    </AppButton>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {text.photoHint}
                  </Typography>
                </Stack>
              </Stack>

              {/* Form */}
              <Stack spacing={3}>
                <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
                  <Stack width={"100%"}>
                    <label htmlFor="fullname">{text.fullName}</label>
                    <AppInput
                      fullWidth
                      value={profileData.fullname}
                      onChange={handleInputChange("fullname")}
                      isBgWhite
                    />
                  </Stack>
                  <Stack width={"100%"}>
                    <label htmlFor="email">{text.email}</label>
                    <AppInput
                      fullWidth
                      value={profileData.email}
                      onChange={handleInputChange("email")}
                      type="email"
                      isBgWhite
                    />
                  </Stack>
                </Stack>

                <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
                  <Stack width={"100%"}>
                    <label htmlFor="company">{text.company}</label>
                    <AppInput
                      fullWidth
                      value={profileData.company}
                      onChange={handleInputChange("company")}
                      isBgWhite
                    />
                  </Stack>
                  <Stack width={"100%"}>
                    <label htmlFor="country">{text.country}</label>
                    <AppInput
                      fullWidth
                      value={profileData.country}
                      onChange={handleInputChange("country")}
                      isBgWhite
                    />
                  </Stack>
                </Stack>

                <Stack direction={{ xs: "column", md: "row" }} spacing={3}>

                  <Stack width={"100%"}>
                    <label htmlFor="phone">{text.phone}</label>
                    <AppInput
                      type="tel"
                      fullWidth
                      value={profileData.phone}
                      onChange={handleInputChange("phone")}
                      isBgWhite
                    />
                  </Stack>
                  <Stack width={"100%"}>
                    <label htmlFor="state">{text.state}</label>
                    <AppInput
                      fullWidth
                      value={profileData.state}
                      onChange={handleInputChange("state")}
                      isBgWhite
                    />
                  </Stack>
                </Stack>

                <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
                  <Stack width={"100%"}>
                    <label htmlFor="zip_code">{text.zipCode}</label>
                    <AppInput
                      fullWidth
                      value={profileData.zip_code}
                      onChange={handleInputChange("zip_code")}
                      isBgWhite
                    />
                  </Stack>
                  <Stack width={"100%"}>
                    <label htmlFor="language">{text.language}</label>
                    <AppInput
                      fullWidth
                      value={profileData.language}
                      onChange={handleInputChange("language")}
                      isBgWhite
                    />
                  </Stack>
                  {/* <Stack width={"100%"}>
                    <label htmlFor="currency">Currency</label>
                    <AppInput
                      fullWidth
                      value={profileData.currency}
                      onChange={handleInputChange("currency")}
                      isBgWhite
                    />
                  </Stack> */}
                </Stack>



                <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
                  <Stack width={"100%"}>
                    <label htmlFor="address">{text.address}</label>
                    <AppInput
                      fullWidth
                      value={profileData.address}
                      onChange={handleInputChange("address")}
                      isBgWhite
                    />
                  </Stack>
                  {/* <Stack width={"100%"}>
                    <label htmlFor="skype">Skype</label>
                    <AppInput
                      fullWidth
                      value={profileData.skype}
                      onChange={handleInputChange("skype")}
                      isBgWhite
                    />
                  </Stack> */}
                </Stack>


                <Stack width={"100%"}>
                  <label htmlFor="bio">{text.bio}</label>
                  <AppInput
                    isBgWhite
                    fullWidth
                    multiline
                    rows={3}
                    height="auto"
                    value={profileData.bio}
                    onChange={handleInputChange("bio")}
                    placeholder={text.bioPlaceholder}
                  />
                </Stack>
              </Stack>

              <Stack direction="row" spacing={2} mt={4}>
                <AppButton onClick={handleSaveProfile} isLoading={saving}>
                  {text.saveChanges}
                </AppButton>
                <AppButton
                  variantStyle="outline"
                  color="gray"
                  onClick={handleResetProfile}
                  disabled={saving}
                >
                  {text.reset}
                </AppButton>
              </Stack>
            </Card>

            {/* DELETE ACCOUNT */}
            <Card sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={600} mb={2}>
                {text.deactivate.heading}
              </Typography>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={confirmDeactivate}
                    onChange={(e) => setConfirmDeactivate(e.target.checked)}
                  />
                }
                label={text.deactivate.confirmCheckbox}
              />

              <Box mt={2}>
                <AppButton
                  variantStyle="danger"
                  onClick={handleDeactivateAccount}
                  isLoading={isDeactivating}
                >
                  {text.deactivate.button}
                </AppButton>
              </Box>
            </Card>
          </Stack>
        )}

        {/* ================= SECURITY TAB ================= */}
        {tab === "security" && (
          <Stack spacing={3}>
            {/* CHANGE PASSWORD */}
            <Card sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={600} mb={3}>
                {text.password.heading}
              </Typography>

              <Stack spacing={3}>
                <Stack width={"100%"}>
                  <label htmlFor="current-password">{text.password.current}</label>
                  <AppInput
                    isBgWhite
                    type="password"
                    fullWidth
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </Stack>

                <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
                  <Stack width={"100%"}>
                    <label htmlFor="new-password">{text.password.new}</label>
                    <AppInput
                      isBgWhite
                      type="password"
                      fullWidth
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </Stack>
                  <Stack width={"100%"}>
                    <label htmlFor="confirm-password">{text.password.confirm}</label>
                    <AppInput
                      isBgWhite
                      type="password"
                      fullWidth
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </Stack>
                </Stack>
                <Box>
                  <Typography variant="subtitle2" mb={1}>
                    {text.password.requirements}
                  </Typography>
                  <ul style={{ paddingLeft: 20, color: "#6b7280" }}>
                    <li>{text.password.minLength}</li>
                    <li>{text.password.lowercase}</li>
                    <li>{text.password.numberOrSymbol}</li>
                  </ul>
                </Box>
                <Stack direction="row" spacing={2} mt={4}>
                  <AppButton onClick={handleChangePassword} isLoading={isChangingPassword} disabled={isChangingPassword}>
                    {text.saveChanges}
                  </AppButton>
                  <AppButton
                    variantStyle="outline"
                    color="gray"
                    onClick={handleResetPasswordFields}
                    disabled={isChangingPassword}
                  >
                    {text.reset}
                  </AppButton>
                </Stack>
              </Stack>
            </Card>

            {/* RECENT DEVICES */}
            <Card sx={{ p: 4, overflow: 'auto' }}>
              <Typography variant="h6" fontWeight={600} mb={3}>
                {text.devices.heading}
              </Typography>

              <table className="w-full text-sm text-left">
                <thead className="text-[11px] font-bold uppercase text-slate-500 border-b">
                  <tr>
                    <th className="pb-4 font-semibold">{text.devices.browser}</th>
                    <th className="pb-4 font-semibold">{text.devices.device}</th>
                    <th className="pb-4 font-semibold">{text.devices.location}</th>
                    <th className="pb-4 font-semibold">{text.devices.lastActivity}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {isLoadingDevices ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center">
                        <CircularProgress size={24} />
                      </td>
                    </tr>
                  ) : recentDevices.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        {text.devices.none}
                      </td>
                    </tr>
                  ) : (
                    recentDevices.map((device) => (
                      <tr key={device.id} className="group hover:bg-slate-50">
                        <td className="py-4">
                          <Stack direction="row" spacing={2} alignItems="center">
                            <Box sx={{
                              fontSize: 18,
                              color: device.browser.toLowerCase().includes('chrome') ? '#EA4335' :
                                device.browser.toLowerCase().includes('safari') ? '#00AEEF' :
                                  device.browser.toLowerCase().includes('firefox') ? '#F29400' : '#64748B'
                            }}>
                              {device.browser.toLowerCase().includes('chrome') && '🌐'}
                              {device.browser.toLowerCase().includes('safari') && '🧭'}
                              {device.browser.toLowerCase().includes('firefox') && '🦊'}
                              {!['chrome', 'safari', 'firefox'].some(b => device.browser.toLowerCase().includes(b)) && '🌍'}
                            </Box>
                            <Typography variant="body2" fontWeight={500} color="text.primary">
                              {device.browser}
                            </Typography>
                          </Stack>
                        </td>
                        <td className="py-4 text-slate-600">{device.device}</td>
                        <td className="py-4 text-slate-600">{device.location}</td>
                        <td className="py-4 text-slate-600">
                          {new Date(device.last_activity).toLocaleString(language === 'id' ? 'id-ID' : 'en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </Card>

            {/* TWO STEPS VERIFICATION */}
            {/* <Card sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={600} mb={3}>
                Two-Steps Verification
              </Typography>
              <ul style={{ paddingLeft: 20, color: "#6b7280" }}>
                <li>Two factor authentication is not enabled yet</li>
                <li>
                  Two-factor authentication adds an additional layer of security
                  to your account by requiring more than just a password to log
                  in.
                </li>
              </ul>
              <Stack direction="row" spacing={2} mt={4}>
                <AppButton>Enable Two-Factor Authentication</AppButton>
              </Stack>
            </Card> */}

            {/* API KEY */}
            {/* <Card sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={600} mb={3}>
                Create an API key
              </Typography>

              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={4}
                alignItems="center"
              >
                <Stack spacing={3} flex={1}>
                  <AppSelect
                    isBgWhite
                    fullWidth
                    value={apiType}
                    onChange={(e: any) => setApiType(e.target.value)}
                    placeholder="Choose the API key type you want to create"
                    options={[
                      { value: "full", label: "Full Access" },
                      { value: "readonly", label: "Read Only" },
                    ]}
                  />

                  <AppInput
                    isBgWhite
                    fullWidth
                    placeholder="Name the API key"
                    value={apiName}
                    onChange={(e) => setApiName(e.target.value)}
                  />

                  <AppButton size="large" sx={{ borderRadius: 2 }} fullWidth>
                    Create Key
                  </AppButton>
                </Stack>

                <Box
                  component="img"
                  src="/assets/avatar-user-setting.png"
                  alt="3D Developer"
                  sx={{
                    width: 220,
                    display: { xs: "none", md: "block" },
                  }}
                />
              </Stack>
            </Card> */}

            {/* API KEY LIST */}
            {/* <Card sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={600} mb={2}>
                API Key List & Access
              </Typography>

              <Typography variant="body2" color="text.secondary" mb={3}>
                API keys are used to authenticate requests and manage access
                levels.
              </Typography>

              {apiKeys.length === 0 ? (
                <Box
                  sx={{ p: 4, textAlign: "center", color: "text.secondary" }}
                >
                  <Typography variant="body2">
                    No API keys created yet. Create one above to get started.
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={2}>
                  {apiKeys.map((item, index) => (
                    <Box
                      key={index}
                      sx={{
                        p: 3,
                        borderRadius: 2,
                        backgroundColor: "#f5f7fa",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography fontWeight={600}>{item.name}</Typography>
                          <Box
                            sx={{
                              px: 1.5,
                              py: 0.3,
                              borderRadius: 10,
                              fontSize: 12,
                              backgroundColor:
                                item.type === "Full Access"
                                  ? "#e8ecff"
                                  : "#e0f2fe",
                              color:
                                item.type === "Full Access"
                                  ? "#4f46e5"
                                  : "#0284c7",
                            }}
                          >
                            {item.type}
                          </Box>
                        </Stack>

                        <Typography variant="caption" color="text.secondary">
                          {item.key}
                        </Typography>

                        <Typography
                          variant="caption"
                          display="block"
                          color="text.secondary"
                        >
                          Created at {item.createdAt}
                        </Typography>
                      </Box>

                      <AppButton
                        size="small"
                        variantStyle="outline"
                        color="gray"
                      >
                        Copy
                      </AppButton>
                    </Box>
                  ))}
                </Stack>
              )}
            </Card> */}
          </Stack>
        )}
      </Stack>

      <ConfirmationPopup
        isOpen={isConfirmDeactivateOpen}
        onClose={() => setIsConfirmDeactivateOpen(false)}
        onConfirm={confirmDeactivationAction}
        title={text.deactivate.title}
        description={text.deactivate.question}
        confirmText={text.deactivate.confirm}
        variant="danger"
        isLoading={isDeactivating}
      />
    </div>
  );
}
