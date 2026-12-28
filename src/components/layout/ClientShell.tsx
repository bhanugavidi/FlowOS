"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ClientTopBar } from "./ClientTopBar";
import { createClient } from "@/lib/supabase/client";

interface ClientShellProps {
  clientName: string;
  supabaseConfigured: boolean;
  children: ReactNode;
}

export function ClientShell({
  clientName,
  supabaseConfigured,
  children,
}: ClientShellProps) {
  const router = useRouter();

  async function handleSignOut() {
    if (!supabaseConfigured) {
      router.push("/login");
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#1a1a18]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-9 px-5 pt-7 pb-16 sm:px-12">
        <ClientTopBar clientName={clientName} onSignOut={handleSignOut} />
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
