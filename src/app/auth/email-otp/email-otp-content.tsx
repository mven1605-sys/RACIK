"use client";

/* eslint-disable @next/next/no-html-link-for-pages -- Full navigation keeps the auth route in sync. */

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "@/context/language-context";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Coffee, ArrowLeft, Loader2, AlertCircle, CheckCircle, Mail } from "lucide-react";

const OTP_LENGTH = 6;

export default function EmailOtpContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();

  const next = (() => {
    const raw = searchParams.get("next") || "/";
    return raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\") ? raw : "/";
  })();

  const [maskedEmail, setMaskedEmail] = useState<string>("");
  const [isInitializing, setIsInitializing] = useState(true);
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(60);

  const inputRefs = useRef<Array<HTMLInputElement | null>>(Array(OTP_LENGTH).fill(null));

  // Verify that an active server-side pending challenge exists
  useEffect(() => {
    let mounted = true;

    async function checkStatus() {
      try {
        const res = await fetch("/api/auth/otp-status");
        const data = await res.json();

        if (!mounted) return;

        if (!data.hasPendingChallenge) {
          router.replace("/auth/login");
          return;
        }

        setMaskedEmail(data.maskedEmail || "");
        setIsInitializing(false);
      } catch {
        if (mounted) {
          router.replace("/auth/login");
        }
      }
    }

    checkStatus();

    return () => {
      mounted = false;
    };
  }, [router]);

  // Focus first input once initialized
  useEffect(() => {
    if (!isInitializing) {
      const timer = setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isInitializing]);

  // Cooldown countdown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((c) => c - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const code = digits.join("");

  const handleDigitChange = (index: number, value: string) => {
    const sanitized = value.replace(/\D/g, "");
    if (!sanitized) {
      const nextDigits = [...digits];
      nextDigits[index] = "";
      setDigits(nextDigits);
      return;
    }

    // Handle pasting the full 6-digit code
    if (sanitized.length >= OTP_LENGTH) {
      const pasted = sanitized.slice(0, OTP_LENGTH).split("");
      setDigits(pasted);
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      return;
    }

    const single = sanitized[sanitized.length - 1];
    const nextDigits = [...digits];
    nextDigits[index] = single;
    setDigits(nextDigits);

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const nextDigits = [...digits];
        nextDigits[index] = "";
        setDigits(nextDigits);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }
    if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== OTP_LENGTH || isVerifying) return;

    setIsVerifying(true);
    setErrorMsg(null);
    setResendSuccess(null);

    try {
      const res = await fetch("/api/auth/otp-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, next }),
      });

      const data = await res.json();

      if (!res.ok) {
        let msg = data.message || t("auth.otpInvalid");
        if (data.remainingAttempts !== undefined) {
          msg += ` (Tersisa ${data.remainingAttempts} percobaan)`;
        }
        setErrorMsg(msg);
        setDigits(Array(OTP_LENGTH).fill(""));
        setTimeout(() => inputRefs.current[0]?.focus(), 0);
        return;
      }

      // Verification succeeded: navigate to authorized destination
      const target = data.redirectUrl || next;
      router.push(target);
      router.refresh();
    } catch {
      setErrorMsg("Gagal menghubungi server untuk memverifikasi kode. Silakan coba lagi.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (isResending || resendCooldown > 0) return;
    setIsResending(true);
    setErrorMsg(null);
    setResendSuccess(null);

    try {
      const res = await fetch("/api/auth/otp-resend", {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || t("auth.otpResendFailed"));
        if (data.cooldownSeconds) {
          setResendCooldown(data.cooldownSeconds);
        }
      } else {
        setResendSuccess(t("auth.otpResent"));
        setResendCooldown(data.cooldownSeconds || 60);
      }
    } catch {
      setErrorMsg("Gagal meminta pengiriman ulang kode. Silakan coba lagi.");
    } finally {
      setIsResending(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-center items-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="absolute top-6 right-6">
        <LanguageSwitcher />
      </div>
      <a
        href="/auth/login"
        className="fixed left-6 top-6 z-10 inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-300/80 bg-neutral-50/90 px-4 text-sm font-semibold text-neutral-700 shadow-sm transition-colors hover:border-amber-600 hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:border-neutral-700 dark:bg-neutral-900/90 dark:text-neutral-200 dark:hover:text-amber-400 dark:focus-visible:ring-offset-neutral-950"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("auth.backToLogin")}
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
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-200/80 dark:border-neutral-800 px-8 py-10 sm:px-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-900/30">
              <Mail className="h-7 w-7 text-amber-600 dark:text-amber-500" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white mb-2">
              {t("auth.otpTitle")}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {t("auth.otpSubtitle")}
            </p>
            {maskedEmail && (
              <p className="mt-2 text-sm font-semibold text-amber-600 dark:text-amber-500">
                {maskedEmail}
              </p>
            )}
          </div>

          {/* Error & Success Messages */}
          {errorMsg && (
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 p-3.5 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {resendSuccess && (
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 p-3.5 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{resendSuccess}</span>
            </div>
          )}

          {/* 6-Digit OTP Form */}
          <form onSubmit={handleVerify} noValidate>
            <fieldset>
              <legend className="sr-only">{t("auth.otpLabel")}</legend>
              <div
                className="flex gap-2 justify-center mb-8"
                role="group"
                aria-label={t("auth.otpLabel")}
              >
                {digits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputRefs.current[i] = el;
                    }}
                    id={`otp-digit-${i}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={OTP_LENGTH}
                    value={digit}
                    autoComplete={i === 0 ? "one-time-code" : "off"}
                    aria-label={`${t("auth.otpDigit")} ${i + 1}`}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    onFocus={(e) => e.target.select()}
                    className="h-13 w-11 sm:h-14 sm:w-12 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-center text-xl font-bold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-600 transition-all caret-transparent"
                  />
                ))}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={code.length !== OTP_LENGTH || isVerifying}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold text-sm hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-sm disabled:opacity-50 min-h-11"
            >
              {isVerifying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                t("auth.otpVerify")
              )}
            </button>
          </form>

          {/* Resend Action */}
          <div className="mt-6 text-center text-xs text-neutral-600 dark:text-neutral-400">
            {t("auth.otpNoCode")}{" "}
            {resendCooldown > 0 ? (
              <span className="text-neutral-400 dark:text-neutral-500 font-medium">
                {t("auth.otpResendIn").replace("{seconds}", String(resendCooldown))}
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending}
                className="font-semibold text-amber-600 dark:text-amber-500 hover:underline disabled:opacity-50"
              >
                {isResending ? (
                  <span className="inline-flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    {t("auth.otpResending")}
                  </span>
                ) : (
                  t("auth.otpResend")
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
