import { createClient } from "@/lib/supabase/server";
import type {
  Deliverable,
  Invoice,
  Message,
  Project,
  Task,
} from "@/lib/types/database";

export interface EnrichedProject extends Project {
  clientName: string;
  clientEmail: string | null;
  totalTasks: number;
  doneTasks: number;
  progress: number;
  nextTasks?: {
    id: string;
    title: string;
    estimate_hours: number | null;
  }[];
}

export interface ActivityItem {
  id: string;
  projectId: string;
  projectName: string;
  kind: "task" | "deliverable" | "invoice" | "message";
  title: string;
  createdAt: string;
}

export interface WorkspaceInsight {
  id: string;
  text: string;
  projectId?: string;
  actionLabel?: string;
}

export interface ProviderDashboardData {
  projects: EnrichedProject[];
  stats: {
    activeProjects: number;
    tasksDueThisWeek: number;
    awaitingApproval: number;
    outstandingInvoices: number;
  };
  insights: WorkspaceInsight[];
  recentActivity: ActivityItem[];
}

/**
 * Slim query for /projects and /clients (skips deliverables, invoices, and messages).
 */
export async function getProviderProjectsList(
  ownerId: string
): Promise<EnrichedProject[]> {
  const supabase = await createClient();

  const { data: rawProjects } = await supabase
    .from("projects")
    .select("id, name, owner_id, client_id, invited_email, status, due_date, created_at")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });

  const projects = (rawProjects || []) as Project[];
  if (projects.length === 0) return [];

  const projectIds = projects.map((p) => p.id);
  const clientIds = Array.from(
    new Set(projects.map((p) => p.client_id).filter(Boolean))
  ) as string[];

  const [profilesRes, tasksRes] = await Promise.all([
    clientIds.length > 0
      ? supabase
          .from("profiles")
          .select("id, name, email")
          .in("id", clientIds)
      : Promise.resolve({ data: [] }),
    supabase
      .from("tasks")
      .select("project_id, status")
      .in("project_id", projectIds),
  ]);

  const clientMap = new Map((profilesRes.data || []).map((c) => [c.id, c]));
  const tasks = (tasksRes.data || []) as Pick<Task, "project_id" | "status">[];

  return projects.map((project) => {
    const projectTasks = tasks.filter((t) => t.project_id === project.id);
    const doneTasks = projectTasks.filter((t) => t.status === "done").length;
    const totalTasks = projectTasks.length;
    const progress =
      totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
    const client = project.client_id ? clientMap.get(project.client_id) : null;

    return {
      ...project,
      clientName:
        client?.name || project.invited_email || "No client invited yet",
      clientEmail: client?.email || project.invited_email,
      totalTasks,
      doneTasks,
      progress,
    };
  });
}

