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
import { ArrowLeft, Loader2, CheckCircle2, User, Globe } from "lucide-react";

export default function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const supabase = createClient();

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const handleSave = async (e: React.FormEvent) => {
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
          // Keep the saved profile if cleanup of the previous image fails.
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
          // The upload can be cleaned up manually if the removal request fails.
        }
      }
      setErrorMsg((error as Error).message || "Failed to update profile.");
    } finally {
      setIsLoading(false);
    }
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

      <div className="p-6 space-y-6">
        {successMsg && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-400"
          >
            {errorMsg}
          </div>
        )}

        {/* Language setting */}
        <div className="p-4 rounded-3xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-amber-600" />
            <div>
              <p className="text-xs font-bold text-neutral-900 dark:text-white">Language / Bahasa</p>
              <p className="text-[11px] text-neutral-400">English (default) & Bahasa Indonesia</p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>

        {/* Profile edit form */}
        <form onSubmit={handleSave} className="space-y-4">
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
            className="px-6 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Profile</span>
          </button>
        </form>
      </div>
    </div>
  );
}
