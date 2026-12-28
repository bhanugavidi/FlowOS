import type { ReactNode } from "react";
import { requireRole } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ClientShell } from "@/components/layout/ClientShell";

export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const configured = isSupabaseConfigured();
  const profile = await requireRole("client");

  return (
    <ClientShell
      clientName={profile?.name || "Demo Client"}
      supabaseConfigured={configured}
    >
      {children}
    </ClientShell>
  );
}
