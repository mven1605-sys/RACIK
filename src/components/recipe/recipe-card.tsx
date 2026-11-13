"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { formatTimeAgo } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Recipe } from "@/types/database";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Trash2,
  Check,
  Coffee,
} from "lucide-react";

interface RecipeCardProps {
  recipe: Recipe;
  onDeleted?: (recipeId: string) => void;
}

export function RecipeCard({ recipe, onDeleted }: RecipeCardProps) {
  const { user, profile } = useAuth();
  const { t, locale } = useTranslation();
  const router = useRouter();
  const supabase = createClient();

  const [isLiked, setIsLiked] = useState(recipe.is_liked || false);
  const [likeCount, setLikeCount] = useState(recipe.like_count || 0);
  const [isBookmarked, setIsBookmarked] = useState(recipe.is_bookmarked || false);
  const [bookmarkCount, setBookmarkCount] = useState(recipe.bookmark_count || 0);
  const [copied, setCopied] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isOwner = user && user.id === recipe.author_id;

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      router.push("/auth/login");
      return;
    }

    // Optimistic update
    const nextState = !isLiked;
    setIsLiked(nextState);
    setLikeCount((prev) => (nextState ? prev + 1 : Math.max(0, prev - 1)));

    if (nextState) {
      await supabase.from("likes").insert({ user_id: user.id, recipe_id: recipe.id });
    } else {
      await supabase.from("likes").delete().match({ user_id: user.id, recipe_id: recipe.id });
    }
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      router.push("/auth/login");
      return;
    }

    const nextState = !isBookmarked;
    setIsBookmarked(nextState);
    setBookmarkCount((prev) => (nextState ? prev + 1 : Math.max(0, prev - 1)));

    if (nextState) {
      await supabase.from("bookmarks").insert({ user_id: user.id, recipe_id: recipe.id });
    } else {
      await supabase.from("bookmarks").delete().match({ user_id: user.id, recipe_id: recipe.id });
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/recipe/${recipe.id}`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm(t("recipe.deleteConfirm"))) return;

    setIsDeleting(true);
    const { error } = await supabase.from("recipes").delete().eq("id", recipe.id);
    if (!error) {
      if (onDeleted) {
        onDeleted(recipe.id);
      } else {
        router.refresh();
      }
    } else {
      alert("Failed to delete recipe.");
      setIsDeleting(false);
    }
  };

  const authorName = recipe.author?.display_name || "Anonymous Barista";
  const authorUsername = recipe.author?.username || "barista";

  return (
    <article className="p-4 sm:p-5 border-b border-neutral-100 dark:border-neutral-800/80 hover:bg-neutral-50/50 dark:hover:bg-neutral-900/30 transition-colors">
      <div className="flex items-start gap-3">
        {/* Author Avatar */}
        <Link
          href={`/profile/${authorUsername}`}
          className="shrink-0 group"
        >
          <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 font-bold text-xs flex items-center justify-center overflow-hidden border border-amber-200/50 dark:border-amber-800/50 group-hover:scale-105 transition-transform">
            {recipe.author?.avatar_url ? (
              <img
                src={recipe.author.avatar_url}
                alt={authorName}
                className="w-full h-full object-cover"
              />
            ) : (
              authorName.charAt(0).toUpperCase()
            )}
          </div>
        </Link>

        {/* Post Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <Link
                href={`/profile/${authorUsername}`}
                className="font-bold text-sm text-neutral-900 dark:text-white hover:underline truncate"
              >
                {authorName}
              </Link>
              <span className="text-xs text-neutral-400">@{authorUsername}</span>
              <span className="text-neutral-300 dark:text-neutral-700 text-xs">·</span>
              <span className="text-xs text-neutral-400">
                {formatTimeAgo(recipe.created_at, locale)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/60">
                {recipe.category}
              </span>
              {isOwner && (
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  title={t("common.delete")}
                  className="p-1 text-neutral-400 hover:text-red-500 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Recipe Title & Story */}
          <Link href={`/recipe/${recipe.id}`} className="block group mt-1.5">
            <h3 className="text-base font-extrabold text-neutral-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-500 transition-colors">
              {recipe.title}
            </h3>
            {recipe.description && (
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300 line-clamp-3 leading-relaxed">
                {recipe.description}
              </p>
            )}
          </Link>

          {/* Ingredients Preview */}
          {recipe.ingredients && recipe.ingredients.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {recipe.ingredients.slice(0, 4).map((ing, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200/50 dark:border-neutral-700/50"
                >
                  ☕ {ing.name} ({ing.amount} {ing.unit})
                </span>
              ))}
              {recipe.ingredients.length > 4 && (
                <span className="text-[11px] text-neutral-400 font-medium self-center px-1">
                  +{recipe.ingredients.length - 4} more
                </span>
              )}
            </div>
          )}

          {/* Cover Image */}
          {recipe.cover_image_url && (
            <Link
              href={`/recipe/${recipe.id}`}
              className="mt-3 block overflow-hidden rounded-2xl border border-neutral-200/80 dark:border-neutral-800 group"
            >
              <img
                src={recipe.cover_image_url}
                alt={recipe.title}
                className="w-full max-h-80 object-cover group-hover:scale-102 transition-transform duration-300"
              />
            </Link>
          )}

          {/* Tags */}
          {recipe.tags && recipe.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {recipe.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/search?q=${encodeURIComponent(tag)}`}
                  className="text-xs text-amber-700 dark:text-amber-400 hover:underline font-medium"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          {/* Actions / Engagement Bar */}
          <div className="mt-3.5 flex items-center justify-between text-neutral-500 max-w-md pt-2">
            {/* Comment */}
            <Link
              href={`/recipe/${recipe.id}#comments`}
              className="flex items-center gap-1.5 text-xs hover:text-amber-600 transition-colors group"
            >
              <div className="p-1.5 rounded-full group-hover:bg-amber-50 dark:group-hover:bg-neutral-800 transition-colors">
                <MessageCircle className="w-4 h-4" />
              </div>
              <span>{recipe.comment_count || 0}</span>
            </Link>

            {/* Like */}
            <button
              onClick={handleLike}
              className={`flex items-center gap-1.5 text-xs transition-colors group ${
                isLiked ? "text-red-500 font-semibold" : "hover:text-red-500"
              }`}
            >
              <div
                className={`p-1.5 rounded-full group-hover:bg-red-50 dark:group-hover:bg-neutral-800 transition-colors ${
                  isLiked ? "text-red-500 fill-red-500" : ""
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
              </div>
              <span>{likeCount}</span>
            </button>

            {/* Bookmark */}
            <button
              onClick={handleBookmark}
              className={`flex items-center gap-1.5 text-xs transition-colors group ${
                isBookmarked ? "text-amber-600 font-semibold" : "hover:text-amber-600"
              }`}
            >
              <div className="p-1.5 rounded-full group-hover:bg-amber-50 dark:group-hover:bg-neutral-800 transition-colors">
                <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-current" : ""}`} />
              </div>
              <span>{bookmarkCount}</span>
            </button>

            {/* Share */}
            <button
              onClick={handleShare}
              title={copied ? t("common.copied") : t("common.share")}
              className="flex items-center gap-1.5 text-xs hover:text-neutral-900 dark:hover:text-white transition-colors group"
            >
              <div className="p-1.5 rounded-full group-hover:bg-neutral-100 dark:group-hover:bg-neutral-800 transition-colors">
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
              </div>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
