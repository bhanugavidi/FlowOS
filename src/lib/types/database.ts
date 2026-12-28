export type UserRole = "provider" | "client";

export type ProjectStatus = "on_track" | "at_risk" | "completed";
export type MilestoneStatus = "pending" | "in_progress" | "completed";
export type TaskStatus = "todo" | "in_progress" | "in_review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type DeliverableStatus = "pending" | "approved" | "changes_requested";
export type InvoiceStatus = "pending" | "paid";

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  owner_id: string;
  client_id: string | null;
  invited_email: string | null;
  status: ProjectStatus;
  due_date: string | null;
  created_at: string;
}

export interface Milestone {
  id: string;
  project_id: string;
  title: string;
  status: MilestoneStatus;
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  start_date: string | null;
  due_date: string | null;
  estimate_hours: number | null;
  position: number;
  created_at: string;
}

export interface TaskDependency {
  id: string;
  project_id: string;
  task_id: string;
  depends_on_task_id: string;
  created_at: string;
}

export interface TaskComment {
  id: string;
  project_id: string;
  task_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface TaskAttachment {
  id: string;
  project_id: string;
  task_id: string;
  uploader_id: string;
  file_path: string;
  file_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  project_id: string;
  actor_id: string | null;
  entity_type: string;
  entity_id: string | null;
  action: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Message {
  id: string;
  project_id: string;
  sender_id: string;
  body: string;
  file_url: string | null;
  file_name: string | null;
  created_at: string;
}

export interface Deliverable {
  id: string;
  project_id: string;
  title: string;
  file_url: string | null;
  status: DeliverableStatus;
  feedback: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  project_id: string;
  amount: number;
  due_date: string | null;
  status: InvoiceStatus;
  created_at: string;
}
