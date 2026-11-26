import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // 1. MFA check: if user has active MFA and is at AAL1, redirect to MFA challenge
        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalData?.nextLevel === "aal2" && aalData?.currentLevel !== "aal2") {
          const mfaUrl = new URL("/auth/mfa-challenge", origin);
          mfaUrl.searchParams.set("next", safeNext);
          return NextResponse.redirect(mfaUrl);
        }

        // 2. Onboarding check: if Google OAuth new user has not completed onboarding
        if (user.user_metadata?.is_onboarded !== true) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("is_onboarded")
            .eq("id", user.id)
            .maybeSingle();

          if (profile && profile.is_onboarded === false) {
            const onboardingUrl = new URL("/auth/onboarding", origin);
            if (safeNext !== "/") {
              onboardingUrl.searchParams.set("next", safeNext);
            }
            return NextResponse.redirect(onboardingUrl);
          }
        }
      }

      return NextResponse.redirect(new URL(safeNext, origin));
    }
  }

  // Return the user to an error page or login with error message
  return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
}
