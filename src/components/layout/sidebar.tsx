"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import {
  Coffee,
  Home,
  Compass,
  Search,
  PlusCircle,
  Bookmark,
  User,
  LogIn,
  LogOut,
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();
  const { user, profile, signOut } = useAuth();
  const { t } = useTranslation();

  const navItems = [
    { href: "/", label: t("nav.home"), icon: Home },
    { href: "/explore", label: t("nav.explore"), icon: Compass },
    { href: "/search", label: t("nav.search"), icon: Search },
    { href: "/create", label: t("nav.create"), icon: PlusCircle, highlight: true },
    { href: "/bookmarks", label: t("nav.bookmarks"), icon: Bookmark, authRequired: true },
    {
      href: profile?.username ? `/profile/${profile.username}` : "/auth/login",
      label: t("nav.profile"),
      icon: User,
      authRequired: true,
    },
  ];

  return (
    <aside className="w-64 h-screen sticky top-0 flex flex-col justify-between p-4 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 select-none">
      <div>
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 px-3 py-3 group mb-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <Coffee className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black tracking-tight text-neutral-900 dark:text-white leading-tight">
              Racik
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 dark:text-amber-500">
              Brew Network
            </span>
          </div>
        </Link>

        {/* Navigation items */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            if (item.authRequired && !user) return null;
            const Icon = item.icon;
            const isActive = pathname === item.href;

            if (item.highlight) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 px-4 py-3 my-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition-all shadow-sm shadow-amber-600/20 active:scale-98"
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                    : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 hover:text-neutral-900 dark:hover:text-white"
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-amber-600" : ""}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer / Account / Language switcher */}
      <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
        <div className="px-1 flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Language</span>
          <LanguageSwitcher />
        </div>

        {user ? (
          <div className="flex items-center justify-between p-2 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/60 dark:border-neutral-700/60">
            <Link
              href={`/profile/${profile?.username || ""}`}
              className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.display_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  profile?.display_name?.charAt(0).toUpperCase() || "U"
                )}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                  {profile?.display_name || "Barista"}
                </p>
                <p className="text-[11px] text-neutral-500 truncate">
                  @{profile?.username || "user"}
                </p>
              </div>
            </Link>
            <button
              onClick={signOut}
              title={t("nav.logout")}
              className="p-1.5 text-neutral-400 hover:text-red-500 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <Link
              href="/auth/login"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t("nav.login")}</span>
            </Link>
            <Link
              href="/auth/register"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors"
            >
              <span>{t("nav.register")}</span>
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
