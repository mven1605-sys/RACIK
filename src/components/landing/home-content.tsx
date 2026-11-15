"use client";

import { MainFeed } from "@/components/feed/main-feed";
import { LandingPage } from "@/components/landing/landing-page";
import { useAuth } from "@/context/auth-context";

export function HomeContent({ hasSession }: { hasSession: boolean }) {
  const { user, isLoading } = useAuth();

  if (user) return <MainFeed />;
  if (hasSession && isLoading) {
    return (
      <div className="min-h-screen bg-[#f5f0e6]" role="status" aria-label="Memuat beranda" />
    );
  }

  return <LandingPage />;
}
