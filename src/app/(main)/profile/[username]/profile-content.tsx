"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useTranslation } from "@/context/language-context";
import { createClient } from "@/lib/supabase/client";
import { RecipeCard } from "@/components/recipe/recipe-card";
import type { Profile, Recipe } from "@/types/database";
import { ArrowLeft, Loader2, UserPlus, UserCheck, Settings, Coffee } from "lucide-react";

export default function ProfileContent() {
  const params = useParams();
  const username = params?.username as string;

  const { user } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!username) return;

    const fetchProfileData = async () => {
      setIsLoading(true);
      try {
        const { data: profileData, error: profileErr } = await supabase
          .from("profiles")
          .select("*")
          .eq("username", username)
          .single();

        if (profileErr || !profileData) {
          setIsLoading(false);
          return;
        }

        const p = profileData as Profile;
        setProfile(p);

        // Fetch user's recipes
        const { data: recipesData } = await supabase
          .from("recipes")
          .select("*, author:profiles(*)")
          .eq("author_id", p.id)
          .order("created_at", { ascending: false });

        if (recipesData) {
          setRecipes(recipesData as unknown as Recipe[]);
        }

        // Fetch followers count
        const { count: fCount } = await supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("following_id", p.id);

        setFollowerCount(fCount || 0);

        // Fetch following count
        const { count: fingCount } = await supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", p.id);

        setFollowingCount(fingCount || 0);

        // Check if current user is following this profile
        if (user && user.id !== p.id) {
          const { data: followRes } = await supabase
            .from("follows")
            .select("id")
            .eq("follower_id", user.id)
            .eq("following_id", p.id)
            .maybeSingle();

          setIsFollowing(!!followRes);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfileData();
  }, [username, user]);

  const handleFollow = async () => {
    if (!user || !profile) {
      router.push("/auth/login");
      return;
    }

    const next = !isFollowing;
    setIsFollowing(next);
    setFollowerCount((prev) => (next ? prev + 1 : Math.max(0, prev - 1)));

    if (next) {
      await supabase.from("follows").insert({ follower_id: user.id, following_id: profile.id });
    } else {
      await supabase.from("follows").delete().match({ follower_id: user.id, following_id: profile.id });
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen py-24 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen p-8 text-center">
        <h2 className="text-lg font-bold text-neutral-900 dark:text-white">User not found</h2>
        <Link href="/" className="mt-4 inline-block text-xs font-semibold text-amber-600 hover:underline">
          Return to Feed
        </Link>
      </div>
    );
  }

  const isSelf = user && user.id === profile.id;

  return (
    <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 p-4 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
        </button>
        <div>
          <h1 className="text-sm font-bold text-neutral-900 dark:text-white">
            {profile.display_name}
          </h1>
          <p className="text-[11px] text-neutral-400">{recipes.length} recipes</p>
        </div>
      </div>

      {/* Profile Bio Card */}
      <div className="p-6 border-b border-neutral-100 dark:border-neutral-800 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 font-bold text-2xl flex items-center justify-center overflow-hidden border-2 border-amber-200 dark:border-amber-800">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name}
                className="w-full h-full object-cover"
              />
            ) : (
              profile.display_name.charAt(0).toUpperCase()
            )}
          </div>

          {isSelf ? (
            <Link
              href="/settings"
              className="px-4 py-2 rounded-2xl border border-neutral-300 dark:border-neutral-700 text-xs font-bold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors flex items-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </Link>
          ) : user ? (
            <button
              onClick={handleFollow}
              className={`px-5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs ${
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
          ) : null}
        </div>

        <div>
          <h2 className="text-lg font-black text-neutral-900 dark:text-white">
            {profile.display_name}
          </h2>
          <p className="text-xs text-neutral-400">@{profile.username}</p>
          {profile.bio && (
            <p className="text-sm text-neutral-700 dark:text-neutral-300 mt-2 leading-relaxed">
              {profile.bio}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="text-neutral-900 dark:text-white font-bold">
            {followingCount} <span className="font-normal text-neutral-400">Following</span>
          </span>
          <span className="text-neutral-900 dark:text-white font-bold">
            {followerCount} <span className="font-normal text-neutral-400">Followers</span>
          </span>
        </div>
      </div>

      {/* User Recipes Feed */}
      {recipes.length === 0 ? (
        <div className="py-20 px-6 text-center text-xs text-neutral-400">
          No recipes shared yet.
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
