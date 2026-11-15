"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { RecipeCard } from "@/components/recipe/recipe-card";
import type { Recipe, Profile } from "@/types/database";
import { Search, Loader2, User } from "lucide-react";

export default function SearchPage() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") || "";

  const { t } = useTranslation();
  const supabase = createClient();

  const [searchTerm, setSearchTerm] = useState(q);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!searchTerm.trim()) {
        setRecipes([]);
        setProfiles([]);
        return;
      }

      setIsLoading(true);
      try {
        const query = searchTerm.trim();

        // Search recipes by title, description or tags
        const { data: recipeData } = await supabase
          .from("recipes")
          .select("*, author:profiles(*)")
          .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
          .order("created_at", { ascending: false })
          .limit(20);

        if (recipeData) {
          setRecipes(recipeData as unknown as Recipe[]);
        }

        // Search profiles
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
          .limit(5);

        if (profileData) {
          setProfiles(profileData as Profile[]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  return (
    <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen pb-20">
      {/* Search Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 p-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t("common.searchPlaceholder")}
            autoFocus
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border-none text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
          />
        </div>
      </header>

      {/* Matching Creators / Baristas */}
      {profiles.length > 0 && (
        <div className="p-4 border-b border-neutral-100 dark:border-neutral-800">
          <h2 className="text-xs font-black uppercase tracking-wider text-neutral-400 mb-2">
            Creators
          </h2>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {profiles.map((p) => (
              <Link
                key={p.id}
                href={`/profile/${p.username}`}
                className="flex items-center gap-3 py-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 font-bold text-xs flex items-center justify-center">
                  {p.display_name?.charAt(0).toUpperCase() || "U"}
                </div>
                <div>
                  <p className="text-xs font-bold text-neutral-900 dark:text-white">
                    {p.display_name}
                  </p>
                  <p className="text-[11px] text-neutral-400">@{p.username}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recipes Stream */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-neutral-400 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
          <span className="text-xs">{t("common.loading")}</span>
        </div>
      ) : recipes.length === 0 ? (
        <div className="py-24 px-6 text-center max-w-sm mx-auto">
          <p className="text-xs text-neutral-500">
            {searchTerm.trim() ? "No drink recipes match your search." : "Type above to search for recipes, ingredients, or creators."}
          </p>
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
