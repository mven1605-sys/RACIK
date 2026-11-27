import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  verifyPendingAuthCookie,
  decryptSessionPayload,
  getSafeRedirectUrl,
  PENDING_AUTH_COOKIE_NAME,
} from "@/lib/auth/otp";
import type { Database } from "@/types/database";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const rawNext = typeof body.next === "string" ? body.next : "/";
    const safeNext = getSafeRedirectUrl(rawNext);

    if (!code || code.length !== 6 || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: "INVALID_FORMAT", message: "Kode OTP harus 6 digit angka." }, { status: 400 });
    }

    // 1. Read and verify httpOnly pending authentication cookie
    const cookieHeader = request.headers.get("cookie") || "";
    const pendingCookieMatch = cookieHeader
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${PENDING_AUTH_COOKIE_NAME}=`));

    const pendingCookieVal = pendingCookieMatch ? decodeURIComponent(pendingCookieMatch.split("=")[1]) : "";
    const pendingData = verifyPendingAuthCookie(pendingCookieVal);

    if (!pendingData) {
      return NextResponse.json(
        { error: "SESSION_EXPIRED", message: "Sesi verifikasi telah kedaluwarsa. Silakan login kembali." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const adminKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

    // 2. Call atomic PostgreSQL function
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adminSupabase: any = createServerClient(supabaseUrl, adminKey, {
      cookies: {
        getAll() {
          return [];
        },
        setAll() {},
      },
    });

    const { data: verifyResult, error: verifyRpcError } = await adminSupabase.rpc(
      "verify_login_otp_challenge",
      {
        p_challenge_id: pendingData.challengeId,
        p_user_id: pendingData.userId,
        p_submitted_code: code,
      }
    );

    if (verifyRpcError || !verifyResult || (Array.isArray(verifyResult) && verifyResult.length === 0)) {
      console.error("[OTP Verify] RPC error:", verifyRpcError?.message);
      return NextResponse.json(
        { error: "VERIFICATION_ERROR", message: "Gagal memverifikasi kode. Silakan coba lagi." },
        { status: 500 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const verification: any = Array.isArray(verifyResult) ? verifyResult[0] : verifyResult;

    if (!verification.success) {
      if (verification.error_code === "EXPIRED") {
        return NextResponse.json(
          { error: "EXPIRED", message: "Kode OTP telah kedaluwarsa. Silakan minta kode baru." },
          { status: 400 }
        );
      }
      if (verification.error_code === "MAX_ATTEMPTS_EXCEEDED") {
        return NextResponse.json(
          { error: "LOCKED", message: "Batas percobaan terlampaui. Silakan login ulang untuk mendapatkan kode baru." },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          error: "INVALID_CODE",
          message: "Kode verifikasi salah.",
          remainingAttempts: verification.remaining_attempts,
        },
        { status: 400 }
      );
    }

    // 3. Verification SUCCESS: Decrypt session tokens and establish full Supabase session
    const sessionTokens = decryptSessionPayload<{ access_token: string; refresh_token: string }>(
      verification.session_payload
    );

    if (!sessionTokens?.access_token || !sessionTokens?.refresh_token) {
      return NextResponse.json(
        { error: "TOKEN_ERROR", message: "Gagal memulihkan sesi autentikasi." },
        { status: 500 }
      );
    }

    // 4. Construct response and set Supabase session cookies
    let response = NextResponse.json({ success: true, redirectUrl: safeNext });

    const clientSupabase = createServerClient<Database>(
      supabaseUrl,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
      {
        cookies: {
          getAll() {
            return request.headers.get("cookie") ? parseCookieHeader(request.headers.get("cookie")!) : [];
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const { error: sessionError } = await clientSupabase.auth.setSession({
      access_token: sessionTokens.access_token,
      refresh_token: sessionTokens.refresh_token,
    });

    if (sessionError) {
      console.error("[OTP Verify] SetSession error:", sessionError.message);
      return NextResponse.json(
        { error: "SESSION_ESTABLISH_FAILED", message: "Gagal mengaktifkan sesi login." },
        { status: 500 }
      );
    }

    // 5. Clear pending auth cookie
    response.cookies.set(PENDING_AUTH_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });

    // 6. Check MFA requirement (AAL2)
    const { data: aalData } = await clientSupabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalData?.nextLevel === "aal2" && aalData?.currentLevel !== "aal2") {
      const mfaUrl = `/auth/mfa-challenge?next=${encodeURIComponent(safeNext)}`;
      response = NextResponse.json({ success: true, redirectUrl: mfaUrl });
      return response;
    }

    // 7. Check Onboarding requirement
    const { data: profile } = await clientSupabase
      .from("profiles")
      .select("is_onboarded")
      .eq("id", pendingData.userId)
      .maybeSingle();

    const profileData = profile as { is_onboarded?: boolean } | null;
    if (profileData && profileData.is_onboarded === false) {
      const onboardingUrl = `/auth/onboarding?next=${encodeURIComponent(safeNext)}`;
      response = NextResponse.json({ success: true, redirectUrl: onboardingUrl });
      return response;
    }

    return response;
  } catch (err) {
    console.error("[OTP Verify API] Unexpected exception:", (err as Error).message);
    return NextResponse.json({ error: "SERVER_ERROR", message: "Terjadi kesalahan internal server." }, { status: 500 });
  }
}

function parseCookieHeader(header: string): { name: string; value: string }[] {
  return header
    .split(";")
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => {
      const [name, ...rest] = c.split("=");
      return { name, value: rest.join("=") };
    });
}
