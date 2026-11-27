import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  verifyPendingAuthCookie,
  generateSecureOtp,
  generateOtpSalt,
  hashOtp,
  PENDING_AUTH_COOKIE_NAME,
} from "@/lib/auth/otp";
import { sendOtpEmail } from "@/lib/email/mailer";

export async function POST(request: Request) {
  try {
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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adminSupabase: any = createServerClient(supabaseUrl, adminKey, {
      cookies: {
        getAll() {
          return [];
        },
        setAll() {},
      },
    });

    // 1. Check cooldown (minimum 60 seconds)
    const { data: cooldownResult, error: cooldownError } = await adminSupabase.rpc(
      "can_resend_login_otp",
      {
        p_challenge_id: pendingData.challengeId,
        p_user_id: pendingData.userId,
      }
    );

    if (cooldownError) {
      console.error("[OTP Resend] Cooldown check error:", cooldownError.message);
      return NextResponse.json({ error: "CHECK_FAILED", message: "Gagal memeriksa status pengiriman ulang." }, { status: 500 });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cooldown: any = Array.isArray(cooldownResult) ? cooldownResult[0] : cooldownResult;
    if (!cooldown?.allowed) {
      const waitSeconds = cooldown?.cooldown_seconds || 60;
      return NextResponse.json(
        {
          error: "COOLDOWN_ACTIVE",
          message: `Harap tunggu ${waitSeconds} detik sebelum meminta kode baru.`,
          cooldownSeconds: waitSeconds,
        },
        { status: 429 }
      );
    }

    // 2. Fetch challenge email
    const { data: challengeData, error: challengeFetchError } = await adminSupabase
      .from("login_otp_challenges")
      .select("email")
      .eq("id", pendingData.challengeId)
      .eq("user_id", pendingData.userId)
      .single();

    if (challengeFetchError || !challengeData?.email) {
      return NextResponse.json({ error: "CHALLENGE_NOT_FOUND", message: "Tantangan OTP tidak ditemukan." }, { status: 404 });
    }

    // 3. Generate new OTP and salt
    const newOtp = generateSecureOtp();
    const newSalt = generateOtpSalt();
    const newHash = hashOtp(newOtp, newSalt);

    // 4. Update database atomically
    const { error: updateError } = await adminSupabase.rpc(
      "update_resend_login_otp",
      {
        p_challenge_id: pendingData.challengeId,
        p_user_id: pendingData.userId,
        p_new_hash: newHash,
        p_new_salt: newSalt,
      }
    );

    if (updateError) {
      console.error("[OTP Resend] Update error:", updateError.message);
      return NextResponse.json({ error: "UPDATE_FAILED", message: "Gagal memperbarui kode OTP." }, { status: 500 });
    }

    // 5. Send new OTP email
    const sendResult = await sendOtpEmail(challengeData.email, newOtp);
    if (!sendResult.success) {
      return NextResponse.json(
        {
          error: "SEND_FAILED",
          message:
            sendResult.error === "EMAIL_NOT_CONFIGURED"
              ? "Layanan email belum dikonfigurasi pada server."
              : "Gagal mengirimkan kode verifikasi baru ke email.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, cooldownSeconds: 60 });
  } catch (err) {
    console.error("[OTP Resend API] Exception:", (err as Error).message);
    return NextResponse.json({ error: "SERVER_ERROR", message: "Terjadi kesalahan internal server." }, { status: 500 });
  }
}
