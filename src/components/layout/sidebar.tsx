"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { useSidebar } from "@/context/sidebar-context";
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
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Settings,
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();
  const { user, profile, signOut } = useAuth();
  const { t } = useTranslation();
  const {
    isExpanded,
    toggleExpanded,
    isMobileDrawerOpen,
    closeMobileDrawer,
  } = useSidebar();

  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Focus trap for mobile drawer when opened
  useEffect(() => {
    if (isMobileDrawerOpen) {
      closeButtonRef.current?.focus();
    }
  }, [isMobileDrawerOpen]);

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
    { href: "/settings", label: t("nav.settings"), icon: Settings, authRequired: true },
  ];

  return (
    <>
      {/* 1. DESKTOP / TABLET RAIL (Always visible on sm+ as collapsed anchor) */}
      <aside
        id="racik-sidebar-rail"
        className="w-20 h-screen sticky top-0 hidden sm:flex flex-col justify-between items-center py-4 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 select-none z-30"
        aria-label="Navigation Rail"
      >
        <div className="flex flex-col items-center gap-4 w-full px-2">
          {/* Brand Logo Icon */}
          <Link
            href="/"
            aria-label="Racik Home"
            title="Racik Home"
            className="w-11 h-11 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-md hover:scale-105 transition-transform"
          >
            <Coffee className="w-5 h-5" />
          </Link>

          {/* Toggle Expand / Collapse Button */}
          <button
            type="button"
            onClick={toggleExpanded}
            aria-expanded={isExpanded}
            aria-controls="racik-sidebar-expanded"
            aria-label={isExpanded ? t("nav.collapseSidebar") : t("nav.expandSidebar")}
            title={isExpanded ? t("nav.collapseSidebar") : t("nav.expandSidebar")}
            className="p-2.5 rounded-2xl text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {isExpanded ? (
              <PanelLeftClose className="w-5 h-5" />
            ) : (
              <PanelLeftOpen className="w-5 h-5" />
            )}
          </button>

          {/* Rail Nav Icons */}
          <nav className="flex flex-col items-center gap-2 w-full mt-2" aria-label="Quick Navigation">
            {navItems.map((item) => {
              if (item.authRequired && !user) return null;
              const Icon = item.icon;
              const isActive = pathname === item.href;

              if (item.highlight) {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    className="w-11 h-11 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white flex items-center justify-center shadow-sm shadow-amber-600/20 active:scale-95 transition-all my-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <Icon className="w-5 h-5" />
                    <span className="sr-only">{item.label}</span>
                  </Link>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    isActive
                      ? "bg-neutral-100 dark:bg-neutral-800 text-amber-600 dark:text-amber-500 font-bold"
                      : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 hover:text-neutral-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="sr-only">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Rail Actions */}
        <div className="flex flex-col items-center gap-3 w-full px-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <LanguageSwitcher />

          {user ? (
            <Link
              href={`/profile/${profile?.username || ""}`}
              title={profile?.display_name || "Profile"}
              aria-label={profile?.display_name || "Profile"}
              className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                profile?.display_name?.charAt(0).toUpperCase() || "U"
              )}
            </Link>
          ) : (
            <Link
              href="/auth/login"
              title={t("nav.login")}
              aria-label={t("nav.login")}
              className="p-2.5 rounded-2xl text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <LogIn className="w-5 h-5" />
            </Link>
          )}
        </div>
      </aside>

      {/* 2. EXPANDED SIDEBAR OVERLAY (Desktop & Tablet) */}
      {isExpanded && (
        <div className="hidden sm:block">
          {/* Blurred backdrop matching Racik visual pattern */}
          <div
            onClick={toggleExpanded}
            className="fixed inset-0 z-40 bg-neutral-900/40 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />

          {/* Expanded Sidebar Panel */}
          <aside
            id="racik-sidebar-expanded"
            role="region"
            aria-label="Expanded Navigation"
            className="w-64 h-screen fixed top-0 left-0 z-50 flex flex-col justify-between p-4 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl select-none animate-in slide-in-from-left duration-200"
          >
            <div>
              {/* Header: Brand Logo + Toggle Close Button */}
              <div className="flex items-center justify-between px-2 py-2 mb-4">
                <Link href="/" className="flex items-center gap-2.5 group">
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

                <button
                  type="button"
                  onClick={toggleExpanded}
                  aria-expanded={true}
                  aria-controls="racik-sidebar-expanded"
                  aria-label={t("nav.collapseSidebar")}
                  title={t("nav.collapseSidebar")}
                  className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <PanelLeftClose className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation items with full labels */}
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
                        onClick={toggleExpanded}
                        className="flex items-center gap-3 px-4 py-3 my-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition-all shadow-sm shadow-amber-600/20 active:scale-98 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 min-h-[44px]"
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
                      onClick={toggleExpanded}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 min-h-[44px] ${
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

            {/* Footer with user info & language */}
            <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
              <div className="px-1 flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-400">Language</span>
                <LanguageSwitcher />
              </div>

              {user ? (
                <div className="flex items-center justify-between p-2 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/60 dark:border-neutral-700/60">
                  <Link
                    href={`/profile/${profile?.username || ""}`}
                    onClick={toggleExpanded}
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
                    className="p-2 text-neutral-400 hover:text-red-500 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Link
                    href="/auth/login"
                    onClick={toggleExpanded}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors min-h-[44px]"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{t("nav.login")}</span>
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={toggleExpanded}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors min-h-[44px]"
                  >
                    <span>{t("nav.register")}</span>
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* 3. MOBILE RESPONSIVE DRAWER (< sm) */}
      {isMobileDrawerOpen && (
        <div className="sm:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Mobile Navigation Drawer">
          {/* Backdrop with click-to-close */}
          <div
            onClick={closeMobileDrawer}
            className="fixed inset-0 bg-neutral-900/50 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />

          {/* Drawer content */}
          <div
            ref={drawerRef}
            className="relative w-72 max-w-[85vw] h-full flex flex-col justify-between p-4 bg-white dark:bg-neutral-900 shadow-2xl border-r border-neutral-200 dark:border-neutral-800 z-50 animate-in slide-in-from-left duration-200"
          >
            <div>
              {/* Header with Close Button */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-neutral-100 dark:border-neutral-800">
                <Link href="/" onClick={closeMobileDrawer} className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-md">
                    <Coffee className="w-4 h-4" />
                  </div>
                  <span className="text-lg font-black tracking-tight text-neutral-900 dark:text-white">
                    Racik
                  </span>
                </Link>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeMobileDrawer}
                  aria-label={t("nav.closeMenu")}
                  className="p-2 rounded-xl text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Nav links */}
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
                        onClick={closeMobileDrawer}
                        className="flex items-center gap-3 px-4 py-3 my-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-sm transition-all min-h-[44px]"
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
                      onClick={closeMobileDrawer}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all min-h-[44px] ${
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

            {/* Mobile Drawer Footer */}
            <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
              <div className="px-1 flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-400">Language</span>
                <LanguageSwitcher />
              </div>

              {user ? (
                <div className="flex items-center justify-between p-2 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/60 dark:border-neutral-700/60">
                  <Link
                    href={`/profile/${profile?.username || ""}`}
                    onClick={closeMobileDrawer}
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
                    className="p-2 text-neutral-400 hover:text-red-500 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Link
                    href="/auth/login"
                    onClick={closeMobileDrawer}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 min-h-[44px]"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{t("nav.login")}</span>
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={closeMobileDrawer}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold min-h-[44px]"
                  >
                    <span>{t("nav.register")}</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
