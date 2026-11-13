"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { RecipeCard } from "@/components/recipe/recipe-card";
import type { Recipe } from "@/types/database";
import { Bookmark, Loader2, Compass } from "lucide-react";

export default function BookmarksPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const supabase = createClient();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchBookmarks = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("bookmarks")
          .select("recipe:recipes(*, author:profiles(*))")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (!error && data) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const bookmarkedRecipes = data.map((b: any) => b.recipe).filter(Boolean);
          setRecipes(bookmarkedRecipes);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchBookmarks();
  }, [user]);

  return (
    <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen pb-20">
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 p-4">
        <h1 className="text-base font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-amber-600" />
          <span>{t("nav.bookmarks")}</span>
        </h1>
      </header>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-neutral-400 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
          <span className="text-xs">{t("common.loading")}</span>
        </div>
      ) : recipes.length === 0 ? (
        <div className="py-24 px-6 text-center max-w-sm mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 mx-auto flex items-center justify-center mb-4">
            <Bookmark className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-neutral-900 dark:text-white">
            No saved recipes yet
          </h4>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Click the bookmark icon on any drink recipe to save it for your next brewing session.
          </p>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 mt-5 px-4 py-2 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold text-xs transition-all"
          >
            <Compass className="w-4 h-4" />
            <span>{t("nav.explore")}</span>
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800/60">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
}