export async function getProviderDashboardData(
  ownerId: string
): Promise<ProviderDashboardData> {
  const supabase = await createClient();

  const { data: rawProjects } = await supabase
    .from("projects")
    .select("id, name, owner_id, client_id, invited_email, status, due_date, created_at")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });

  const projects = (rawProjects || []) as Project[];

  if (projects.length === 0) {
    return {
      projects: [],
      stats: {
        activeProjects: 0,
        tasksDueThisWeek: 0,
        awaitingApproval: 0,
        outstandingInvoices: 0,
      },
      insights: [
        {
          id: "empty-brief",
          text: "Create your first project and use Brief-to-Tasks to turn a client brief into structured tasks.",
        },
      ],
      recentActivity: [],
    };
  }

  const projectIds = projects.map((p) => p.id);
  const clientIds = Array.from(
    new Set(projects.map((p) => p.client_id).filter(Boolean))
  ) as string[];

  const [profilesRes, tasksRes, deliverablesRes, invoicesRes, messagesRes] =
    await Promise.all([
      clientIds.length > 0
        ? supabase
            .from("profiles")
            .select("id, name, email")
            .in("id", clientIds)
        : Promise.resolve({ data: [] }),
      supabase
        .from("tasks")
        .select("id, project_id, title, status, due_date, estimate_hours, created_at")
        .in("project_id", projectIds),
      supabase
        .from("deliverables")
        .select("id, project_id, title, status, created_at")
        .in("project_id", projectIds),
      supabase
        .from("invoices")
        .select("id, project_id, amount, status, created_at")
        .in("project_id", projectIds),
      supabase
        .from("messages")
        .select("id, project_id, body, file_name, created_at")
        .in("project_id", projectIds)
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  const clientMap = new Map(
    (profilesRes.data || []).map((c) => [c.id, c])
  );
  const tasks = (tasksRes.data || []) as Pick<
    Task,
    "id" | "project_id" | "title" | "status" | "due_date" | "estimate_hours" | "created_at"
  >[];
  const deliverables = (deliverablesRes.data || []) as Pick<
    Deliverable,
    "id" | "project_id" | "title" | "status" | "created_at"
  >[];
  const invoices = (invoicesRes.data || []) as Pick<
    Invoice,
    "id" | "project_id" | "amount" | "status" | "created_at"
  >[];
  const messages = (messagesRes.data || []) as Pick<
    Message,
    "id" | "project_id" | "body" | "file_name" | "created_at"
  >[];

  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const enrichedProjects: EnrichedProject[] = projects.map((project) => {
    const projectTasks = tasks.filter((t) => t.project_id === project.id);
    const doneTasks = projectTasks.filter((t) => t.status === "done").length;
    const totalTasks = projectTasks.length;
    const progress =
      totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
    const client = project.client_id ? clientMap.get(project.client_id) : null;
    const nextTasks = projectTasks
      .filter((t) => t.status !== "done")
      .slice(0, 3)
      .map((t) => ({
        id: t.id,
        title: t.title,
        estimate_hours: t.estimate_hours,
      }));

    return {
      ...project,
      clientName:
        client?.name || project.invited_email || "No client invited yet",
      clientEmail: client?.email || project.invited_email,
      totalTasks,
      doneTasks,
      progress,
      nextTasks,
    };
  });

  const now = new Date();
  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 7);
  const todayIso = now.toISOString().slice(0, 10);
  const nextWeekIso = nextWeek.toISOString().slice(0, 10);

  const activeProjects = projects.filter((p) => p.status !== "completed").length;
  const tasksDueThisWeek = tasks.filter(
    (t) =>
      t.status !== "done" &&
      Boolean(t.due_date) &&
      t.due_date! >= todayIso &&
      t.due_date! <= nextWeekIso
  ).length;
  const awaitingApproval = deliverables.filter(
    (d) => d.status === "pending"
  ).length;
  const outstandingInvoices = invoices
    .filter((inv) => inv.status === "pending")
    .reduce((sum, inv) => sum + Number(inv.amount || 0), 0);

  const insights: WorkspaceInsight[] = [];

  const emptyTaskProject = enrichedProjects.find(
    (p) => p.totalTasks === 0 && p.status !== "completed"
  );
  if (emptyTaskProject) {
    insights.push({
      id: `brief-${emptyTaskProject.id}`,
      text: `${emptyTaskProject.name} has no tasks yet. Paste the client brief to auto-generate tasks.`,
      projectId: emptyTaskProject.id,
      actionLabel: "Open project",
    });
  }

  const changesRequested = deliverables.filter(
    (d) => d.status === "changes_requested"
  );
  if (changesRequested.length > 0) {
    const first = changesRequested[0];
    const proj = projectMap.get(first.project_id);
    insights.push({
      id: `changes-${first.id}`,
      text: `${proj?.name || "A project"} has feedback on "${first.title}" — summarize chat to create follow-up tasks.`,
      projectId: first.project_id,
      actionLabel: "Review & summarize",
    });
  }

  if (awaitingApproval > 0) {
    insights.push({
      id: "awaiting-approval",
      text: `${awaitingApproval} deliverable${awaitingApproval === 1 ? "" : "s"} awaiting client review in the portal.`,
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: "all-clear",
      text: "All active projects are structured and on track. Use Chat Summarizer inside any project to capture decisions.",
    });
  }

  const activity: ActivityItem[] = [
    ...tasks.slice(0, 6).map((t) => ({
      id: `task-${t.id}`,
      projectId: t.project_id,
      projectName: projectMap.get(t.project_id)?.name || "Project",
      kind: "task" as const,
      title: `Task "${t.title}"`,
      createdAt: t.created_at,
    })),
    ...deliverables.slice(0, 6).map((d) => ({
      id: `deliv-${d.id}`,
      projectId: d.project_id,
      projectName: projectMap.get(d.project_id)?.name || "Project",
      kind: "deliverable" as const,
      title: `Deliverable "${d.title}" (${d.status.replace("_", " ")})`,
      createdAt: d.created_at,
    })),
    ...invoices.slice(0, 4).map((inv) => ({
      id: `inv-${inv.id}`,
      projectId: inv.project_id,
      projectName: projectMap.get(inv.project_id)?.name || "Project",
      kind: "invoice" as const,
      title: `Invoice $${Number(inv.amount).toLocaleString()} (${inv.status})`,
      createdAt: inv.created_at,
    })),
    ...messages.slice(0, 6).map((m) => ({
      id: `msg-${m.id}`,
      projectId: m.project_id,
      projectName: projectMap.get(m.project_id)?.name || "Project",
      kind: "message" as const,
      title: m.body
        ? `Message: "${m.body.slice(0, 48)}${m.body.length > 48 ? "..." : ""}"`
        : "Shared a file attachment",
      createdAt: m.created_at,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 6);

  return {
    projects: enrichedProjects,
    stats: {
      activeProjects,
      tasksDueThisWeek,
      awaitingApproval,
      outstandingInvoices,
    },
    insights: insights.slice(0, 3),
    recentActivity: activity,
  };
}
