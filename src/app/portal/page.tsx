import Link from "next/link";
import { redirect } from "next/navigation";
import { FolderKanban } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatShortDate, getProjectStatusMeta } from "@/lib/utils/format";
import type { Project } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function ClientPortalIndexPage() {
  const { configured, profile } = await getCurrentProfile();

  if (!configured || !profile) {
    return (
      <EmptyState
        icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
        title="Client Portal"
        description="Configure Supabase in .env.local and sign in as a client to view your projects."
      />
    );
  }

  const supabase = await createClient();
  const { data: rawProjects } = await supabase
    .from("projects")
    .select("*")
    .eq("client_id", profile.id)
    .order("created_at", { ascending: false });

  const projects = (rawProjects || []) as Project[];

  if (projects.length === 1) {
    redirect(`/portal/${projects[0].id}`);
  }

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
        title="No projects shared with you yet"
        description={`Ask your provider to invite ${profile.email} using "Share with client".`}
      />
    );
  }

  return (
    <div className="flex flex-col gap-9">
      <div>
        <h1 className="font-serif text-[48px] sm:text-[56px] font-normal leading-[1.05] text-[#1a1a18]">
          Your projects
        </h1>
        <p className="mt-3.5 max-w-[520px] text-[17px] leading-[1.5] text-[#5e5a52]">
          View progress, approve deliverables, and message your provider.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {projects.map((project) => {
          const meta = getProjectStatusMeta(project.status);
          return (
            <Link
              key={project.id}
              href={`/portal/${project.id}`}
              className="block rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
            >
              <Card
                padding="md"
                className="flex h-full flex-col justify-between gap-4 p-7 transition-colors hover:border-[#1a1a18]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#1a1a18]">
                      {project.name}
                    </h2>
                    <p className="mt-1 text-[14px] text-[#5e5a52]">
                      Due {formatShortDate(project.due_date)}
                    </p>
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>

                <span className="text-[15px] font-medium text-[#2b50ff]">
                  Open portal &#8599;
                </span>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
