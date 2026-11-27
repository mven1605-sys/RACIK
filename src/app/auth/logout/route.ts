import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PENDING_AUTH_COOKIE_NAME } from "@/lib/auth/otp";

export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const supabase = await createClient();
  await supabase.auth.signOut();

  const response = NextResponse.redirect(`${origin}/auth/login`);
  response.cookies.set(PENDING_AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}

export async function POST(request: Request) {
  const { origin } = new URL(request.url);
  const supabase = await createClient();
  await supabase.auth.signOut();

  const response = NextResponse.redirect(`${origin}/auth/login`);
  response.cookies.set(PENDING_AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}
