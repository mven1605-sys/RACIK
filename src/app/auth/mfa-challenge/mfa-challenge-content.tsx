"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { ShieldCheck, Loader2, AlertCircle, LogOut, KeyRound } from "lucide-react";

export default function MfaChallengeContent() {
  const { profile, signOut } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    let isSubscribed = true;

    async function loadMfaFactor() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          router.replace(`/auth/login?next=${encodeURIComponent(safeNext)}`);
          return;
        }

        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        // If already AAL2 or user does not require MFA
        if (aalData?.currentLevel === "aal2" || aalData?.nextLevel !== "aal2") {
          router.replace(safeNext);
          return;
        }

        const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
        if (factorsError) throw factorsError;

        const verifiedTotp = factors?.totp?.find((f: { status: string }) => f.status === "verified");
        if (!verifiedTotp) {
          // No verified TOTP factor found; redirect to destination
          router.replace(safeNext);
          return;
        }

        if (isSubscribed) {
          setFactorId(verifiedTotp.id);
        }
      } catch (err) {
        if (isSubscribed) {
          setErrorMsg((err as Error).message || "Failed to load authentication factors.");
        }
      } finally {
        if (isSubscribed) {
          setIsInitializing(false);
        }
      }
    }

    loadMfaFactor();

    return () => {
      isSubscribed = false;
    };
  }, [supabase, router, safeNext]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factorId) return;

    const cleanCode = code.trim().replace(/\s+/g, "");
    if (cleanCode.length !== 6) {
      setErrorMsg(t("auth.invalidMfaCode"));
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: cleanCode,
      });

      if (error) {
        setErrorMsg(t("auth.invalidMfaCode"));
        setIsLoading(false);
        return;
      }

      // Check if user also needs to complete onboarding
      if (profile && profile.is_onboarded === false) {
        router.push("/auth/onboarding");
      } else {
        router.push(safeNext);
      }
      router.refresh();
    } catch {
      setErrorMsg(t("auth.invalidMfaCode"));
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
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">
            Racik
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {t("auth.mfaChallengeTitle")}
        </h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          {t("auth.mfaChallengeSubtitle")}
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

          {isInitializing ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-neutral-500">
              <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
              <p className="text-xs font-mono">{t("common.loading")}</p>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-5">
              <div>
                <label
                  htmlFor="mfa-code"
                  className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2 text-center"
                >
                  6-Digit Verification Code
                </label>
                <div className="flex justify-center">
                  <input
                    id="mfa-code"
                    name="mfa-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]*"
                    maxLength={6}
                    required
                    autoFocus
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    className="w-48 text-center text-2xl font-mono tracking-[0.3em] px-4 py-3 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || code.length !== 6}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-sm font-semibold text-white shadow-sm transition-all disabled:opacity-50 min-h-[44px]"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>{isLoading ? t("auth.verifying") : t("auth.verifyCode")}</span>
              </button>
            </form>
          )}

          {/* Recovery guidance notice */}
          <div className="mt-6 pt-5 border-t border-neutral-100 dark:border-neutral-800 text-center">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed mb-4">
              {t("auth.mfaRecoveryNotice")}
            </p>

            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-red-500 transition-colors p-2 min-h-[44px]"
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
