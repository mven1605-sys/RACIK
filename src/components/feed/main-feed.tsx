"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { RecipeCard } from "@/components/recipe/recipe-card";
import type { Recipe } from "@/types/database";
import { Coffee, PlusCircle, Loader2, Sparkles } from "lucide-react";

export function MainFeed() {
  const { user, profile } = useAuth();
  const { t } = useTranslation();
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<"forYou" | "following">("forYou");
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRecipes = async () => {
    setIsLoading(true);
    try {
      if (activeTab === "forYou") {
        // Chronological latest recipes
        const { data, error } = await supabase
          .from("recipes")
          .select("*, author:profiles(*)")
          .order("created_at", { ascending: false })
          .limit(20);

        if (!error && data) {
          setRecipes(data as unknown as Recipe[]);
        }
      } else {
        // Following feed
        if (!user) {
          setRecipes([]);
          setIsLoading(false);
          return;
        }

        // Get followed user ids
        const { data: followData } = await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", user.id);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const followingIds = followData?.map((f: any) => f.following_id) || [];

        if (followingIds.length === 0) {
          setRecipes([]);
          setIsLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from("recipes")
          .select("*, author:profiles(*)")
          .in("author_id", followingIds)
          .order("created_at", { ascending: false })
          .limit(20);

        if (!error && data) {
          setRecipes(data as unknown as Recipe[]);
        }
      }
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRecipes();
    }, 0);
    return () => clearTimeout(timer);
  }, [activeTab, user]);

  const handleRecipeDeleted = (deletedId: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== deletedId));
  };

  return (
    <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen pb-20">
      {/* Top Header & Feed Tabs */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex border-b border-neutral-200/80 dark:border-neutral-800">
          <button
            onClick={() => setActiveTab("forYou")}
            className={`flex-1 py-3.5 text-center text-sm font-bold transition-colors relative ${
              activeTab === "forYou"
                ? "text-neutral-900 dark:text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
            }`}
          >
            <span>{t("feed.forYou")}</span>
            {activeTab === "forYou" && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-1 bg-amber-600 rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("following")}
            className={`flex-1 py-3.5 text-center text-sm font-bold transition-colors relative ${
              activeTab === "following"
                ? "text-neutral-900 dark:text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
            }`}
          >
            <span>{t("feed.following")}</span>
            {activeTab === "following" && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-1 bg-amber-600 rounded-full" />
            )}
          </button>
        </div>
      </header>

      {/* Quick Compose Prompt (Microblog style) */}
      <div className="p-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 font-bold text-xs flex items-center justify-center shrink-0">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt="Avatar"
              className="w-full h-full object-cover rounded-full"
            />
          ) : (
            <Coffee className="w-5 h-5 text-amber-600" />
          )}
        </div>
        <Link
          href={user ? "/create" : "/auth/login"}
          className="flex-1 bg-neutral-100 dark:bg-neutral-800/80 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400 text-sm px-4 py-2.5 rounded-2xl transition-colors cursor-pointer flex items-center justify-between"
        >
          <span>Share a new brew, recipe, or drink idea...</span>
          <PlusCircle className="w-4 h-4 text-amber-600" />
        </Link>
      </div>

      {/* Feed Stream */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-neutral-400 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
          <span className="text-xs">{t("common.loading")}</span>
        </div>
      ) : recipes.length === 0 ? (
        <div className="py-20 px-6 text-center max-w-sm mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 mx-auto flex items-center justify-center mb-4">
            <Sparkles className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-neutral-900 dark:text-white">
            {t("feed.noRecipesTitle")}
          </h4>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {t("feed.noRecipesDesc")}
          </p>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 mt-5 px-4 py-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-sm shadow-amber-600/20 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t("feed.createFirst")}</span>
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800/60">
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onDeleted={handleRecipeDeleted}
            />
          ))}
        </div>
      )}
    </div>
  );
}
