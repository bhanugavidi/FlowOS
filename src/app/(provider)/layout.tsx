import type { ReactNode } from "react";
import { requireRole } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ProviderShell } from "@/components/layout/ProviderShell";

export const dynamic = "force-dynamic";

export default async function ProviderLayout({
  children,
}: {
  children: ReactNode;
}) {
  const configured = isSupabaseConfigured();
  const profile = await requireRole("provider");

  const user = profile
    ? {
        name: profile.name,
        email: profile.email,
        role: profile.role,
      }
    : {
        name: "Demo Provider",
        email: "Configure .env.local",
        role: "provider",
      };

  return (
    <ProviderShell user={user} supabaseConfigured={configured}>
      {children}
    </ProviderShell>
  );
}
