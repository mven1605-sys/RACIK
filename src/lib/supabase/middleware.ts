import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refreshing the auth token
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  if (user) {
    // 1. MFA enforcement: if user has opted in to MFA and current level is AAL1,
    // they cannot access application routes until challenged.
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const requiresMfa = aalData?.nextLevel === "aal2" && aalData?.currentLevel !== "aal2";

    if (requiresMfa) {
      const isMfaAllowed =
        pathname.startsWith("/auth/mfa-challenge") ||
        pathname.startsWith("/auth/logout") ||
        pathname.startsWith("/auth/callback");

      if (!isMfaAllowed) {
        const url = request.nextUrl.clone();
        url.pathname = "/auth/mfa-challenge";
        url.searchParams.set("next", pathname);
        return NextResponse.redirect(url);
      }
      return supabaseResponse;
    }

    if (pathname === "/auth/mfa-challenge") {
      const next = request.nextUrl.searchParams.get("next") || "/";
      const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
      const url = request.nextUrl.clone();
      url.pathname = safeNext;
      url.search = "";
      return NextResponse.redirect(url);
    }

    // 2. Onboarding enforcement: users with incomplete profile onboarding can only access
    // the onboarding page and sign out.
    let isOnboarded = user.user_metadata?.is_onboarded === true;
    if (!isOnboarded) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id, is_onboarded")
        .eq("id", user.id)
        .maybeSingle();

      const profileData = profile as { is_onboarded?: boolean } | null;
      isOnboarded = profileData?.is_onboarded !== false;
    }

    if (!isOnboarded) {
      const isOnboardingAllowed =
        pathname.startsWith("/auth/onboarding") ||
        pathname.startsWith("/auth/logout") ||
        pathname.startsWith("/auth/callback");

      if (!isOnboardingAllowed) {
        const url = request.nextUrl.clone();
        url.pathname = "/auth/onboarding";
        url.searchParams.set("next", pathname);
        return NextResponse.redirect(url);
      }
      return supabaseResponse;
    }

    if (pathname === "/auth/onboarding") {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // Protected routes check
  const isAuthRequired =
    pathname.startsWith("/create") ||
    pathname.startsWith("/bookmarks") ||
    pathname.startsWith("/settings") ||
    pathname.includes("/edit");

  if (isAuthRequired && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
