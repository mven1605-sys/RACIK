"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Coffee, Loader2, AlertCircle, CheckCircle, LogOut } from "lucide-react";

export default function OnboardingContent() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);

  const supabase = createClient();

  // Pre-fill display name and suggested username if available
  useEffect(() => {
    if (user) {
      const timer = setTimeout(() => {
        if (profile?.display_name && profile.display_name !== "user" && !profile.display_name.startsWith("user_")) {
          setDisplayName(profile.display_name);
        } else {
          const metaName = (user.user_metadata?.full_name || user.user_metadata?.name || "") as string;
          if (metaName) setDisplayName(metaName);
        }

        if (profile?.username && !profile.username.startsWith("user_") && profile.is_onboarded) {
          // If already onboarded, redirect away
          router.replace(safeNext);
        }
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [user, profile, router, safeNext]);

  // Debounced real-time username availability check (UX assist, not security gate)
  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed || trimmed.length < 3 || !/^[a-z0-9_]{3,30}$/.test(trimmed)) {
      const clearTimer = setTimeout(() => {
        setUsernameAvailable(null);
      }, 0);
      return () => clearTimeout(clearTimer);
    }

    let isSubscribed = true;
    const timer = setTimeout(async () => {
      setIsCheckingUsername(true);
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id")
          .eq("username", trimmed)
          .maybeSingle();

        if (isSubscribed) {
          if (error) {
            setUsernameAvailable(null);
          } else if (data && data.id !== user?.id) {
            setUsernameAvailable(false);
          } else {
            setUsernameAvailable(true);
          }
        }
      } catch {
        if (isSubscribed) setUsernameAvailable(null);
      } finally {
        if (isSubscribed) setIsCheckingUsername(false);
      }
    }, 350);

    return () => {
      isSubscribed = false;
      clearTimeout(timer);
    };
  }, [username, user?.id, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setErrorMsg(null);

    // Consistent normalization
    const normalizedUsername = username.trim().toLowerCase();
    const cleanDisplayName = displayName.trim();

    // Validations
    if (!cleanDisplayName) {
      setErrorMsg("Display name is required");
      return;
    }

    if (normalizedUsername.length < 3 || normalizedUsername.length > 30 || !/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
      setErrorMsg(t("auth.usernameInvalid"));
      return;
    }

    if (password.length < 6) {
      setErrorMsg(t("auth.passwordMinLength"));
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg(t("auth.passwordMismatch"));
      return;
    }

    setIsLoading(true);

    try {
      // 1. Check for collision prior to write
      const { data: existingUser, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", normalizedUsername)
        .maybeSingle();

      if (checkError) throw checkError;
      if (existingUser && existingUser.id !== user.id) {
        setErrorMsg(t("auth.usernameTaken"));
        setIsLoading(false);
        return;
      }

      // 2. Set password & mark is_onboarded in Auth user metadata
      // Uses official Supabase Auth updateUser API for OAuth accounts
      const { error: authError } = await supabase.auth.updateUser({
        password: password,
        data: {
          is_onboarded: true,
          full_name: cleanDisplayName,
        },
      });

      if (authError) {
        setErrorMsg(authError.message || "Failed to update account credentials.");
        setIsLoading(false);
        return;
      }

      // 3. Update profiles table with unique username, display name, and is_onboarded = true
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          username: normalizedUsername,
          display_name: cleanDisplayName,
          is_onboarded: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (profileError) {
        // Handle race condition with unique constraint (PostgreSQL error 23505)
        if (profileError.code === "23505" || profileError.message.toLowerCase().includes("unique")) {
          setErrorMsg(t("auth.usernameTaken"));
        } else {
          setErrorMsg(profileError.message || "Failed to update profile data.");
        }
        setIsLoading(false);
        return;
      }

      // 4. Refresh local profile state and redirect
      await refreshProfile();
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setErrorMsg((err as Error).message || "An unexpected error occurred.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="absolute top-6 right-6">
        <LanguageSwitcher />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center gap-2 group mb-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-md">
            <Coffee className="w-5 h-5" />
          </div>
          <span className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">
            Racik
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {t("auth.onboardingTitle")}
        </h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          {t("auth.onboardingSubtitle")}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white dark:bg-neutral-900 py-8 px-6 shadow-sm border border-neutral-200/80 dark:border-neutral-800 rounded-3xl sm:px-10">
          {errorMsg && (
            <div
              role="alert"
              className="mb-6 p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                {t("auth.username")}
              </label>
              <div className="relative">
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="e.g. barista_pro"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all font-mono"
                />
                <div className="absolute right-3 top-3">
                  {isCheckingUsername && (
                    <Loader2 className="w-4 h-4 animate-spin text-neutral-400" />
                  )}
                  {!isCheckingUsername && usernameAvailable === true && (
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                  )}
                  {!isCheckingUsername && usernameAvailable === false && (
                    <AlertCircle className="w-4 h-4 text-red-500" />
                  )}
                </div>
              </div>
              {usernameAvailable === false && (
                <p className="mt-1 text-[11px] text-red-500">
                  {t("auth.usernameTaken")}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="displayName"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                {t("auth.fullName")}
              </label>
              <input
                id="displayName"
                name="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alex Barista"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                {t("auth.password")}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                {t("auth.confirmPassword")}
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || isCheckingUsername || usernameAvailable === false}
              className="w-full mt-2 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-sm font-semibold text-white shadow-sm transition-all disabled:opacity-50 min-h-[44px]"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isLoading ? t("auth.completing") : t("auth.completeOnboarding")}</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-800 flex justify-center">
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-500 hover:text-red-500 transition-colors p-2 min-h-[44px]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t("auth.signOut")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
