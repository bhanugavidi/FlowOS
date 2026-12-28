import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./server";
import { isSupabaseConfigured } from "./env";
import type { Profile, UserRole } from "@/lib/types/database";

export interface AuthContext {
  configured: boolean;
  profile: Profile | null;
}

/**
 * Fetches and caches (per-request via React.cache) the authenticated user's profile.
 * Prevents duplicate auth/profile network round-trips across layout.tsx and page.tsx.
 */
export const getCurrentProfile = cache(async (): Promise<AuthContext> => {
  if (!isSupabaseConfigured()) {
    return { configured: false, profile: null };
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims as
    | {
        sub?: string;
        email?: string;
        user_metadata?: { name?: string; role?: string };
      }
    | undefined;

  let userId = claims?.sub;
  let userEmail = claims?.email || "";
  let metaName = claims?.user_metadata?.name;
  let metaRole = claims?.user_metadata?.role;

  // Fallback to getUser() only if claims were absent
  if (!userId) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { configured: true, profile: null };
    }
    userId = user.id;
    userEmail = user.email || "";
    metaName = user.user_metadata?.name as string | undefined;
    metaRole = user.user_metadata?.role as string | undefined;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, email, role, created_at")
    .eq("id", userId)
    .single();

  if (!profile) {
    const role: UserRole = metaRole === "provider" ? "provider" : "client";
    return {
      configured: true,
      profile: {
        id: userId,
        name: metaName || userEmail.split("@")[0] || "User",
        email: userEmail,
        role,
        created_at: "",
      },
    };
  }

  return { configured: true, profile: profile as Profile };
});

/**
 * Enforces an authenticated user with the required role inside layouts/pages.
 */
export async function requireRole(expectedRole: UserRole): Promise<Profile | null> {
  const { configured, profile } = await getCurrentProfile();

  if (!configured) {
    return null;
  }

  if (!profile) {
    redirect("/login");
  }

  if (profile.role !== expectedRole) {
    redirect(profile.role === "provider" ? "/dashboard" : "/portal");
  }

  return profile;
}
