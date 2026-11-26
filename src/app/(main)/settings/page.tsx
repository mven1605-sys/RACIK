"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import {
  getImageFileError,
  getStoragePathFromPublicUrl,
  uploadImage,
} from "@/lib/supabase/storage";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Globe,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  KeyRound,
  Lock,
  Mail,
} from "lucide-react";

export default function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<"profile" | "security">("profile");

  // Profile State
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // MFA State
  const [mfaFactors, setMfaFactors] = useState<{ id: string; status: string }[]>([]);
  const [isMfaLoading, setIsMfaLoading] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);
  const [mfaSuccess, setMfaSuccess] = useState<string | null>(null);
  const [isEnrollingMfa, setIsEnrollingMfa] = useState(false);
  const [enrollData, setEnrollData] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [enrollCode, setEnrollCode] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [isDisablingMfa, setIsDisablingMfa] = useState(false);
  const [disableCode, setDisableCode] = useState("");

  // Sensitive Actions State: Change Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMfaCode, setPasswordMfaCode] = useState("");
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Sensitive Actions State: Change Email
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailMfaCode, setEmailMfaCode] = useState("");
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      const timer = setTimeout(() => {
        setDisplayName(profile.display_name || "");
        setBio(profile.bio || "");
        setAvatarUrl(profile.avatar_url || "");
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [profile]);

  useEffect(() => {
    if (!avatarFile) {
      const timer = setTimeout(() => {
        setAvatarPreviewUrl(null);
      }, 0);
      return () => clearTimeout(timer);
    }

    const previewUrl = URL.createObjectURL(avatarFile);
    const timer = setTimeout(() => {
      setAvatarPreviewUrl(previewUrl);
    }, 0);
    return () => {
      clearTimeout(timer);
      URL.revokeObjectURL(previewUrl);
    };
  }, [avatarFile]);

  // Load MFA Factors on mount
  useEffect(() => {
    async function loadMfaFactors() {
      if (!user) return;
      try {
        const { data, error } = await supabase.auth.mfa.listFactors();
        if (!error && data?.totp) {
          setMfaFactors(data.totp as { id: string; status: string }[]);
        }
      } catch {
        // MFA factor check failed
      }
    }
    loadMfaFactors();
  }, [user, supabase]);

  const hasActiveMfa = mfaFactors.some((f) => f.status === "verified");
  const activeFactor = mfaFactors.find((f) => f.status === "verified");

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    let uploadedAvatarPath: string | null = null;
    let profileSaved = false;
    try {
      let nextAvatarUrl = avatarUrl.trim() || null;
      if (avatarFile) {
        const uploadedAvatar = await uploadImage(supabase, "avatars", user.id, avatarFile);
        uploadedAvatarPath = uploadedAvatar.path;
        nextAvatarUrl = uploadedAvatar.publicUrl;
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim(),
          bio: bio.trim() || null,
          avatar_url: nextAvatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;
      profileSaved = true;

      const oldAvatarPath = getStoragePathFromPublicUrl(profile?.avatar_url ?? null, "avatars");
      if (uploadedAvatarPath && oldAvatarPath && oldAvatarPath !== uploadedAvatarPath) {
        try {
          await supabase.storage.from("avatars").remove([oldAvatarPath]);
        } catch {
          // Keep the saved profile if cleanup fails
        }
      }

      setAvatarUrl(nextAvatarUrl ?? "");
      setAvatarFile(null);
      await refreshProfile();
      setSuccessMsg("Profile updated successfully!");
    } catch (error) {
      if (uploadedAvatarPath && !profileSaved) {
        try {
          await supabase.storage.from("avatars").remove([uploadedAvatarPath]);
        } catch {
          // Cleanup failed
        }
      }
      setErrorMsg((error as Error).message || "Failed to update profile.");
    } finally {
      setIsLoading(false);
    }
  };

  // MFA Flow: Begin Enrollment
  const handleStartEnrollMfa = async () => {
    setIsMfaLoading(true);
    setMfaError(null);
    setMfaSuccess(null);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        issuer: "Racik",
      });

      if (error) throw error;

      if (data?.totp) {
        setEnrollData({
          factorId: data.id,
          qrCode: data.totp.qr_code,
          secret: data.totp.secret,
        });
        setIsEnrollingMfa(true);
      }
    } catch (err) {
      setMfaError((err as Error).message || "Failed to start MFA setup.");
    } finally {
      setIsMfaLoading(false);
    }
  };

  // MFA Flow: Confirm & Verify Enrollment
  const handleVerifyEnrollMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollData) return;

    const cleanCode = enrollCode.trim().replace(/\s+/g, "");
    if (cleanCode.length !== 6) {
      setMfaError(t("auth.invalidMfaCode"));
      return;
    }

    setIsMfaLoading(true);
    setMfaError(null);

    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrollData.factorId,
        code: cleanCode,
      });

      if (error) {
        setMfaError(t("auth.invalidMfaCode"));
        setIsMfaLoading(false);
        return;
      }

      // Success: refresh factors list
      const { data: factors } = await supabase.auth.mfa.listFactors();
      if (factors?.totp) {
        setMfaFactors(factors.totp as { id: string; status: string }[]);
      }

      setIsEnrollingMfa(false);
      setEnrollData(null);
      setEnrollCode("");
      setMfaSuccess(t("auth.mfaEnabledSuccess"));
    } catch (err) {
      setMfaError((err as Error).message || "Verification failed.");
    } finally {
      setIsMfaLoading(false);
    }
  };

  // MFA Flow: Cancel Enrollment
  const handleCancelEnroll = async () => {
    if (enrollData) {
      try {
        await supabase.auth.mfa.unenroll({ factorId: enrollData.factorId });
      } catch {
        // Unenroll failed
      }
    }
    setIsEnrollingMfa(false);
    setEnrollData(null);
    setEnrollCode("");
    setMfaError(null);
  };

  // MFA Flow: Disable MFA
  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFactor) return;

    const cleanCode = disableCode.trim().replace(/\s+/g, "");
    if (cleanCode.length !== 6) {
      setMfaError(t("auth.invalidMfaCode"));
      return;
    }

    setIsMfaLoading(true);
    setMfaError(null);

    try {
      // 1. Challenge & verify to authenticate user before un-enrolling
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
        factorId: activeFactor.id,
        code: cleanCode,
      });

      if (verifyError) {
        setMfaError(t("auth.invalidMfaCode"));
        setIsMfaLoading(false);
        return;
      }

      // 2. Unenroll factor
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({
        factorId: activeFactor.id,
      });

      if (unenrollError) throw unenrollError;

      // Success: update factors
      const { data: factors } = await supabase.auth.mfa.listFactors();
      setMfaFactors((factors?.totp || []) as { id: string; status: string }[]);
      setIsDisablingMfa(false);
      setDisableCode("");
      setMfaSuccess(t("auth.mfaDisabledSuccess"));
    } catch (err) {
      setMfaError((err as Error).message || "Failed to disable MFA.");
    } finally {
      setIsMfaLoading(false);
    }
  };

  // Sensitive Action: Change Password (re-authenticate + MFA verification + updateUser)
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;

    if (newPassword.length < 6) {
      setPasswordError(t("auth.passwordMinLength"));
      return;
    }

    setIsPasswordLoading(true);
    setPasswordError(null);
    setPasswordSuccess(null);

    try {
      // 1. Re-authenticate with current password
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });

      if (signInError) {
        setPasswordError("Current password is incorrect.");
        setIsPasswordLoading(false);
        return;
      }

      // 2. If MFA is active, challenge TOTP
      if (hasActiveMfa && activeFactor) {
        const cleanMfa = passwordMfaCode.trim().replace(/\s+/g, "");
        if (cleanMfa.length !== 6) {
          setPasswordError("6-digit MFA code is required to confirm password change.");
          setIsPasswordLoading(false);
          return;
        }

        const { error: mfaError } = await supabase.auth.mfa.challengeAndVerify({
          factorId: activeFactor.id,
          code: cleanMfa,
        });

        if (mfaError) {
          setPasswordError(t("auth.invalidMfaCode"));
          setIsPasswordLoading(false);
          return;
        }
      }

      // 3. Update password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) throw updateError;

      setCurrentPassword("");
      setNewPassword("");
      setPasswordMfaCode("");
      setPasswordSuccess(t("auth.passwordUpdated"));
    } catch (err) {
      setPasswordError((err as Error).message || "Failed to update password.");
    } finally {
      setIsPasswordLoading(false);
    }
  };

  // Sensitive Action: Change Email (re-authenticate + MFA verification + updateUser)
  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;

    const cleanNewEmail = newEmail.trim();
    if (!cleanNewEmail || !cleanNewEmail.includes("@")) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    setIsEmailLoading(true);
    setEmailError(null);
    setEmailSuccess(null);

    try {
      // 1. Re-authenticate
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: emailPassword,
      });

      if (signInError) {
        setEmailError("Password is incorrect.");
        setIsEmailLoading(false);
        return;
      }

      // 2. If MFA is active, challenge TOTP
      if (hasActiveMfa && activeFactor) {
        const cleanMfa = emailMfaCode.trim().replace(/\s+/g, "");
        if (cleanMfa.length !== 6) {
          setEmailError("6-digit MFA code is required to confirm email change.");
          setIsEmailLoading(false);
          return;
        }

        const { error: mfaError } = await supabase.auth.mfa.challengeAndVerify({
          factorId: activeFactor.id,
          code: cleanMfa,
        });

        if (mfaError) {
          setEmailError(t("auth.invalidMfaCode"));
          setIsEmailLoading(false);
          return;
        }
      }

      // 3. Update email
      const { error: updateError } = await supabase.auth.updateUser({
        email: cleanNewEmail,
      });

      if (updateError) throw updateError;

      setNewEmail("");
      setEmailPassword("");
      setEmailMfaCode("");
      setEmailSuccess(t("auth.emailUpdated"));
    } catch (err) {
      setEmailError((err as Error).message || "Failed to update email.");
    } finally {
      setIsEmailLoading(false);
    }
  };

  const copySecretToClipboard = () => {
    if (!enrollData?.secret) return;
    navigator.clipboard.writeText(enrollData.secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2500);
  };

  return (
    <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen pb-20">
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
          </button>
          <h1 className="text-base font-bold text-neutral-900 dark:text-white">
            {t("nav.settings")}
          </h1>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex border-b border-neutral-200 dark:border-neutral-800 px-6 pt-2">
        <button
          onClick={() => setActiveTab("profile")}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 ${
            activeTab === "profile"
              ? "border-amber-600 text-amber-600 dark:text-amber-500"
              : "border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
          }`}
        >
          {t("nav.profile")}
        </button>
        <button
          onClick={() => setActiveTab("security")}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 flex items-center gap-1.5 ${
            activeTab === "security"
              ? "border-amber-600 text-amber-600 dark:text-amber-500"
              : "border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>{t("auth.securitySettings")}</span>
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Language setting (Available in both tabs) */}
        <div className="p-4 rounded-3xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-amber-600" />
            <div>
              <p className="text-xs font-bold text-neutral-900 dark:text-white">
                Language / Bahasa
              </p>
              <p className="text-[11px] text-neutral-400">
                English (default) & Bahasa Indonesia
              </p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>

        {/* TAB 1: PROFILE */}
        {activeTab === "profile" && (
          <div>
            {successMsg && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}
            {errorMsg && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-400"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-neutral-400">
                Edit Profile
              </h2>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell others what you love to brew..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  {t("settings.profilePhoto")}
                </label>
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-amber-100 dark:bg-amber-900/40">
                    {(avatarPreviewUrl || avatarUrl) && (
                      <img
                        src={avatarPreviewUrl || avatarUrl}
                        alt="Pratinjau foto profil"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <label className="inline-flex cursor-pointer items-center rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 focus-within:ring-2 focus-within:ring-amber-500/40">
                      <span>{avatarFile ? t("recipe.changeImage") : t("recipe.chooseImage")}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          if (!file) return;
                          const fileError = getImageFileError(file);
                          if (fileError) {
                            setErrorMsg(fileError);
                            event.currentTarget.value = "";
                            return;
                          }
                          setErrorMsg(null);
                          setAvatarFile(file);
                        }}
                      />
                    </label>
                    {avatarFile && (
                      <button
                        type="button"
                        onClick={() => setAvatarFile(null)}
                        className="ml-3 text-xs text-neutral-500 underline underline-offset-2"
                      >
                        {t("recipe.removeImage")}
                      </button>
                    )}
                    <p className="mt-1 text-[11px] text-neutral-500">{t("recipe.imageUploadHint")}</p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50 min-h-[44px]"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Profile</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: SECURITY & MFA */}
        {activeTab === "security" && (
          <div className="space-y-8">
            {mfaSuccess && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{mfaSuccess}</span>
              </div>
            )}
            {mfaError && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-400"
              >
                {mfaError}
              </div>
            )}

            {/* Section 1: Two-Factor Authentication (TOTP) */}
            <div className="p-5 rounded-3xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-2xl ${
                      hasActiveMfa
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                        : "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300"
                    }`}
                  >
                    {hasActiveMfa ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : (
                      <ShieldAlert className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                      {t("auth.authenticatorApp")}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {hasActiveMfa
                        ? t("auth.mfaStatusEnabled")
                        : t("auth.mfaStatusDisabled")}
                    </p>
                  </div>
                </div>

                {!isEnrollingMfa && !isDisablingMfa && (
                  hasActiveMfa ? (
                    <button
                      type="button"
                      onClick={() => setIsDisablingMfa(true)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-red-600 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-800/60 transition-colors min-h-[44px]"
                    >
                      {t("auth.disableMfa")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStartEnrollMfa}
                      disabled={isMfaLoading}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-colors min-h-[44px] flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isMfaLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{t("auth.enableMfa")}</span>
                    </button>
                  )
                )}
              </div>

              {/* MFA Setup / Enrollment Form */}
              {isEnrollingMfa && enrollData && (
                <div className="pt-4 border-t border-neutral-200/80 dark:border-neutral-700 space-y-4">
                  <p className="text-xs text-neutral-600 dark:text-neutral-300">
                    {t("auth.mfaSetupStep1")}
                  </p>

                  <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    {enrollData.qrCode && (
                      <div className="w-36 h-36 bg-white p-2 rounded-xl flex items-center justify-center shrink-0 border border-neutral-200">
                        {enrollData.qrCode.startsWith("data:image/svg+xml") ? (
                          <img
                            src={enrollData.qrCode}
                            alt="MFA QR Code"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div
                            dangerouslySetInnerHTML={{ __html: enrollData.qrCode }}
                            className="w-full h-full"
                          />
                        )}
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-2">
                      <p className="text-[11px] font-semibold text-neutral-500">
                        {t("auth.mfaSetupManualKey")}
                      </p>
                      <div className="flex items-center gap-2">
                        <code className="text-xs font-mono bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1.5 rounded-lg text-neutral-800 dark:text-neutral-200 break-all select-all">
                          {enrollData.secret}
                        </code>
                        <button
                          type="button"
                          onClick={copySecretToClipboard}
                          className="p-1.5 text-neutral-500 hover:text-neutral-800 dark:hover:text-white rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 min-h-[36px] min-w-[36px] flex items-center justify-center"
                          title={copiedSecret ? t("auth.copiedSecret") : t("auth.copySecret")}
                        >
                          {copiedSecret ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleVerifyEnrollMfa} className="space-y-3">
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      {t("auth.mfaSetupStep2")}
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={enrollCode}
                        onChange={(e) => setEnrollCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000"
                        className="w-36 text-center text-lg font-mono tracking-widest px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                      />
                      <button
                        type="submit"
                        disabled={isMfaLoading || enrollCode.length !== 6}
                        className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-xs transition-colors min-h-[44px] flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isMfaLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{t("auth.verifyCode")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEnroll}
                        className="px-3 py-2 text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                      >
                        {t("common.cancel")}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* MFA Disable Confirmation Form */}
              {isDisablingMfa && (
                <div className="pt-4 border-t border-neutral-200/80 dark:border-neutral-700 space-y-3">
                  <p className="text-xs text-neutral-600 dark:text-neutral-300">
                    {t("auth.confirmDisableMfa")}
                  </p>
                  <form onSubmit={handleDisableMfa} className="flex items-center gap-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={disableCode}
                      onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="000000"
                      className="w-36 text-center text-lg font-mono tracking-widest px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                    <button
                      type="submit"
                      disabled={isMfaLoading || disableCode.length !== 6}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shadow-xs transition-colors min-h-[44px] flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isMfaLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{t("auth.disableMfa")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDisablingMfa(false);
                        setDisableCode("");
                        setMfaError(null);
                      }}
                      className="px-3 py-2 text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                    >
                      {t("common.cancel")}
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Section 2: Change Password (Sensitive Action with Re-auth & MFA) */}
            <div className="p-5 rounded-3xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-2xl bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    {t("auth.changePasswordTitle")}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Requires current credentials and active MFA verification.
                  </p>
                </div>
              </div>

              {passwordSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs text-emerald-700 dark:text-emerald-400">
                  {passwordSuccess}
                </div>
              )}
              {passwordError && (
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700 dark:text-red-400">
                  {passwordError}
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t("auth.currentPassword")}
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t("auth.newPassword")}
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                {hasActiveMfa && (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      MFA Verification Code (6 digits)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={passwordMfaCode}
                      onChange={(e) => setPasswordMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="000000"
                      className="w-40 font-mono tracking-widest px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isPasswordLoading || !currentPassword || !newPassword}
                  className="px-5 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 font-semibold text-xs transition-colors min-h-[44px] flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPasswordLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t("auth.updatePassword")}</span>
                </button>
              </form>
            </div>

            {/* Section 3: Change Email (Sensitive Action with Re-auth & MFA) */}
            <div className="p-5 rounded-3xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-2xl bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    {t("auth.changeEmailTitle")}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Current email: <span className="font-mono">{user?.email || "Unknown"}</span>
                  </p>
                </div>
              </div>

              {emailSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs text-emerald-700 dark:text-emerald-400">
                  {emailSuccess}
                </div>
              )}
              {emailError && (
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700 dark:text-red-400">
                  {emailError}
                </div>
              )}

              <form onSubmit={handleChangeEmail} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t("auth.newPassword") === "Kata Sandi Baru" ? "Email Baru" : "New Email Address"}
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="new@example.com"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t("auth.currentPassword")}
                  </label>
                  <input
                    type="password"
                    required
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                {hasActiveMfa && (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      MFA Verification Code (6 digits)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={emailMfaCode}
                      onChange={(e) => setEmailMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="000000"
                      className="w-40 font-mono tracking-widest px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isEmailLoading || !newEmail || !emailPassword}
                  className="px-5 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 font-semibold text-xs transition-colors min-h-[44px] flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isEmailLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t("auth.updateEmail")}</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
