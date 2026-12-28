import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  role: z.enum(["provider", "client"]),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, "Project name is required.").max(120),
  clientEmail: z
    .string()
    .trim()
    .email("Please enter a valid client email.")
    .optional()
    .or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
  status: z.enum(["on_track", "at_risk", "completed"]).default("on_track"),
});

export const inviteClientSchema = z.object({
  projectId: z.string().uuid(),
  email: z.string().trim().email("Please enter a valid client email."),
});

export const taskSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().trim().min(1, "Task title is required.").max(200),
  description: z.string().max(2000).optional().nullable(),
  status: z.enum(["todo", "in_progress", "in_review", "done"]).default("todo"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  assignee_id: z.string().uuid().optional().nullable(),
  start_date: z.string().optional().nullable(),
  due_date: z.string().optional().nullable(),
  estimate_hours: z.coerce.number().min(0).max(1000).optional().nullable(),
});

export const taskDependencySchema = z.object({
  depends_on_task_id: z.string().uuid(),
});

export const taskCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(2000, "Comment is too long."),
});

export const taskAttachmentSchema = z.object({
  file_path: z.string().min(1),
  file_name: z.string().min(1).max(255),
  mime_type: z.string().max(120).optional().nullable(),
  size_bytes: z.number().int().nonnegative().optional().nullable(),
});

export const milestoneSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().trim().min(1, "Milestone title is required.").max(160),
  status: z.enum(["pending", "in_progress", "completed"]).default("pending"),
});

export const deliverableReviewSchema = z.object({
  status: z.enum(["approved", "changes_requested"]),
  feedback: z.string().trim().max(1000).optional(),
});

export const invoiceSchema = z.object({
  project_id: z.string().uuid(),
  amount: z.coerce.number().positive("Amount must be greater than 0."),
  due_date: z.string().optional().nullable(),
  status: z.enum(["pending", "paid"]).default("pending"),
});

export const messageSchema = z.object({
  project_id: z.string().uuid(),
  body: z.string().trim().max(4000),
  file_url: z.string().optional().nullable(),
  file_name: z.string().optional().nullable(),
});
