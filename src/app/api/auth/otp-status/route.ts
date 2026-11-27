import { NextResponse } from "next/server";
import { verifyPendingAuthCookie, PENDING_AUTH_COOKIE_NAME } from "@/lib/auth/otp";

export async function GET(request: Request) {
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    const pendingCookieMatch = cookieHeader
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${PENDING_AUTH_COOKIE_NAME}=`));

    const pendingCookieVal = pendingCookieMatch ? decodeURIComponent(pendingCookieMatch.split("=")[1]) : "";
    const pendingData = verifyPendingAuthCookie(pendingCookieVal);

    if (!pendingData) {
      return NextResponse.json({ hasPendingChallenge: false, maskedEmail: "" });
    }

    return NextResponse.json({
      hasPendingChallenge: true,
      maskedEmail: pendingData.maskedEmail,
    });
  } catch {
    return NextResponse.json({ hasPendingChallenge: false, maskedEmail: "" });
  }
}
