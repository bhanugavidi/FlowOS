import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { getProjectWorkspaceData } from "@/lib/data/workspace";
import { Badge } from "@/components/ui/Badge";
import { ClientPortalWorkspace } from "@/components/portal/ClientPortalWorkspace";
import type { ChatMember } from "@/components/projects/ProjectChat";
import type { AssigneeOption } from "@/components/projects/TaskModal";
import { formatShortDate, getProjectStatusMeta } from "@/lib/utils/format";
import type { Project } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function ClientPortalProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { configured, profile } = await getCurrentProfile();

  if (!configured || !profile) {
    notFound();
  }

  const supabase = await createClient();
  const { data: rawProject } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("client_id", profile.id)
    .single();

  if (!rawProject) {
    notFound();
  }

  const project = rawProject as Project;

  const [workspace, ownerRes, projectCountRes] = await Promise.all([
    getProjectWorkspaceData(supabase, project.id),
    supabase
      .from("profiles")
      .select("id, name, role")
      .eq("id", project.owner_id)
      .single(),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("client_id", profile.id),
  ]);

  const assignees: AssigneeOption[] = [
    ...(ownerRes.data
      ? [{ id: ownerRes.data.id, name: ownerRes.data.name, role: "Provider" }]
      : []),
    { id: profile.id, name: profile.name, role: "Client" },
  ];

  const chatMembers: ChatMember[] = [
    { id: profile.id, name: profile.name, role: "client" },
    ...(ownerRes.data
      ? [
          {
            id: ownerRes.data.id,
            name: ownerRes.data.name,
            role: "provider" as const,
          },
        ]
      : []),
  ];

  const projectMeta = getProjectStatusMeta(project.status);
  const hasMultipleProjects = (projectCountRes.count || 0) > 1;

  return (
    <div className="flex flex-col gap-9">
      {hasMultipleProjects && (
        <Link
          href="/portal"
          className="inline-flex min-h-[44px] w-fit items-center gap-1 rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[14px] font-medium text-[#1a1a18] hover:bg-[#ece8dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          All projects
        </Link>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[48px] sm:text-[56px] font-normal leading-[1.05] text-[#1a1a18]">
            {project.name}
          </h1>
          <p className="mt-3 text-[16px] text-[#5e5a52]">
            Lead: {ownerRes.data?.name || "Provider"} &middot; Due{" "}
            {formatShortDate(project.due_date)}
          </p>
        </div>
        <Badge variant={projectMeta.variant}>{projectMeta.label}</Badge>
      </div>

      <ClientPortalWorkspace
        projectId={project.id}
        projectName={project.name}
        dueDate={project.due_date}
        currentUserId={profile.id}
        tasks={workspace.tasks}
        dependencies={workspace.dependencies}
        comments={workspace.comments}
        attachments={workspace.attachments}
        activityLogs={workspace.activityLogs}
        milestones={workspace.milestones}
        deliverables={workspace.deliverables}
        invoices={workspace.invoices}
        messages={workspace.messages}
        assignees={assignees}
        chatMembers={chatMembers}
      />
    </div>
  );
}
