import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/layout/Logo";
import { getCurrentProfile } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { configured, profile } = await getCurrentProfile();

  if (configured && profile) {
    redirect(profile.role === "provider" ? "/dashboard" : "/portal");
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-[#f4f1ea] px-4 py-12">
      <div className="w-full max-w-xl space-y-8">
        <div className="flex items-center justify-between">
          <Logo href="/" />
          <span className="rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 py-1.5 text-[13px] font-medium text-[#1a1a18]">
            Client Workspace
          </span>
        </div>

        <Card padding="lg" className="space-y-5 p-8">
          <h1 className="font-serif text-[48px] leading-[1.02] tracking-[-0.5px] text-[#1a1a18]">
            Client collaboration, <i>unified.</i>
          </h1>
          <p className="text-[16px] leading-[1.5] text-[#5e5a52]">
            FlowOS puts projects, Kanban tasks, real-time chat, deliverable
            approvals, and invoice status in one calm workspace.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-full bg-[#1a1a18] px-6 text-[15px] font-medium text-[#f4f1ea] hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
            >
              Sign in &#8599;
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] items-center rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-6 text-[15px] font-medium text-[#1a1a18] hover:bg-[#ece8dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
            >
              Create account
            </Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
