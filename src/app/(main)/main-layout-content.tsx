"use client";

import React, { Suspense } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Sidebar } from "@/components/layout/sidebar";
import { RightPanel } from "@/components/layout/right-panel";
import { MobileNav } from "@/components/layout/mobile-nav";

export default function MainLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  if (pathname === "/" && (isLoading || !user)) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 flex justify-center">
      <div className="w-full max-w-7xl flex">
        {/* Left Sidebar (Desktop/Tablet) */}
        <div className="hidden sm:block shrink-0">
          <Suspense fallback={<div className="w-64 h-screen" aria-hidden="true" />}>
            <Sidebar />
          </Suspense>
        </div>

        {/* Central Feed / Main View */}
        <main className="flex-1 min-w-0 flex justify-center">
          {children}
        </main>

        {/* Right Info Panel (Desktop) */}
        <RightPanel />
      </div>

      {/* Bottom Nav for Mobile */}
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
    </div>
  );
}
