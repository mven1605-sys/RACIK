import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  generateSecureOtp,
  generateOtpSalt,
  hashOtp,
  encryptSessionPayload,
  signPendingAuthCookie,
  maskEmail,
  PENDING_AUTH_COOKIE_NAME,
  OTP_EXPIRY_SECONDS,
} from "@/lib/auth/otp";
import { sendOtpEmail } from "@/lib/email/mailer";
import type { Database } from "@/types/database";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Username/email and password are required" },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

    // Server-isolated client that does NOT set browser cookies automatically
    const serverSupabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return [];
        },
        setAll() {},
      },
    });

    let authEmail = "";
    let sessionData: { access_token: string; refresh_token: string } | null = null;
    let userId = "";

    // Determine if identifier is email or username
    if (identifier.includes("@") && !identifier.startsWith("@")) {
      authEmail = identifier.toLowerCase();
      const { data, error } = await serverSupabase.auth.signInWithPassword({
        email: authEmail,
        password,
      });

      if (error || !data.session || !data.user) {
        return NextResponse.json(
          { error: error?.message || "Invalid credentials" },
          { status: 401 }
        );
      }

      userId = data.user.id;
      authEmail = data.user.email || authEmail;
      sessionData = {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      };
    } else {
      // Username login: invoke username-login edge function
      const cleanUsername = identifier.replace(/^@/, "").toLowerCase();
      const { data, error } = await serverSupabase.functions.invoke("username-login", {
        body: { username: cleanUsername, password },
      });

      if (error || !data?.access_token || !data?.refresh_token) {
        return NextResponse.json(
          { error: "Username or password is incorrect" },
          { status: 401 }
        );
      }

      // Retrieve verified user identity using the obtained token
      const { data: userData, error: userError } = await serverSupabase.auth.getUser(
        data.access_token
      );

      if (userError || !userData?.user?.email) {
        return NextResponse.json(
          { error: "Failed to resolve authenticated account" },
          { status: 401 }
        );
      }

      userId = userData.user.id;
      authEmail = userData.user.email;
      sessionData = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      };
    }

    // Step 2: Generate 6-digit cryptographic OTP and salt
    const otpCode = generateSecureOtp();
    const otpSalt = generateOtpSalt();
    const otpHash = hashOtp(otpCode, otpSalt);

    // Encrypt session payload so tokens are stored securely in database
    const encryptedPayload = encryptSessionPayload(sessionData);

    // Insert challenge into public.login_otp_challenges via direct insert (using service client or RPC)
    const challengeId = crypto.randomUUID();

    // Use admin client if service role key exists, or direct insert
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
      console.warn("[Login OTP] RPC create_login_otp_challenge failed, falling back to direct insert:", rpcError.message);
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
        console.error("[Login OTP] Challenge record creation failed:", insertError.message);
        return NextResponse.json(
          { error: "Gagal membuat tantangan keamanan login. Pastikan migrasi database sudah dijalankan." },
          { status: 500 }
        );
      }
    }

    // Step 3: Dispatch OTP to registered user email
    const emailResult = await sendOtpEmail(authEmail, otpCode);
    if (!emailResult.success) {
      // Security requirement: If email fails to send, access remains locked!
      // Invalidate the challenge immediately
      await adminSupabase.from("login_otp_challenges").delete().eq("id", challengeId);

      return NextResponse.json(
        {
          error:
            emailResult.error === "EMAIL_NOT_CONFIGURED"
              ? "Layanan email belum dikonfigurasi pada server. Akses tetap terkunci."
              : "Gagal mengirimkan kode verifikasi ke email akun. Akses tetap terkunci.",
        },
        { status: 500 }
      );
    }

    // Step 4: Issue server-signed, httpOnly, Secure cookie holding pending authentication
    const pendingCookiePayload = signPendingAuthCookie({
      challengeId,
      userId,
      maskedEmail: maskEmail(authEmail),
      issuedAt: Math.floor(Date.now() / 1000),
    });

    const response = NextResponse.json({
      success: true,
      requiresOtp: true,
      maskedEmail: maskEmail(authEmail),
    });

    response.cookies.set(PENDING_AUTH_COOKIE_NAME, pendingCookiePayload, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: OTP_EXPIRY_SECONDS,
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("[Login API] Unexpected exception:", (err as Error).message);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
}
