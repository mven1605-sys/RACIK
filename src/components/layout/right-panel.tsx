"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";
import { Loader2, Search, Sparkles } from "lucide-react";

export function RightPanel() {
  const { t, locale } = useTranslation();
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id;
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [suggestedCreators, setSuggestedCreators] = useState<Profile[]>([]);
  const [isLoadingCreators, setIsLoadingCreators] = useState(true);
  const [followingCreatorId, setFollowingCreatorId] = useState<string | null>(null);
  const [creatorError, setCreatorError] = useState<string | null>(null);

  const categories = [
    { id: "kopi", name: t("categories.kopi"), emoji: "☕" },
    { id: "teh", name: t("categories.teh"), emoji: "🍵" },
    { id: "jus_smoothie", name: t("categories.jus_smoothie"), emoji: "🥤" },
    { id: "mocktail", name: t("categories.mocktail"), emoji: "🍹" },
    { id: "cokelat", name: t("categories.cokelat"), emoji: "🍫" },
    { id: "susu_yogurt", name: t("categories.susu_yogurt"), emoji: "🥛" },
    { id: "tradisional", name: t("categories.tradisional"), emoji: "🫖" },
    { id: "lainnya", name: t("categories.lainnya"), emoji: "🧋" },
  ];

  useEffect(() => {
    let isCurrent = true;

    const loadSuggestedCreators = async () => {
      if (isAuthLoading) return;

      setIsLoadingCreators(true);
      setCreatorError(null);

      let followedIds: string[] = [];
      if (userId) {
        const { data, error } = await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", userId);

        if (error) {
          if (isCurrent) {
            setCreatorError(t("feed.loadCreatorsError"));
            setIsLoadingCreators(false);
          }
          return;
        }

        followedIds = (data ?? []).map((follow: { following_id: string }) => follow.following_id);
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(24);

      if (!isCurrent) return;

      if (error) {
        setCreatorError(t("feed.loadCreatorsError"));
      } else {
        const excludedIds = new Set([userId, ...followedIds]);
        setSuggestedCreators(
          ((data ?? []) as Profile[])
            .filter((creator) => !excludedIds.has(creator.id))
            .slice(0, 3)
        );
      }
      setIsLoadingCreators(false);
    };

    void loadSuggestedCreators();
    return () => {
      isCurrent = false;
    };
  }, [isAuthLoading, locale, supabase, userId]);

  const followCreator = async (creatorId: string) => {
    if (!userId) {
      router.push("/auth/login");
      return;
    }

    setFollowingCreatorId(creatorId);
    setCreatorError(null);
    const { error } = await supabase
      .from("follows")
      .insert({ follower_id: userId, following_id: creatorId });

    if (error) {
      setCreatorError(t("feed.followCreatorError"));
    } else {
      setSuggestedCreators((current) => current.filter((creator) => creator.id !== creatorId));
    }
    setFollowingCreatorId(null);
  };

  return (
    <aside className="w-80 h-screen sticky top-0 p-4 border-l border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hidden lg:flex flex-col gap-6 overflow-y-auto">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
        <input
          type="text"
          placeholder={t("common.searchPlaceholder")}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.currentTarget.value) {
              router.push(`/search?q=${encodeURIComponent(e.currentTarget.value)}`);
            }
          }}
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border-none text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
        />
      </div>

      <div className="rounded-3xl p-4 bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800">
        <h3 className="text-xs font-black uppercase tracking-wider text-neutral-500 mb-3 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>{t("feed.trendingCategories")}</span>
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/explore?category=${category.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors shadow-2xs"
            >
              <span>{category.emoji}</span>
              <span>{category.name}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-3xl p-4 bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800">
        <h3 className="text-xs font-black uppercase tracking-wider text-neutral-500 mb-3">
          {t("feed.suggestedBaristas")}
        </h3>

        {creatorError && (
          <p role="alert" className="mb-3 text-xs text-red-600 dark:text-red-400">
            {creatorError}
          </p>
        )}

        {isLoadingCreators ? (
          <div role="status" className="flex items-center gap-2 text-xs text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
            <span>{t("common.loading")}</span>
          </div>
        ) : suggestedCreators.length === 0 ? (
          <p className="text-xs text-neutral-500">{t("feed.noSuggestedCreators")}</p>
        ) : (
          <div className="space-y-3">
            {suggestedCreators.map((creator) => (
              <div key={creator.id} className="flex items-center justify-between gap-3">
                <Link
                  href={`/profile/${creator.username}`}
                  className="flex min-w-0 items-center gap-2.5 group"
                >
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-amber-100 text-xs font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 flex items-center justify-center">
                    {creator.avatar_url ? (
                      <img src={creator.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      creator.display_name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-neutral-900 dark:text-white group-hover:text-amber-600 transition-colors truncate block">
                      {creator.display_name}
                    </span>
                    <span className="text-[11px] text-neutral-500 truncate block">
                      @{creator.username}
                    </span>
                    {creator.bio && (
                      <span className="text-[11px] text-neutral-400 truncate mt-0.5 block">
                        {creator.bio}
                      </span>
                    )}
                  </div>
                </Link>

                {userId ? (
                  <button
                    type="button"
                    onClick={() => void followCreator(creator.id)}
                    disabled={followingCreatorId !== null}
                    className="px-3 py-1 rounded-full text-xs font-semibold border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-neutral-900 transition-all shrink-0 disabled:opacity-50"
                  >
                    {followingCreatorId === creator.id ? "…" : t("feed.followCreator")}
                  </button>
                ) : (
                  <Link
                    href="/auth/login"
                    className="px-3 py-1 rounded-full text-xs font-semibold border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-neutral-900 transition-all shrink-0"
                  >
                    {t("feed.signInToFollow")}
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="text-[11px] text-neutral-400 px-2 space-y-1 mt-auto">
        <p>© 2026 Racik • The Social Brew Network</p>
        <p className="text-[10px] text-neutral-400">Microblogging & UGC Recipe Sharing for Drinks</p>
      </div>
    </aside>
  );
}
