"use client";

/* eslint-disable @next/next/no-html-link-for-pages -- Full navigation keeps browser back and the auth route in sync. */

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Coffee, ArrowLeft, ArrowRight, Loader2, AlertCircle, CheckCircle } from "lucide-react";

export default function LoginPage() {
  const { signInWithGoogle } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get("next") || "/";
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailUnconfirmed, setIsEmailUnconfirmed] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(() => {
    const err = searchParams.get("error");
    if (err === "otp_send_failed") {
      return "Gagal mengirimkan kode verifikasi OTP ke email. Pastikan RESEND_API_KEY sudah dikonfigurasi di .env.local.";
    }
    if (err === "otp_challenge_failed") {
      return "Gagal menyiapkan tantangan verifikasi OTP di database. Pastikan migrasi database sudah dijalankan di Supabase SQL Editor.";
    }
    if (err === "auth_callback_failed") {
      return "Login dengan Google tidak dapat diselesaikan. Silakan coba lagi.";
    }
    return err ? "Gagal melakukan login. Silakan coba lagi." : null;
  });

  const supabase = createClient();

  useEffect(() => {
    const err = searchParams.get("error");
    if (err) {
      const timer = setTimeout(() => {
        if (err === "otp_send_failed") {
          setErrorMsg("Gagal mengirimkan kode verifikasi OTP ke email. Pastikan RESEND_API_KEY sudah dikonfigurasi di .env.local.");
        } else if (err === "otp_challenge_failed") {
          setErrorMsg("Gagal menyiapkan tantangan verifikasi OTP di database. Pastikan migrasi database sudah dijalankan di Supabase SQL Editor.");
        } else {
          setErrorMsg("Gagal melakukan login. Silakan coba lagi.");
        }
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) return;

    setIsLoading(true);
    setErrorMsg(null);
    setIsEmailUnconfirmed(false);
    setResendSuccess(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        const msg = (data.error || data.message || "Failed to sign in").toLowerCase();
        if (msg.includes("email not confirmed") || msg.includes("email_not_confirmed")) {
          setIsEmailUnconfirmed(true);
          setErrorMsg(t("auth.emailNotConfirmed"));
        } else {
          setErrorMsg(data.error || data.message || "Gagal masuk. Periksa kembali username/email dan kata sandi Anda.");
        }
        return;
      }

      if (data.requiresOtp) {
        // Navigate to OTP verification screen without exposing email or tokens in query params
        router.push(`/auth/email-otp?next=${encodeURIComponent(next)}`);
        return;
      }

      router.push(next);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat mencoba masuk. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    const emailToResend = identifier.trim();
    if (!emailToResend || !emailToResend.includes("@")) return;

    setIsResending(true);
    setErrorMsg(null);
    setResendSuccess(null);

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: emailToResend,
      });

      if (error) {
        setErrorMsg(error.message || "Failed to resend confirmation email.");
      } else {
        setResendSuccess(t("auth.confirmationResent"));
      }
    } finally {
      setIsResending(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setErrorMsg(null);
    const { error } = await signInWithGoogle(next);
    if (error) {
      setErrorMsg(error.message || "Google sign in failed.");
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="absolute top-6 right-6">
        <LanguageSwitcher />
      </div>
      <a
        href="/"
        className="fixed left-6 top-6 z-10 inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-300/80 bg-neutral-50/90 px-4 text-sm font-semibold text-neutral-700 shadow-sm transition-colors hover:border-amber-600 hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:border-neutral-700 dark:bg-neutral-900/90 dark:text-neutral-200 dark:hover:text-amber-400 dark:focus-visible:ring-offset-neutral-950"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("auth.backToHome")}
      </a>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <a href="/" className="inline-flex items-center gap-2 group mb-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <Coffee className="w-5 h-5" />
          </div>
          <span className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">
            Racik
          </span>
        </a>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {t("auth.loginTitle")}
        </h2>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          {t("auth.loginSubtitle")}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white dark:bg-neutral-900 py-8 px-6 shadow-sm border border-neutral-200/80 dark:border-neutral-800 rounded-3xl sm:px-10">
          {errorMsg && (
            <div className="mb-6 p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 flex flex-col gap-2 text-xs text-red-600 dark:text-red-400">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {isEmailUnconfirmed && identifier.includes("@") && (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={isResending}
                  className="self-start text-[11px] font-bold text-amber-600 hover:text-amber-700 underline underline-offset-2 ml-6 disabled:opacity-50"
                >
                  {isResending ? t("common.loading") : t("auth.resendConfirmation")}
                </button>
              )}
            </div>
          )}

          {resendSuccess && (
            <div className="mb-6 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-2.5 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{resendSuccess}</span>
            </div>
          )}

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading || isLoading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-semibold text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-750 transition-colors shadow-xs disabled:opacity-50"
          >
            {isGoogleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-neutral-500" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>{t("auth.googleLogin")}</span>
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-200 dark:border-neutral-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white dark:bg-neutral-900 px-3 text-neutral-400 font-medium">
                {t("auth.or")}
              </span>
            </div>
          </div>

          {/* Email or Username form */}
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label
                htmlFor="identifier"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                {t("auth.emailOrUsername")}
              </label>
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="barista@racik.id or @barista"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  {t("auth.password")}
                </label>
                <a
                  href="/auth/forgot-password"
                  className="text-xs font-medium text-amber-600 dark:text-amber-500 hover:underline"
                >
                  {t("auth.forgotPassword")}
                </a>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="w-full mt-2 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold text-sm hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-sm disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{t("auth.signIn")}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-neutral-600 dark:text-neutral-400">
            {t("auth.noAccount")}{" "}
            <a
              href="/auth/register"
              className="font-semibold text-amber-600 dark:text-amber-500 hover:underline"
            >
              {t("auth.signUp")}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
