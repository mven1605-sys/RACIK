import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  generateSecureOtp,
  generateOtpSalt,
  hashOtp,
  encryptSessionPayload,
  signPendingAuthCookie,
  maskEmail,
  getSafeRedirectUrl,
  PENDING_AUTH_COOKIE_NAME,
  OTP_EXPIRY_SECONDS,
} from "@/lib/auth/otp";
import { sendOtpEmail } from "@/lib/email/mailer";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/";
  const safeNext = getSafeRedirectUrl(rawNext);

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    const cookieStore = await cookies();

    // The client MUST read existing cookies from the request in order to access
    // Supabase PKCE's code_verifier (sb-*-auth-token-code-verifier).
    // However, setAll is kept isolated so the session cookies are NOT automatically
    // committed to the browser until the OTP verification is completed.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const serverSupabase: any = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {},
      },
    });

    const { data, error } = await serverSupabase.auth.exchangeCodeForSession(code);
    if (error || !data.session || !data.user || !data.user.email) {
      console.error("[OAuth Callback] Exchange error:", error?.message);
      return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
    }

    const userId = data.user.id;
    const authEmail = data.user.email;
    const sessionData = {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    };

    // Step 2: Create cryptographic OTP challenge
    const otpCode = generateSecureOtp();
    const otpSalt = generateOtpSalt();
    const otpHash = hashOtp(otpCode, otpSalt);
    const encryptedPayload = encryptSessionPayload(sessionData);

    const challengeId = crypto.randomUUID();
    const adminKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adminSupabase: any = createServerClient(supabaseUrl, adminKey, {
      cookies: {
        getAll() {
          return [];
        },
        setAll() {},
      },
    });

    // Try RPC create_login_otp_challenge first (bypasses RLS via SECURITY DEFINER)
    const { error: rpcError } = await adminSupabase.rpc("create_login_otp_challenge", {
      p_id: challengeId,
      p_user_id: userId,
      p_email: authEmail,
      p_otp_hash: otpHash,
      p_otp_salt: otpSalt,
      p_session_payload: encryptedPayload,
    });

    if (rpcError) {
      console.warn("[OAuth Callback] RPC create_login_otp_challenge failed, falling back to direct insert:", rpcError.message);
      // Fallback to direct table insert if RPC is not yet created
      const { error: insertError } = await adminSupabase
        .from("login_otp_challenges")
        .insert({
          id: challengeId,
          user_id: userId,
          email: authEmail,
          otp_hash: otpHash,
          otp_salt: otpSalt,
          session_payload: encryptedPayload,
          attempts: 0,
          max_attempts: 5,
          verified: false,
          consumed: false,
        });

      if (insertError) {
        console.error("[OAuth Callback] Insert challenge error:", insertError.message);
        return NextResponse.redirect(`${origin}/auth/login?error=otp_challenge_failed`);
      }
    }

    // Step 3: Dispatch OTP to Google verified email
    const emailResult = await sendOtpEmail(authEmail, otpCode);
    if (!emailResult.success) {
      // Invalidate challenge if dispatch failed
      await adminSupabase.from("login_otp_challenges").delete().eq("id", challengeId);
      console.error("[OAuth Callback] Email dispatch failed:", emailResult.error);
      return NextResponse.redirect(`${origin}/auth/login?error=otp_send_failed`);
    }

    // Step 4: Issue pending authentication cookie and redirect to OTP screen
    const pendingCookiePayload = signPendingAuthCookie({
      challengeId,
      userId,
      maskedEmail: maskEmail(authEmail),
      next: safeNext,
      issuedAt: Math.floor(Date.now() / 1000),
    });

    const otpUrl = new URL("/auth/email-otp", origin);
    if (safeNext !== "/") {
      otpUrl.searchParams.set("next", safeNext);
    }

    const response = NextResponse.redirect(otpUrl);
    response.cookies.set(PENDING_AUTH_COOKIE_NAME, pendingCookiePayload, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: OTP_EXPIRY_SECONDS,
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("[OAuth Callback] Unexpected exception:", (err as Error).message);
    return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
  }
}
