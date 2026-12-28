import { MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  MessagesInboxClient,
  type MessageThreadItem,
} from "@/components/messages/MessagesInboxClient";
import type { ChatMember } from "@/components/projects/ProjectChat";
import type { Message, Project } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const { configured, profile } = await getCurrentProfile();

  if (!configured || !profile) {
    return (
      <EmptyState
        icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
        title="Messages unavailable"
        description="Configure Supabase in .env.local to view project conversations."
      />
    );
  }

  const supabase = await createClient();
  const { data: rawProjects } = await supabase
    .from("projects")
    .select("id, name, client_id")
    .eq("owner_id", profile.id)
    .order("created_at", { ascending: false });

  const projects = (rawProjects || []) as Pick<
    Project,
    "id" | "name" | "client_id"
  >[];

  if (projects.length === 0) {
    return <MessagesInboxClient currentUserId={profile.id} threads={[]} />;
  }

  const projectIds = projects.map((p) => p.id);
  const clientIds = Array.from(
    new Set(projects.map((p) => p.client_id).filter(Boolean))
  ) as string[];

  const [messagesRes, clientsRes] = await Promise.all([
    supabase
      .from("messages")
      .select("id, project_id, sender_id, body, file_url, file_name, created_at")
      .in("project_id", projectIds)
      .order("created_at", { ascending: true }),
    clientIds.length > 0
      ? supabase.from("profiles").select("id, name").in("id", clientIds)
      : Promise.resolve({ data: [] }),
  ]);

  const allMessages = (messagesRes.data || []) as Message[];
  const clientNameMap = new Map(
    (clientsRes.data || []).map((c) => [c.id, c.name])
  );

  const threads: MessageThreadItem[] = projects.map((p) => {
    const members: ChatMember[] = [
      { id: profile.id, name: profile.name, role: "provider" },
    ];
    if (p.client_id) {
      members.push({
        id: p.client_id,
        name: clientNameMap.get(p.client_id) || "Client",
        role: "client",
      });
    }

    return {
      projectId: p.id,
      projectName: p.name,
      members,
      messages: allMessages.filter((m) => m.project_id === p.id),
    };
  });

  return (
    <MessagesInboxClient currentUserId={profile.id} threads={threads} />
  );
}
