import type { BadgeVariant } from "@/components/ui/Badge";
import type {
  DeliverableStatus,
  InvoiceStatus,
  MilestoneStatus,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
} from "@/lib/types/database";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDate(dateStr: string | null): string {
  if (!dateStr) return "No due date";
  const normalized = dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return "No due date";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(dateStr);
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function getProjectStatusMeta(status: ProjectStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case "on_track":
      return { label: "On track", variant: "success" };
    case "at_risk":
      return { label: "At risk", variant: "warning" };
    case "completed":
      return { label: "Completed", variant: "primary" };
  }
}

export function getMilestoneStatusMeta(status: MilestoneStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case "completed":
      return { label: "Completed", variant: "success" };
    case "in_progress":
      return { label: "In progress", variant: "primary" };
    case "pending":
      return { label: "Pending", variant: "neutral" };
  }
}

export function getDeliverableStatusMeta(status: DeliverableStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case "approved":
      return { label: "Approved", variant: "success" };
    case "changes_requested":
      return { label: "Changes requested", variant: "warning" };
    case "pending":
      return { label: "Needs approval", variant: "warning" };
  }
}

export function getInvoiceStatusMeta(status: InvoiceStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case "paid":
      return { label: "Paid", variant: "success" };
    case "pending":
      return { label: "Pending", variant: "warning" };
  }
}

export function getTaskStatusLabel(status: TaskStatus): string {
  switch (status) {
    case "todo":
      return "To do";
    case "in_progress":
      return "In progress";
    case "in_review":
      return "In review";
    case "done":
      return "Done";
  }
}

export function getTaskPriorityMeta(priority: TaskPriority): {
  label: string;
  className: string;
} {
  switch (priority) {
    case "urgent":
      return { label: "Urgent", className: "bg-[#1a1a18] text-[#f4f1ea]" };
    case "high":
      return { label: "High", className: "bg-[#2b50ff] text-[#ffffff]" };
    case "medium":
      return { label: "Medium", className: "bg-[#ece8dd] text-[#1a1a18]" };
    case "low":
      return {
        label: "Low",
        className: "bg-[#fffdf8] text-[#5e5a52] border border-[#d9d4c7]",
      };
  }
}
