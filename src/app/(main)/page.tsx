import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { HomeContent } from "@/components/landing/home-content";
import { LandingPage } from "@/components/landing/landing-page";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Racik | Komunitas Resep Minuman",
  description:
    "Temukan, racik, simpan, dan bagikan resep minuman bersama komunitas Racik.",
};

async function PersonalizedHome() {
  await connection();

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  return <HomeContent hasSession={Boolean(session)} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<LandingPage />}>
      <PersonalizedHome />
    </Suspense>
  );
}
