-- ==========================================================
-- RACIK DATABASE MIGRATION: AUTH ONBOARDING & MFA ENFORCEMENT
-- ==========================================================

-- 1. Add is_onboarded column to profiles
-- Default is TRUE so existing accounts remain valid and are not forced into onboarding.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS is_onboarded BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_profiles_is_onboarded ON public.profiles(is_onboarded);

-- 2. Update handle_new_user() trigger function
-- Distinguishes between explicit signup (email/password with provided username)
-- and OAuth signups (Google) which must complete the onboarding step first.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    raw_username TEXT;
    final_username TEXT;
    base_name TEXT;
    idx INTEGER := 0;
    is_completed BOOLEAN;
    has_explicit_username BOOLEAN;
BEGIN
    -- Check if user registered with an explicit username in user_metadata
    has_explicit_username := (
        new.raw_user_meta_data->>'username' IS NOT NULL 
        AND length(trim(new.raw_user_meta_data->>'username')) >= 3
    );

    IF has_explicit_username THEN
        base_name := trim(new.raw_user_meta_data->>'username');
        is_completed := true;
    ELSE
        -- OAuth registration (e.g. Google): require profile completion onboarding
        base_name := COALESCE(
            split_part(new.email, '@', 1),
            'user'
        );
        is_completed := false;
    END IF;

    -- Clean up username (lowercase alphanumeric & underscore)
    raw_username := lower(regexp_replace(base_name, '[^a-zA-Z0-9_]', '', 'g'));
    IF length(raw_username) < 3 THEN
        raw_username := 'user_' || substr(md5(random()::text), 1, 6);
    END IF;
    
    final_username := raw_username;

    -- Avoid username collision safely
    WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) LOOP
        idx := idx + 1;
        final_username := raw_username || idx::text;
    END LOOP;

    INSERT INTO public.profiles (
        id,
        username,
        display_name,
        avatar_url,
        bio,
        is_onboarded
    )
    VALUES (
        new.id,
        final_username,
        COALESCE(
            new.raw_user_meta_data->>'full_name',
            new.raw_user_meta_data->>'name',
            final_username
        ),
        COALESCE(
            new.raw_user_meta_data->>'avatar_url',
            new.raw_user_meta_data->>'picture',
            NULL
        ),
        '',
        is_completed
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-attach trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. RLS Enforcement for Onboarding Status
-- Ensure users whose onboarding is incomplete cannot create content (recipes, comments, likes, bookmarks, follows).

DROP POLICY IF EXISTS "Authenticated users can create recipes" ON public.recipes;
CREATE POLICY "Authenticated users can create recipes" 
    ON public.recipes FOR INSERT 
    WITH CHECK (
        auth.uid() = author_id 
        AND EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND is_onboarded = true
        )
    );

DROP POLICY IF EXISTS "Authenticated users can like" ON public.likes;
CREATE POLICY "Authenticated users can like" 
    ON public.likes FOR INSERT 
    WITH CHECK (
        auth.uid() = user_id 
        AND EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND is_onboarded = true
        )
    );

DROP POLICY IF EXISTS "Authenticated users can comment" ON public.comments;
CREATE POLICY "Authenticated users can comment" 
    ON public.comments FOR INSERT 
    WITH CHECK (
        auth.uid() = user_id 
        AND EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND is_onboarded = true
        )
    );

DROP POLICY IF EXISTS "Authenticated users can bookmark" ON public.bookmarks;
CREATE POLICY "Authenticated users can bookmark" 
    ON public.bookmarks FOR INSERT 
    WITH CHECK (
        auth.uid() = user_id 
        AND EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND is_onboarded = true
        )
    );

DROP POLICY IF EXISTS "Authenticated users can follow" ON public.follows;
CREATE POLICY "Authenticated users can follow" 
    ON public.follows FOR INSERT 
    WITH CHECK (
        auth.uid() = follower_id 
        AND EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND is_onboarded = true
        )
    );
