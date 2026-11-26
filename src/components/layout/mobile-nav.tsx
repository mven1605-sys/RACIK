"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useSidebar } from "@/context/sidebar-context";
import { useTranslation } from "@/context/language-context";
import { Home, Compass, PlusCircle, Bookmark, User, Menu } from "lucide-react";

export function MobileNav() {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const { toggleMobileDrawer, isMobileDrawerOpen } = useSidebar();
  const { t } = useTranslation();

  return (
    <nav
      className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 px-4 py-2 flex items-center justify-around shadow-lg"
      aria-label="Mobile Navigation"
    >
      <Link
        href="/"
        title={t("nav.home")}
        aria-label={t("nav.home")}
        className={`p-2.5 rounded-xl flex flex-col items-center min-h-[44px] min-w-[44px] justify-center ${
          pathname === "/" ? "text-amber-600" : "text-neutral-500"
        }`}
      >
        <Home className="w-5 h-5" />
      </Link>

      <Link
        href="/explore"
        title={t("nav.explore")}
        aria-label={t("nav.explore")}
        className={`p-2.5 rounded-xl flex flex-col items-center min-h-[44px] min-w-[44px] justify-center ${
          pathname === "/explore" ? "text-amber-600" : "text-neutral-500"
        }`}
      >
        <Compass className="w-5 h-5" />
      </Link>

      <Link
        href="/create"
        title={t("nav.create")}
        aria-label={t("nav.create")}
        className="p-3 rounded-full bg-amber-600 text-white shadow-md active:scale-95 transition-transform -mt-5 min-h-[44px] min-w-[44px] flex items-center justify-center"
      >
        <PlusCircle className="w-6 h-6" />
      </Link>

      <Link
        href={user ? "/bookmarks" : "/auth/login"}
        title={t("nav.bookmarks")}
        aria-label={t("nav.bookmarks")}
        className={`p-2.5 rounded-xl flex flex-col items-center min-h-[44px] min-w-[44px] justify-center ${
          pathname === "/bookmarks" ? "text-amber-600" : "text-neutral-500"
        }`}
      >
        <Bookmark className="w-5 h-5" />
      </Link>

      <Link
        href={user && profile?.username ? `/profile/${profile.username}` : "/auth/login"}
        title={t("nav.profile")}
        aria-label={t("nav.profile")}
        className={`p-2.5 rounded-xl flex flex-col items-center min-h-[44px] min-w-[44px] justify-center ${
          pathname.startsWith("/profile") ? "text-amber-600" : "text-neutral-500"
        }`}
      >
        <User className="w-5 h-5" />
      </Link>

      <button
        type="button"
        onClick={toggleMobileDrawer}
        aria-expanded={isMobileDrawerOpen}
        aria-controls="racik-mobile-drawer"
        aria-label={isMobileDrawerOpen ? t("nav.closeMenu") : t("nav.openMenu")}
        title={isMobileDrawerOpen ? t("nav.closeMenu") : t("nav.openMenu")}
        className="p-2.5 rounded-xl text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex flex-col items-center min-h-[44px] min-w-[44px] justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        <Menu className="w-5 h-5" />
      </button>
    </nav>
  );
}
