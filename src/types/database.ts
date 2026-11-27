export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DrinkCategory =
  | 'kopi'
  | 'teh'
  | 'jus_smoothie'
  | 'mocktail'
  | 'cokelat'
  | 'susu_yogurt'
  | 'tradisional'
  | 'lainnya';

export interface Ingredient {
  name: string;
  amount: string;
  unit: string;
}

export interface RecipeStep {
  order: number;
  instruction: string;
  image_url?: string;
}

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  is_onboarded?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Recipe {
  id: string;
  author_id: string;
  title: string;
  description: string | null;
  category: DrinkCategory;
  ingredients: Ingredient[];
  steps: RecipeStep[];
  cover_image_url: string | null;
  tags: string[];
  like_count: number;
  comment_count: number;
  bookmark_count: number;
  created_at: string;
  updated_at: string;
  author?: Profile;
  is_liked?: boolean;
  is_bookmarked?: boolean;
}

export interface Comment {
  id: string;
  user_id: string;
  recipe_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author?: Profile;
}

export interface Like {
  id: string;
  user_id: string;
  recipe_id: string;
  created_at: string;
}

export interface Bookmark {
  id: string;
  user_id: string;
  recipe_id: string;
  created_at: string;
  recipe?: Recipe;
}

export interface Follow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface LoginOtpChallenge {
  id: string;
  user_id: string;
  email: string;
  otp_hash: string;
  otp_salt: string;
  session_payload: string;
  attempts: number;
  max_attempts: number;
  verified: boolean;
  consumed: boolean;
  created_at: string;
  expires_at: string;
  last_resend_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          username: string;
          display_name: string;
          bio?: string | null;
          avatar_url?: string | null;
          is_onboarded?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string;
          bio?: string | null;
          avatar_url?: string | null;
          is_onboarded?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recipes: {
        Row: Recipe;
        Insert: {
          id?: string;
          author_id: string;
          title: string;
          description?: string | null;
          category: DrinkCategory;
          ingredients?: Ingredient[] | Json;
          steps?: RecipeStep[] | Json;
          cover_image_url?: string | null;
          tags?: string[];
          like_count?: number;
          comment_count?: number;
          bookmark_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string;
          title?: string;
          description?: string | null;
          category?: DrinkCategory;
          ingredients?: Ingredient[] | Json;
          steps?: RecipeStep[] | Json;
          cover_image_url?: string | null;
          tags?: string[];
          like_count?: number;
          comment_count?: number;
          bookmark_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      likes: {
        Row: Like;
        Insert: {
          id?: string;
          user_id: string;
          recipe_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          recipe_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      comments: {
        Row: Comment;
        Insert: {
          id?: string;
          user_id: string;
          recipe_id: string;
          content: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          recipe_id?: string;
          content?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bookmarks: {
        Row: Bookmark;
        Insert: {
          id?: string;
          user_id: string;
          recipe_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          recipe_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      follows: {
        Row: Follow;
        Insert: {
          id?: string;
          follower_id: string;
          following_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          follower_id?: string;
          following_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      login_otp_challenges: {
        Row: LoginOtpChallenge;
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          otp_hash: string;
          otp_salt: string;
          session_payload: string;
          attempts?: number;
          max_attempts?: number;
          verified?: boolean;
          consumed?: boolean;
          created_at?: string;
          expires_at?: string;
          last_resend_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          email?: string;
          otp_hash?: string;
          otp_salt?: string;
          session_payload?: string;
          attempts?: number;
          max_attempts?: number;
          verified?: boolean;
          consumed?: boolean;
          created_at?: string;
          expires_at?: string;
          last_resend_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      verify_login_otp_challenge: {
        Args: {
          p_challenge_id: string;
          p_user_id: string;
          p_submitted_code: string;
        };
        Returns: {
          success: boolean;
          error_code: string;
          remaining_attempts: number;
          session_payload: string | null;
        }[];
      };
      can_resend_login_otp: {
        Args: {
          p_challenge_id: string;
          p_user_id: string;
        };
        Returns: {
          allowed: boolean;
          cooldown_seconds: number;
        }[];
      };
      update_resend_login_otp: {
        Args: {
          p_challenge_id: string;
          p_user_id: string;
          p_new_hash: string;
          p_new_salt: string;
        };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
