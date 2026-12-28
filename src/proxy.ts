import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";

const PROVIDER_PREFIXES = [
  "/dashboard",
  "/projects",
  "/messages",
  "/clients",
  "/invoices",
];

const AUTH_ROUTES = ["/login", "/signup"];

/**
 * Next.js 16 Proxy: verifies JWT claims locally when possible (fast path),
 * refreshes auth cookies, and enforces role-based redirects without extra DB hits.
 */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    return response;
  }

  const { url: supabaseUrl, anonKey: supabaseAnonKey } = getSupabaseEnv();
  let supabaseResponse = response;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // getClaims() verifies the JWT using cached JWKS instead of hitting Auth server on every request
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims as
    | {
        sub?: string;
        user_metadata?: { role?: string };
      }
    | undefined;

  const { pathname } = request.nextUrl;
  const isProviderRoute = PROVIDER_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isPortalRoute =
    pathname === "/portal" || pathname.startsWith("/portal/");
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  if (!claims?.sub && (isProviderRoute || isPortalRoute)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (claims?.sub) {
    let role = claims.user_metadata?.role;

    if (role !== "provider" && role !== "client") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", claims.sub)
        .single();
      role = profile?.role === "provider" ? "provider" : "client";
    }

    const homePath = role === "provider" ? "/dashboard" : "/portal";

    if (isAuthRoute || pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = homePath;
      return NextResponse.redirect(url);
    }

    if (role === "client" && isProviderRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/portal";
      return NextResponse.redirect(url);
    }

    if (role === "provider" && isPortalRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
