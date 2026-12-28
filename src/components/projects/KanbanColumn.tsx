"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import type { Task, TaskStatus } from "@/lib/types/database";
import { TaskCard } from "./TaskCard";

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  assigneeMap: Map<string, string>;
  commentCounts: Map<string, number>;
  attachmentCounts: Map<string, number>;
  blockedCounts: Map<string, number>;
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  readOnly?: boolean;
}

export function KanbanColumn({
  id,
  title,
  tasks,
  assigneeMap,
  commentCounts,
  attachmentCounts,
  blockedCounts,
  onAddTask,
  onEditTask,
  readOnly = false,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id,
    disabled: readOnly,
    data: { type: "column", status: id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[300px] min-w-0 flex-col gap-3 rounded-[22px] p-4 transition-colors ${
        isOver ? "bg-[#e3ded0] ring-2 ring-[#2b50ff]" : "bg-[#ece8dd]"
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[15px] font-bold text-[#1a1a18]">
        <span>{title}</span>
        <div className="flex items-center gap-1.5">
          <span>{tasks.length}</span>
          {!readOnly && (
            <button
              type="button"
              onClick={() => onAddTask(id)}
              aria-label={`Add task to ${title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#5e5a52] hover:bg-[#fffdf8] hover:text-[#1a1a18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-1 flex-col gap-3">
          {tasks.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#cfc9ba] px-3 py-7 text-center text-[13px] text-[#5e5a52]">
              {readOnly ? "No tasks" : "Drag tasks here"}
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                assigneeName={
                  task.assignee_id ? assigneeMap.get(task.assignee_id) : undefined
                }
                commentCount={commentCounts.get(task.id) || 0}
                attachmentCount={attachmentCounts.get(task.id) || 0}
                blockedCount={blockedCounts.get(task.id) || 0}
                onEdit={onEditTask}
                readOnly={readOnly}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}
