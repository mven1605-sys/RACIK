"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { formatTimeAgo } from "@/lib/utils";
import type { Recipe, Comment } from "@/types/database";
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Trash2,
  Check,
  Send,
  Loader2,
  CheckCircle2,
  UserPlus,
  UserCheck,
} from "lucide-react";

export default function RecipeContent() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { user } = useAuth();
  const { t, locale } = useTranslation();
  const supabase = createClient();

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchRecipeData = async () => {
      setIsLoading(true);
      try {
        // Fetch recipe
        const { data: recipeData, error: recipeErr } = await supabase
          .from("recipes")
          .select("*, author:profiles(*)")
          .eq("id", id)
          .single();

        if (recipeErr || !recipeData) {
          setIsLoading(false);
          return;
        }

        const r = recipeData as unknown as Recipe;
        setRecipe(r);
        setLikeCount(r.like_count || 0);
        setBookmarkCount(r.bookmark_count || 0);

        // Fetch comments
        const { data: commentData } = await supabase
          .from("comments")
          .select("*, author:profiles(*)")
          .eq("recipe_id", id)
          .order("created_at", { ascending: true });

        if (commentData) {
          setComments(commentData as unknown as Comment[]);
        }

        // Check if user liked, bookmarked, or follows author
        if (user) {
          const { data: likeRes } = await supabase
            .from("likes")
            .select("id")
            .eq("user_id", user.id)
            .eq("recipe_id", id)
            .maybeSingle();

          setIsLiked(!!likeRes);

          const { data: bmarkRes } = await supabase
            .from("bookmarks")
            .select("id")
            .eq("user_id", user.id)
            .eq("recipe_id", id)
            .maybeSingle();

          setIsBookmarked(!!bmarkRes);

          if (r.author_id && r.author_id !== user.id) {
            const { data: followRes } = await supabase
              .from("follows")
              .select("id")
              .eq("follower_id", user.id)
              .eq("following_id", r.author_id)
              .maybeSingle();

            setIsFollowing(!!followRes);
          }
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchRecipeData();
  }, [id, user]);

  const handleLike = async () => {
    if (!user) {
      router.push("/auth/login");
      return;
    }

    const next = !isLiked;
    setIsLiked(next);
    setLikeCount((prev) => (next ? prev + 1 : Math.max(0, prev - 1)));

    if (next) {
      await supabase.from("likes").insert({ user_id: user.id, recipe_id: id });
    } else {
      await supabase.from("likes").delete().match({ user_id: user.id, recipe_id: id });
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      router.push("/auth/login");
      return;
    }

    const next = !isBookmarked;
    setIsBookmarked(next);
    setBookmarkCount((prev) => (next ? prev + 1 : Math.max(0, prev - 1)));

    if (next) {
      await supabase.from("bookmarks").insert({ user_id: user.id, recipe_id: id });
    } else {
      await supabase.from("bookmarks").delete().match({ user_id: user.id, recipe_id: id });
    }
  };

  const handleFollow = async () => {
    if (!user || !recipe) {
      router.push("/auth/login");
      return;
    }

    const next = !isFollowing;
    setIsFollowing(next);

    if (next) {
      await supabase.from("follows").insert({ follower_id: user.id, following_id: recipe.author_id });
    } else {
      await supabase.from("follows").delete().match({ follower_id: user.id, following_id: recipe.author_id });
    }
  };

  const handleShare = async () => {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDelete = async () => {
    if (!recipe || !confirm(t("recipe.deleteConfirm"))) return;
    const { error } = await supabase.from("recipes").delete().eq("id", recipe.id);
    if (!error) {
      router.push("/");
    } else {
      alert("Failed to delete recipe");
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/auth/login");
      return;
    }

    if (!newComment.trim()) return;

    setIsSubmittingComment(true);
    const { data, error } = await supabase
      .from("comments")
      .insert({
        user_id: user.id,
        recipe_id: id,
        content: newComment.trim(),
      })
      .select("*, author:profiles(*)")
      .single();

    if (!error && data) {
      setComments((prev) => [...prev, data as unknown as Comment]);
      setNewComment("");
    }
    setIsSubmittingComment(false);
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Delete comment?")) return;
    const { error } = await supabase.from("comments").delete().eq("id", commentId);
    if (!error) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen py-24 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen p-8 text-center">
        <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Recipe not found</h2>
        <Link href="/" className="mt-4 inline-block text-xs font-semibold text-amber-600 hover:underline">
          Return to Feed
        </Link>
      </div>
    );
  }

  const isOwner = user && user.id === recipe.author_id;

  return (
    <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen pb-24">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
          </button>
          <span className="text-sm font-bold text-neutral-900 dark:text-white truncate">
            {recipe.title}
          </span>
        </div>

        {isOwner && (
          <button
            onClick={handleDelete}
            title={t("common.delete")}
            className="p-2 text-neutral-400 hover:text-red-500 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Cover Image */}
      {recipe.cover_image_url && (
        <div className="w-full max-h-96 overflow-hidden bg-neutral-100 dark:bg-neutral-800">
          <img
            src={recipe.cover_image_url}
            alt={recipe.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="p-4 sm:p-6 space-y-6">
        {/* Author row */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/profile/${recipe.author?.username}`}
            className="flex items-center gap-3 group"
          >
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 font-bold text-sm flex items-center justify-center overflow-hidden border border-amber-200/50 dark:border-amber-800/50">
              {recipe.author?.avatar_url ? (
                <img
                  src={recipe.author.avatar_url}
                  alt={recipe.author.display_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                recipe.author?.display_name?.charAt(0).toUpperCase() || "B"
              )}
            </div>
            <div>
              <p className="font-extrabold text-sm text-neutral-900 dark:text-white group-hover:underline">
                {recipe.author?.display_name || "Barista"}
              </p>
              <p className="text-xs text-neutral-400">@{recipe.author?.username || "barista"}</p>
            </div>
          </Link>

          {user && !isOwner && (
            <button
              onClick={handleFollow}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isFollowing
                  ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700"
                  : "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800"
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Follow</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Title, Category & Date */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/60">
              {recipe.category}
            </span>
            <span className="text-xs text-neutral-400">
              {formatTimeAgo(recipe.created_at, locale)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white leading-tight">
            {recipe.title}
          </h1>
          {recipe.description && (
            <p className="mt-3 text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {recipe.description}
            </p>
          )}
        </div>

        {/* Action bar */}
        <div className="py-3 px-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 flex items-center justify-around">
          <button
            onClick={handleLike}
            className={`flex items-center gap-2 text-xs font-semibold transition-colors ${
              isLiked ? "text-red-500" : "text-neutral-600 dark:text-neutral-400 hover:text-red-500"
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
            <span>{likeCount}</span>
          </button>

          <a
            href="#comments"
            className="flex items-center gap-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-amber-600 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{comments.length}</span>
          </a>

          <button
            onClick={handleBookmark}
            className={`flex items-center gap-2 text-xs font-semibold transition-colors ${
              isBookmarked ? "text-amber-600" : "text-neutral-600 dark:text-neutral-400 hover:text-amber-600"
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-current" : ""}`} />
            <span>{bookmarkCount}</span>
          </button>

          <button
            onClick={handleShare}
            className="flex items-center gap-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? t("common.copied") : t("common.share")}</span>
          </button>
        </div>

        {/* Ingredients section */}
        {recipe.ingredients && recipe.ingredients.length > 0 && (
          <div className="rounded-3xl p-5 bg-neutral-50/80 dark:bg-neutral-800/30 border border-neutral-200/80 dark:border-neutral-800">
            <h3 className="text-sm font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200 mb-3 flex items-center gap-2">
              <span>🧂</span>
              <span>{t("recipe.ingredients")}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recipe.ingredients.map((ing, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60 text-xs"
                >
                  <span className="font-semibold text-neutral-900 dark:text-white">
                    {ing.name}
                  </span>
                  <span className="text-amber-600 dark:text-amber-400 font-bold">
                    {ing.amount} {ing.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Steps section */}
        {recipe.steps && recipe.steps.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200 flex items-center gap-2">
              <span>📋</span>
              <span>{t("recipe.steps")}</span>
            </h3>
            <div className="space-y-3">
              {recipe.steps.map((step) => (
                <div
                  key={step.order}
                  className="flex items-start gap-3.5 p-4 rounded-2xl bg-white dark:bg-neutral-850 border border-neutral-200/60 dark:border-neutral-800"
                >
                  <span className="w-7 h-7 rounded-xl bg-amber-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                    {step.order}
                  </span>
                  <p className="text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed mt-0.5">
                    {step.instruction}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        {recipe.tags && recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {recipe.tags.map((tag) => (
              <Link
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}`}
                className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-amber-600"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Comments Section */}
        <div id="comments" className="pt-6 border-t border-neutral-200 dark:border-neutral-800 space-y-4">
          <h3 className="text-sm font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
            {t("recipe.comments")} ({comments.length})
          </h3>

          {/* Add comment form */}
          {user ? (
            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                placeholder="Write a comment or variation idea..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
              <button
                type="submit"
                disabled={isSubmittingComment || !newComment.trim()}
                className="px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 shrink-0"
              >
                {isSubmittingComment ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Send</span>
              </button>
            </form>
          ) : (
            <div className="p-3 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-center text-xs text-neutral-500">
              <Link href="/auth/login" className="font-semibold text-amber-600 hover:underline">
                Sign in
              </Link>{" "}
              to join the discussion and share your thoughts.
            </div>
          )}

          {/* Comments list */}
          <div className="space-y-3 pt-2">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/50 dark:border-neutral-800/60 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 font-bold text-xs flex items-center justify-center shrink-0">
                    {comment.author?.display_name?.charAt(0).toUpperCase() || "U"}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-neutral-900 dark:text-white">
                        {comment.author?.display_name || "User"}
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        @{comment.author?.username || "user"}
                      </span>
                      <span className="text-neutral-300 dark:text-neutral-700 text-[10px]">·</span>
                      <span className="text-[10px] text-neutral-400">
                        {formatTimeAgo(comment.created_at, locale)}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-1 leading-relaxed">
                      {comment.content}
                    </p>
                  </div>
                </div>

                {user && user.id === comment.user_id && (
                  <button
                    onClick={() => handleDeleteComment(comment.id)}
                    className="p-1 text-neutral-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
