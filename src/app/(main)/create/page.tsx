"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { getImageFileError, uploadImage } from "@/lib/supabase/storage";
import type { DrinkCategory, Ingredient, RecipeStep } from "@/types/database";
import {
  Coffee,
  Plus,
  Trash2,
  ArrowLeft,
  Loader2,
  Image as ImageIcon,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

export default function CreateRecipePage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const supabase = createClient();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<DrinkCategory>("kopi");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { name: "", amount: "", unit: "" },
  ]);

  const [steps, setSteps] = useState<RecipeStep[]>([
    { order: 1, instruction: "" },
  ]);

  useEffect(() => {
    if (!coverFile) {
      const timer = setTimeout(() => {
        setCoverPreviewUrl(null);
      }, 0);
      return () => clearTimeout(timer);
    }

    const previewUrl = URL.createObjectURL(coverFile);
    const timer = setTimeout(() => {
      setCoverPreviewUrl(previewUrl);
    }, 0);
    return () => {
      clearTimeout(timer);
      URL.revokeObjectURL(previewUrl);
    };
  }, [coverFile]);

  const addIngredient = () => {
    setIngredients([...ingredients, { name: "", amount: "", unit: "" }]);
  };

  const removeIngredient = (index: number) => {
    if (ingredients.length === 1) return;
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const updateIngredient = (index: number, field: keyof Ingredient, value: string) => {
    const updated = [...ingredients];
    updated[index][field] = value;
    setIngredients(updated);
  };

  const addStep = () => {
    setSteps([...steps, { order: steps.length + 1, instruction: "" }]);
  };

  const removeStep = (index: number) => {
    if (steps.length === 1) return;
    const filtered = steps
      .filter((_, i) => i !== index)
      .map((step, idx) => ({ ...step, order: idx + 1 }));
    setSteps(filtered);
  };

  const updateStep = (index: number, instruction: string) => {
    const updated = [...steps];
    updated[index].instruction = instruction;
    setSteps(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/auth/login");
      return;
    }

    if (!title.trim()) {
      setErrorMsg("Please enter a recipe title.");
      return;
    }

    // Filter valid ingredients
    const validIngredients = ingredients.filter((ing) => ing.name.trim() !== "");
    if (validIngredients.length === 0) {
      setErrorMsg("Please add at least one ingredient.");
      return;
    }

    // Filter valid steps
    const validSteps = steps.filter((step) => step.instruction.trim() !== "");
    if (validSteps.length === 0) {
      setErrorMsg("Please add at least one instruction step.");
      return;
    }

    const tags = tagInput
      .split(",")
      .map((t) => t.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""))
      .filter(Boolean);

    setIsSubmitting(true);
    setErrorMsg(null);

    let uploadedImagePath: string | null = null;
    try {
      let coverImageUrl: string | null = null;
      if (coverFile) {
        const uploadedImage = await uploadImage(supabase, "recipe-images", user.id, coverFile);
        uploadedImagePath = uploadedImage.path;
        coverImageUrl = uploadedImage.publicUrl;
      }

      const { data, error } = await supabase
        .from("recipes")
        .insert({
          author_id: user.id,
          title: title.trim(),
          description: description.trim() || null,
          category,
          cover_image_url: coverImageUrl,
          ingredients: validIngredients,
          steps: validSteps,
          tags,
        })
        .select("id")
        .single();

      if (error) {
        throw error;
      }

      router.push(`/recipe/${data.id}`);
      router.refresh();
    } catch (err: unknown) {
      if (uploadedImagePath) {
        try {
          await supabase.storage.from("recipe-images").remove([uploadedImagePath]);
        } catch {
          // The uploaded file can be cleaned up manually if removal fails.
        }
      }
      setErrorMsg((err as Error).message || "Failed to publish recipe.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen pb-24">
      {/* Top Header */}
      <div className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
          </Link>
          <h1 className="text-base font-bold text-neutral-900 dark:text-white">
            {t("nav.create")}
          </h1>
        </div>

        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="px-4 py-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>{isSubmitting ? t("recipe.publishing") : t("recipe.publish")}</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6">
        {errorMsg && (
          <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400">
            {errorMsg}
          </div>
        )}

        {/* Recipe Title */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
            {t("recipe.title")} *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("recipe.titlePlaceholder")}
            className="w-full text-lg sm:text-xl font-black px-4 py-3 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800/80 text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 transition-all"
          />
        </div>

        {/* Category Selector */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
            {t("recipe.category")}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "kopi", name: t("categories.kopi"), emoji: "☕" },
              { id: "teh", name: t("categories.teh"), emoji: "🍵" },
              { id: "jus_smoothie", name: t("categories.jus_smoothie"), emoji: "🥤" },
              { id: "mocktail", name: t("categories.mocktail"), emoji: "🍹" },
              { id: "cokelat", name: t("categories.cokelat"), emoji: "🍫" },
              { id: "susu_yogurt", name: t("categories.susu_yogurt"), emoji: "🥛" },
              { id: "tradisional", name: t("categories.tradisional"), emoji: "🫖" },
              { id: "lainnya", name: t("categories.lainnya"), emoji: "🧋" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id as DrinkCategory)}
                className={`py-2 px-3 rounded-2xl text-xs font-semibold flex items-center gap-2 border transition-all ${
                  category === cat.id
                    ? "bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-700 dark:text-amber-400 shadow-xs"
                    : "border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                }`}
              >
                <span>{cat.emoji}</span>
                <span className="truncate">{cat.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Description / Story */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
            {t("recipe.description")}
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("recipe.descriptionPlaceholder")}
            className="w-full text-sm px-4 py-3 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800/80 text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 transition-all resize-none"
          />
        </div>

        {/* Ingredients list */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              {t("recipe.ingredients")} *
            </label>
            <button
              type="button"
              onClick={addIngredient}
              className="text-xs font-bold text-amber-600 dark:text-amber-500 hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t("recipe.addIngredient")}</span>
            </button>
          </div>

          <div className="space-y-2">
            {ingredients.map((ing, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={t("recipe.ingredientName")}
                  value={ing.name}
                  onChange={(e) => updateIngredient(idx, "name", e.target.value)}
                  className="flex-3 px-3.5 py-2 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
                />
                <input
                  type="text"
                  placeholder={t("recipe.amount")}
                  value={ing.amount}
                  onChange={(e) => updateIngredient(idx, "amount", e.target.value)}
                  className="flex-1 min-w-[60px] px-3.5 py-2 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
                />
                <input
                  type="text"
                  placeholder={t("recipe.unit")}
                  value={ing.unit}
                  onChange={(e) => updateIngredient(idx, "unit", e.target.value)}
                  className="flex-1 min-w-[60px] px-3.5 py-2 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
                />
                {ingredients.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeIngredient(idx)}
                    className="p-2 text-neutral-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step-by-Step Instructions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              {t("recipe.steps")} *
            </label>
            <button
              type="button"
              onClick={addStep}
              className="text-xs font-bold text-amber-600 dark:text-amber-500 hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t("recipe.addStep")}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-xs font-bold flex items-center justify-center shrink-0 mt-2">
                  {step.order}
                </span>
                <textarea
                  rows={2}
                  placeholder={t("recipe.stepPlaceholder", { number: step.order })}
                  value={step.instruction}
                  onChange={(e) => updateStep(idx, e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all resize-none"
                />
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeStep(idx)}
                    className="p-2 text-neutral-400 hover:text-red-500 transition-colors mt-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recipe cover image */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
            {t("recipe.coverImage")}
          </label>
          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-neutral-300 dark:border-neutral-700 px-4 py-2.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 focus-within:ring-2 focus-within:ring-amber-500/40">
              <ImageIcon className="h-4 w-4 text-amber-600" />
              <span>{coverFile ? t("recipe.changeImage") : t("recipe.chooseImage")}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (!file) return;
                  const fileError = getImageFileError(file);
                  if (fileError) {
                    setErrorMsg(fileError);
                    event.currentTarget.value = "";
                    return;
                  }
                  setErrorMsg(null);
                  setCoverFile(file);
                }}
              />
            </label>
            {coverFile && (
              <button
                type="button"
                onClick={() => setCoverFile(null)}
                className="text-xs font-medium text-neutral-500 underline underline-offset-2 hover:text-neutral-800 dark:hover:text-neutral-200"
              >
                {t("recipe.removeImage")}
              </button>
            )}
          </div>
          <p className="mt-2 text-[11px] text-neutral-500">{t("recipe.imageUploadHint")}</p>
          {coverPreviewUrl && (
            <div className="mt-3 rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 max-h-48">
              <img
                src={coverPreviewUrl}
                alt="Pratinjau foto sampul resep"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Tags */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
            {t("recipe.tags")}
          </label>
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder={t("recipe.tagsPlaceholder")}
            className="w-full px-4 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
          />
        </div>
      </form>
    </div>
  );
}
