-- ==========================================================
-- RACIK DATABASE MIGRATION: LOGIN EMAIL OTP CHALLENGES
-- ==========================================================

-- 1. Create table for login OTP challenges
CREATE TABLE IF NOT EXISTS public.login_otp_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    otp_hash TEXT NOT NULL,
    otp_salt TEXT NOT NULL,
    session_payload TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    verified BOOLEAN NOT NULL DEFAULT false,
    consumed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (timezone('utc'::text, now()) + interval '10 minutes'),
    last_resend_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for performance and lookup
CREATE INDEX IF NOT EXISTS idx_login_otp_challenges_user_id ON public.login_otp_challenges(user_id);
CREATE INDEX IF NOT EXISTS idx_login_otp_challenges_expires_at ON public.login_otp_challenges(expires_at);

-- 2. Strict Row Level Security: Completely disallow direct access from anon and authenticated roles
ALTER TABLE public.login_otp_challenges ENABLE ROW LEVEL SECURITY;

-- 3. Atomic Challenge Creation Function (SECURITY DEFINER allows inserting without exposing table directly)
CREATE OR REPLACE FUNCTION public.create_login_otp_challenge(
    p_id UUID,
    p_user_id UUID,
    p_email TEXT,
    p_otp_hash TEXT,
    p_otp_salt TEXT,
    p_session_payload TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
BEGIN
    INSERT INTO public.login_otp_challenges (
        id,
        user_id,
        email,
        otp_hash,
        otp_salt,
        session_payload,
        attempts,
        max_attempts,
        verified,
        consumed,
        created_at,
        expires_at,
        last_resend_at
    )
    VALUES (
        p_id,
        p_user_id,
        p_email,
        p_otp_hash,
        p_otp_salt,
        p_session_payload,
        0,
        5,
        false,
        false,
        timezone('utc'::text, now()),
        timezone('utc'::text, now()) + interval '10 minutes',
        timezone('utc'::text, now())
    );

    RETURN p_id;
END;
$$;

-- 4. Atomic Verification Function
-- Uses row-level lock (FOR UPDATE) to prevent race conditions and replay attacks
CREATE OR REPLACE FUNCTION public.verify_login_otp_challenge(
    p_challenge_id UUID,
    p_user_id UUID,
    p_submitted_code TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error_code TEXT,
    remaining_attempts INTEGER,
    session_payload TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
    v_challenge RECORD;
    v_computed_hash TEXT;
    v_remaining INTEGER;
BEGIN
    -- Atomically lock the challenge row
    SELECT * INTO v_challenge
    FROM public.login_otp_challenges
    WHERE id = p_challenge_id AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'CHALLENGE_NOT_FOUND'::TEXT, 0, NULL::TEXT;
        RETURN;
    END IF;

    IF v_challenge.consumed THEN
        RETURN QUERY SELECT false, 'ALREADY_CONSUMED'::TEXT, 0, NULL::TEXT;
        RETURN;
    END IF;

    IF v_challenge.expires_at < timezone('utc'::text, now()) THEN
        RETURN QUERY SELECT false, 'EXPIRED'::TEXT, 0, NULL::TEXT;
        RETURN;
    END IF;

    IF v_challenge.attempts >= v_challenge.max_attempts THEN
        RETURN QUERY SELECT false, 'MAX_ATTEMPTS_EXCEEDED'::TEXT, 0, NULL::TEXT;
        RETURN;
    END IF;

    -- Increment attempt count
    UPDATE public.login_otp_challenges
    SET attempts = attempts + 1
    WHERE id = p_challenge_id;

    v_remaining := v_challenge.max_attempts - v_challenge.attempts - 1;
    IF v_remaining < 0 THEN
        v_remaining := 0;
    END IF;

    -- Compute SHA-256 hash using pgcrypto extension
    v_computed_hash := encode(digest(p_submitted_code || v_challenge.otp_salt, 'sha256'), 'hex');

    IF v_computed_hash = v_challenge.otp_hash THEN
        -- Mark challenge verified and consumed
        UPDATE public.login_otp_challenges
        SET verified = true,
            consumed = true
        WHERE id = p_challenge_id;

        RETURN QUERY SELECT true, 'SUCCESS'::TEXT, v_remaining, v_challenge.session_payload;
        RETURN;
    ELSE
        RETURN QUERY SELECT false, 'INVALID_CODE'::TEXT, v_remaining, NULL::TEXT;
        RETURN;
    END IF;
END;
$$;

-- 4. Cooldown Check Function for Resend (Minimum 60 seconds)
CREATE OR REPLACE FUNCTION public.can_resend_login_otp(
    p_challenge_id UUID,
    p_user_id UUID
)
RETURNS TABLE (
    allowed BOOLEAN,
    cooldown_seconds INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
    v_challenge RECORD;
    v_elapsed NUMERIC;
BEGIN
    SELECT * INTO v_challenge
    FROM public.login_otp_challenges
    WHERE id = p_challenge_id AND user_id = p_user_id;

    IF NOT FOUND OR v_challenge.consumed OR v_challenge.expires_at < timezone('utc'::text, now()) THEN
        RETURN QUERY SELECT false, 0;
        RETURN;
    END IF;

    v_elapsed := EXTRACT(EPOCH FROM (timezone('utc'::text, now()) - v_challenge.last_resend_at));
    IF v_elapsed < 60 THEN
        RETURN QUERY SELECT false, (60 - v_elapsed)::INTEGER;
    ELSE
        RETURN QUERY SELECT true, 0;
    END IF;
END;
$$;

-- 5. Atomic Update for Resend OTP
CREATE OR REPLACE FUNCTION public.update_resend_login_otp(
    p_challenge_id UUID,
    p_user_id UUID,
    p_new_hash TEXT,
    p_new_salt TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
BEGIN
    UPDATE public.login_otp_challenges
    SET otp_hash = p_new_hash,
        otp_salt = p_new_salt,
        attempts = 0,
        last_resend_at = timezone('utc'::text, now()),
        expires_at = timezone('utc'::text, now()) + interval '10 minutes'
    WHERE id = p_challenge_id 
      AND user_id = p_user_id
      AND consumed = false;

    RETURN FOUND;
END;
$$;

-- Grant execution to API roles (security is protected inside the SECURITY DEFINER functions)
GRANT EXECUTE ON FUNCTION public.create_login_otp_challenge(UUID, UUID, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_login_otp_challenge(UUID, UUID, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_resend_login_otp(UUID, UUID) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_resend_login_otp(UUID, UUID, TEXT, TEXT) TO anon, authenticated, service_role;
