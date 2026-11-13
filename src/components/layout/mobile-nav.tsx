"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Home, Compass, PlusCircle, Bookmark, User } from "lucide-react";

export function MobileNav() {
  const pathname = usePathname();
  const { user, profile } = useAuth();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 px-6 py-2.5 flex items-center justify-around shadow-lg">
      <Link
        href="/"
        className={`p-2 rounded-xl flex flex-col items-center ${
          pathname === "/" ? "text-amber-600" : "text-neutral-500"
        }`}
      >
        <Home className="w-5 h-5" />
      </Link>

      <Link
        href="/explore"
        className={`p-2 rounded-xl flex flex-col items-center ${
          pathname === "/explore" ? "text-amber-600" : "text-neutral-500"
        }`}
      >
        <Compass className="w-5 h-5" />
      </Link>

      <Link
        href="/create"
        className="p-2.5 rounded-full bg-amber-600 text-white shadow-md active:scale-95 transition-transform -mt-5"
      >
        <PlusCircle className="w-6 h-6" />
      </Link>

      <Link
        href={user ? "/bookmarks" : "/auth/login"}
        className={`p-2 rounded-xl flex flex-col items-center ${
          pathname === "/bookmarks" ? "text-amber-600" : "text-neutral-500"
        }`}
      >
        <Bookmark className="w-5 h-5" />
      </Link>

      <Link
        href={user && profile?.username ? `/profile/${profile.username}` : "/auth/login"}
        className={`p-2 rounded-xl flex flex-col items-center ${
          pathname.startsWith("/profile") ? "text-amber-600" : "text-neutral-500"
        }`}
      >
        <User className="w-5 h-5" />
      </Link>
    </nav>
  );
}
