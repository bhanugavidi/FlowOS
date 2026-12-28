"use client";

import { useMemo } from "react";
import { Calendar, Link2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { Milestone, Task, TaskDependency } from "@/lib/types/database";
import {
  formatShortDate,
  getMilestoneStatusMeta,
  getTaskPriorityMeta,
  getTaskStatusLabel,
} from "@/lib/utils/format";

interface ProjectTimelineTabProps {
  tasks: Task[];
  milestones: Milestone[];
  dependencies: TaskDependency[];
  onSelectTask?: (task: Task) => void;
}

function toUtcDayMs(dateStr: string): number {
  const normalized = dateStr.includes("T")
    ? dateStr.slice(0, 10)
    : dateStr;
  return Date.parse(`${normalized}T00:00:00Z`);
}

export function ProjectTimelineTab({
  tasks,
  milestones,
  dependencies,
  onSelectTask,
}: ProjectTimelineTabProps) {
  const timelineWindow = useMemo(() => {
    const dated = tasks
      .flatMap((t) => [t.start_date, t.due_date])
      .filter(Boolean) as string[];

    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);

    if (dated.length === 0) {
      const startMs = toUtcDayMs(todayIso) - 3 * 86400000;
      const endMs = startMs + 21 * 86400000;
      return { startMs, endMs, totalDays: 21 };
    }

    const timestamps = dated.map(toUtcDayMs);
    const minMs = Math.min(...timestamps, toUtcDayMs(todayIso));
    const maxMs = Math.max(...timestamps);
    const startMs = minMs - 2 * 86400000;
    const endMs = Math.max(maxMs + 3 * 86400000, startMs + 14 * 86400000);
    const totalDays = Math.max(
      7,
      Math.round((endMs - startMs) / 86400000)
    );
    return { startMs, endMs, totalDays };
  }, [tasks]);

  const ticks = useMemo(() => {
    const items: { label: string; leftPct: number }[] = [];
    const step = Math.max(1, Math.ceil(timelineWindow.totalDays / 6));
    for (let d = 0; d <= timelineWindow.totalDays; d += step) {
      const dt = new Date(timelineWindow.startMs + d * 86400000);
      items.push({
        label: dt.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        }),
        leftPct: (d / timelineWindow.totalDays) * 100,
      });
    }
    return items;
  }, [timelineWindow]);

  const depMap = useMemo(() => {
    const map = new Map<string, string[]>();
    const taskTitleMap = new Map(tasks.map((t) => [t.id, t.title]));
    for (const d of dependencies) {
      const list = map.get(d.task_id) || [];
      const blockerName = taskTitleMap.get(d.depends_on_task_id);
      if (blockerName) list.push(blockerName);
      map.set(d.task_id, list);
    }
    return map;
  }, [dependencies, tasks]);

  return (
    <div className="space-y-6">
      {/* Milestones strip */}
      <Card padding="md" className="p-7 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-[30px] font-normal leading-tight text-[#1a1a18]">
            Milestones
          </h2>
          <span className="text-[13px] text-[#5e5a52]">
            {milestones.filter((m) => m.status === "completed").length} of{" "}
            {milestones.length} completed
          </span>
        </div>

        {milestones.length === 0 ? (
          <p className="text-[14px] text-[#5e5a52]">
            No milestones created yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {milestones.map((m) => {
              const meta = getMilestoneStatusMeta(m.status);
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-[14px] border border-[#e0dbcf] bg-[#ece8dd]/40 px-4 py-3"
                >
                  <span className="truncate text-[14px] font-medium text-[#1a1a18]">
                    {m.title}
                  </span>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Gantt Chart */}
      <Card padding="md" className="p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-[32px] font-normal leading-tight text-[#1a1a18]">
              Project Gantt &amp; Timeline
            </h2>
            <p className="mt-1 text-[14px] text-[#5e5a52]">
              Tasks plotted from start date to due date with dependency links.
            </p>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="flex items-center gap-2 rounded-[14px] border border-dashed border-[#cfc9ba] p-5 text-[14px] text-[#5e5a52]">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>Add tasks with start and due dates to visualize the Gantt chart.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              {/* Axis header */}
              <div className="grid grid-cols-[240px_1fr] border-b border-[#e0dbcf] pb-2 text-[12px] text-[#5e5a52]">
                <span>Task</span>
                <div className="relative h-5">
                  {ticks.map((tick, i) => (
                    <span
                      key={i}
                      style={{ left: `${Math.min(92, tick.leftPct)}%` }}
                      className="absolute top-0 whitespace-nowrap"
                    >
                      {tick.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Rows */}
              <div className="divide-y divide-[#e0dbcf]">
                {tasks.map((task) => {
                  const startStr =
                    task.start_date ||
                    task.due_date ||
                    task.created_at.slice(0, 10);
                  const endStr = task.due_date || startStr;

                  const rowStartMs = toUtcDayMs(startStr);
                  const rowEndMs = Math.max(
                    toUtcDayMs(endStr) + 86400000,
                    rowStartMs + 86400000
                  );

                  const leftPct = Math.max(
                    0,
                    Math.min(
                      96,
                      ((rowStartMs - timelineWindow.startMs) /
                        (timelineWindow.totalDays * 86400000)) *
                        100
                    )
                  );
                  const widthPct = Math.max(
                    4,
                    Math.min(
                      100 - leftPct,
                      ((rowEndMs - rowStartMs) /
                        (timelineWindow.totalDays * 86400000)) *
                        100
                    )
                  );

                  const blockers = depMap.get(task.id) || [];
                  const priorityMeta = getTaskPriorityMeta(
                    task.priority || "medium"
                  );

                  return (
                    <div
                      key={task.id}
                      className="grid grid-cols-[240px_1fr] items-center gap-3 py-3"
                    >
                      <div className="min-w-0 pr-2">
                        <button
                          type="button"
                          onClick={() => onSelectTask?.(task)}
                          className="block max-w-full truncate text-left text-[14px] font-medium text-[#1a1a18] hover:text-[#2b50ff] cursor-pointer"
                        >
                          {task.title}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#5e5a52]">
                          <span
                            className={`rounded-full px-2 py-0.5 font-medium ${priorityMeta.className}`}
                          >
                            {priorityMeta.label}
                          </span>
                          <span>{getTaskStatusLabel(task.status)}</span>
                          {blockers.length > 0 && (
                            <span
                              title={`Depends on: ${blockers.join(", ")}`}
                              className="inline-flex items-center gap-1 text-[#1a1a18]"
                            >
                              <Link2 className="h-3 w-3" aria-hidden="true" />
                              {blockers.length}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="relative h-9 rounded-full bg-[#ece8dd]/60">
                        <button
                          type="button"
                          onClick={() => onSelectTask?.(task)}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                          }}
                          title={`${task.title}: ${formatShortDate(startStr)} → ${formatShortDate(endStr)}`}
                          className={`absolute top-1.5 h-6 rounded-full px-2.5 text-left text-[11px] font-medium truncate transition-opacity hover:opacity-85 cursor-pointer ${
                            task.status === "done"
                              ? "bg-[#1a1a18] text-[#f4f1ea]"
                              : task.priority === "high" ||
                                  task.priority === "urgent"
                                ? "bg-[#2b50ff] text-[#ffffff]"
                                : "bg-[#1a1a18]/80 text-[#f4f1ea]"
                          }`}
                        >
                          {formatShortDate(task.due_date)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
