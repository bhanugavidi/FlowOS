import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ActivityLog,
  Deliverable,
  Invoice,
  Message,
  Milestone,
  Task,
  TaskAttachment,
  TaskComment,
  TaskDependency,
} from "@/lib/types/database";

export interface ProjectWorkspaceData {
  tasks: Task[];
  dependencies: TaskDependency[];
  comments: TaskComment[];
  attachments: TaskAttachment[];
  activityLogs: ActivityLog[];
  milestones: Milestone[];
  deliverables: Deliverable[];
  invoices: Invoice[];
  messages: Message[];
}

/**
 * Loads all Phase 1 collaborative workspace entities for a project in parallel.
 * Safely defaults new Phase 1 tables to empty arrays if migration 0003 is pending.
 */
export async function getProjectWorkspaceData(
  supabase: SupabaseClient,
  projectId: string
): Promise<ProjectWorkspaceData> {
  const [
    tasksRes,
    depsRes,
    commentsRes,
    attachmentsRes,
    activityRes,
    milestonesRes,
    deliverablesRes,
    invoicesRes,
    messagesRes,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .eq("project_id", projectId)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("task_dependencies")
      .select("*")
      .eq("project_id", projectId),
    supabase
      .from("task_comments")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase
      .from("task_attachments")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase
      .from("activity_logs")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("milestones")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase
      .from("deliverables")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoices")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
  ]);

  return {
    tasks: ((tasksRes.data || []) as Task[]).map((t) => ({
      ...t,
      priority: t.priority || "medium",
      start_date: t.start_date || null,
    })),
    dependencies: (depsRes.data || []) as TaskDependency[],
    comments: (commentsRes.data || []) as TaskComment[],
    attachments: (attachmentsRes.data || []) as TaskAttachment[],
    activityLogs: (activityRes.data || []) as ActivityLog[],
    milestones: (milestonesRes.data || []) as Milestone[],
    deliverables: (deliverablesRes.data || []) as Deliverable[],
    invoices: (invoicesRes.data || []) as Invoice[],
    messages: (messagesRes.data || []) as Message[],
  };
}
