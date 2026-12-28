import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { getProjectWorkspaceData } from "@/lib/data/workspace";
import { Card } from "@/components/ui/Card";
import { ProjectHeaderActions } from "@/components/projects/ProjectHeaderActions";
import { ProjectDetailWorkspace } from "@/components/projects/ProjectDetailWorkspace";
import type { ChatMember } from "@/components/projects/ProjectChat";
import type { AssigneeOption } from "@/components/projects/TaskModal";
import { formatShortDate } from "@/lib/utils/format";
import type { Project } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { configured, profile } = await getCurrentProfile();

  if (!configured || !profile) {
    return (
      <Card padding="lg">
        <p className="text-[15px] text-[#5e5a52]">
          Configure Supabase in <code>.env.local</code> to view project details.
        </p>
      </Card>
    );
  }

  const supabase = await createClient();
  const { data: rawProject } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("owner_id", profile.id)
    .single();

  if (!rawProject) {
    notFound();
  }

  const project = rawProject as Project;

  const [workspace, clientProfileRes] = await Promise.all([
    getProjectWorkspaceData(supabase, project.id),
    project.client_id
      ? supabase
          .from("profiles")
          .select("id, name, email, role")
          .eq("id", project.client_id)
          .single()
      : Promise.resolve({ data: null }),
  ]);

  const clientProfile = clientProfileRes.data;

  const clientDisplay = clientProfile
    ? `${clientProfile.name} (${clientProfile.email})`
    : project.invited_email || "No client invited yet";

  const assignees: AssigneeOption[] = [
    { id: profile.id, name: profile.name, role: "Provider" },
    ...(clientProfile
      ? [{ id: clientProfile.id, name: clientProfile.name, role: "Client" }]
      : []),
  ];

  const chatMembers: ChatMember[] = [
    { id: profile.id, name: profile.name, role: "provider" },
    ...(clientProfile
      ? [
          {
            id: clientProfile.id,
            name: clientProfile.name,
            role: "client" as const,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-9">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-[48px] sm:text-[56px] font-normal leading-[1.05] text-[#1a1a18]">
            {project.name}
          </h1>
          <p className="mt-3.5 max-w-[600px] text-[17px] leading-[1.5] text-[#5e5a52]">
            Client: {clientDisplay} &middot; Due{" "}
            {formatShortDate(project.due_date)}
          </p>
        </div>

        <ProjectHeaderActions
          projectId={project.id}
          currentStatus={project.status}
          invitedEmail={project.invited_email}
        />
      </div>

      <nav aria-label="Breadcrumb" className="text-[15px] text-[#5e5a52]">
        <Link
          href="/projects"
          className="hover:text-[#1a1a18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded"
        >
          Projects
        </Link>{" "}
        <span aria-hidden="true">&rsaquo;</span>{" "}
        <span className="text-[#1a1a18]">{project.name}</span>
      </nav>

      <ProjectDetailWorkspace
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
