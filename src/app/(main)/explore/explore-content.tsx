"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { RecipeCard } from "@/components/recipe/recipe-card";
import type { Recipe, DrinkCategory } from "@/types/database";
import { Compass, Loader2 } from "lucide-react";

export default function ExplorePage() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");

  const { t } = useTranslation();
  const supabase = createClient();

  const [selectedCategory, setSelectedCategory] = useState<string>(categoryParam || "all");
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const categories = [
    { id: "all", name: t("categories.all"), emoji: "✨" },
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
    const fetchCategoryRecipes = async () => {
      setIsLoading(true);
      try {
        let query = supabase
          .from("recipes")
          .select("*, author:profiles(*)")
          .order("like_count", { ascending: false });

        if (selectedCategory !== "all") {
          query = query.eq("category", selectedCategory);
        }

        const { data, error } = await query.limit(30);

        if (!error && data) {
          setRecipes(data as unknown as Recipe[]);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchCategoryRecipes();
  }, [selectedCategory]);

  return (
    <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen pb-20">
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 p-4">
        <h1 className="text-base font-extrabold text-neutral-900 dark:text-white flex items-center gap-2 mb-3">
          <Compass className="w-5 h-5 text-amber-600" />
          <span>{t("nav.explore")}</span>
        </h1>

        {/* Category Horizontal Filter */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 flex items-center gap-1.5 transition-all ${
                selectedCategory === cat.id
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
              }`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </header>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-neutral-400 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
          <span className="text-xs">{t("common.loading")}</span>
        </div>
      ) : recipes.length === 0 ? (
        <div className="py-24 px-6 text-center max-w-sm mx-auto">
          <p className="text-sm font-bold text-neutral-800 dark:text-neutral-200">
            No drinks found in this category yet.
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
