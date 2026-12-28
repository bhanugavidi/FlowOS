"use client";

import { Activity, Clock, FolderKanban } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type {
  ActivityLog,
  Deliverable,
  Invoice,
  Milestone,
  Task,
} from "@/lib/types/database";
import {
  formatCurrency,
  formatRelativeTime,
  formatShortDate,
  getTaskPriorityMeta,
} from "@/lib/utils/format";

interface ProjectOverviewTabProps {
  mode: "provider" | "client";
  projectName: string;
  dueDate: string | null;
  tasks: Task[];
  milestones: Milestone[];
  deliverables: Deliverable[];
  invoices: Invoice[];
  activityLogs: ActivityLog[];
  memberNames: Map<string, string>;
  onNavigateTab: (
    tab:
      | "tasks"
      | "timeline"
      | "files"
      | "discussions"
      | "deliverables"
      | "milestones"
      | "invoices"
  ) => void;
}

export function ProjectOverviewTab({
  mode,
  projectName,
  dueDate,
  tasks,
  milestones,
  deliverables,
  invoices,
  activityLogs,
  memberNames,
  onNavigateTab,
}: ProjectOverviewTabProps) {
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === "done").length;
  const progress =
    totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const totalHours = tasks.reduce(
    (sum, t) => sum + Number(t.estimate_hours || 0),
    0
  );
  const completedHours = tasks
    .filter((t) => t.status === "done")
    .reduce((sum, t) => sum + Number(t.estimate_hours || 0), 0);

  const todayIso = new Date().toISOString().slice(0, 10);
  const overdueCount = tasks.filter(
    (t) => t.status !== "done" && Boolean(t.due_date) && t.due_date! < todayIso
  ).length;

  const pendingDeliverables = deliverables.filter(
    (d) => d.status === "pending"
  ).length;
  const pendingInvoiceAmount = invoices
    .filter((i) => i.status === "pending")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const priorityCounts = {
    urgent: tasks.filter((t) => t.priority === "urgent").length,
    high: tasks.filter((t) => t.priority === "high").length,
    medium: tasks.filter((t) => (t.priority || "medium") === "medium").length,
    low: tasks.filter((t) => t.priority === "low").length,
  };

  return (
    <div className="space-y-5">
      {/* KPI Analytics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card variant="blue" padding="sm" className="p-5 flex flex-col justify-between min-h-[126px]">
          <span className="text-[14px]">Completion</span>
          <span className="font-serif text-[46px] leading-none">
            {progress}%
          </span>
        </Card>

        <Card padding="sm" className="p-5 flex flex-col justify-between min-h-[126px]">
          <span className="text-[14px] text-[#5e5a52]">Estimated hours</span>
          <div>
            <span className="font-serif text-[42px] leading-none text-[#1a1a18]">
              {completedHours}/{totalHours}h
            </span>
          </div>
        </Card>

        <Card padding="sm" className="p-5 flex flex-col justify-between min-h-[126px]">
          <span className="text-[14px] text-[#5e5a52]">Needs approval</span>
          <button
            type="button"
            onClick={() => onNavigateTab("deliverables")}
            className="text-left font-serif text-[42px] leading-none text-[#1a1a18] hover:text-[#2b50ff] cursor-pointer"
          >
            {pendingDeliverables}
          </button>
        </Card>

        <Card variant="dark" padding="sm" className="p-5 flex flex-col justify-between min-h-[126px]">
          <span className="text-[14px] text-[#cfcabf]">Pending billing</span>
          <button
            type="button"
            onClick={() => onNavigateTab("invoices")}
            className="text-left font-serif text-[42px] leading-none text-[#f4f1ea] hover:text-[#7b97ff] cursor-pointer"
          >
            {formatCurrency(pendingInvoiceAmount)}
          </button>
        </Card>
      </div>

      {/* Progress & Priority Analytics */}
      <Card padding="md" className="p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-[30px] font-normal leading-tight text-[#1a1a18]">
              Project Progress Analytics
            </h2>
            <p className="text-[14px] text-[#5e5a52]">
              {projectName} &middot; Due {formatShortDate(dueDate)}
            </p>
          </div>
          {overdueCount > 0 && (
            <Badge variant="warning">{overdueCount} overdue</Badge>
          )}
        </div>

        <ProgressBar value={progress} label="Project completion" />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["urgent", "high", "medium", "low"] as const).map((level) => {
            const meta = getTaskPriorityMeta(level);
            return (
              <div
                key={level}
                className="rounded-[14px] border border-[#e0dbcf] bg-[#ece8dd]/40 p-3.5"
              >
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-medium ${meta.className}`}
                >
                  {meta.label}
                </span>
                <p className="mt-2 font-serif text-[32px] leading-none text-[#1a1a18]">
                  {priorityCounts[level]}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => onNavigateTab("tasks")}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[14px] font-medium text-[#1a1a18] hover:bg-[#ece8dd] cursor-pointer"
          >
            <FolderKanban className="h-4 w-4" aria-hidden="true" />
            {mode === "provider" ? "Manage tasks" : "View tasks"}
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("timeline")}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[14px] font-medium text-[#1a1a18] hover:bg-[#ece8dd] cursor-pointer"
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            View Gantt timeline ({milestones.length} milestones)
          </button>
        </div>
      </Card>

      {/* Activity History */}
      <Card padding="md" className="p-7 space-y-4">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#1a1a18]" aria-hidden="true" />
          <h2 className="font-serif text-[30px] font-normal leading-tight text-[#1a1a18]">
            Activity history
          </h2>
        </div>

        {activityLogs.length === 0 ? (
          <p className="text-[14px] text-[#5e5a52]">
            Actions across tasks, deliverables, milestones, and comments will be
            logged here automatically.
          </p>
        ) : (
          <div className="divide-y divide-[#e0dbcf]">
            {activityLogs.slice(0, 15).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-[#1a1a18]">
                    {log.summary}
                  </p>
                  <p className="text-[12px] text-[#5e5a52]">
                    {log.actor_id
                      ? memberNames.get(log.actor_id) || "Project member"
                      : "System"}
                  </p>
                </div>
                <time
                  dateTime={log.created_at}
                  suppressHydrationWarning
                  className="text-[12px] text-[#5e5a52] whitespace-nowrap"
                >
                  {formatRelativeTime(log.created_at)}
                </time>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
