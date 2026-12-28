"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Calendar,
  Link2,
  MessageSquare,
  Paperclip,
  Pencil,
} from "lucide-react";
import type { Task } from "@/lib/types/database";
import { formatShortDate, getTaskPriorityMeta } from "@/lib/utils/format";

interface TaskCardContentProps {
  task: Task;
  assigneeName?: string;
  commentCount?: number;
  attachmentCount?: number;
  blockedCount?: number;
  onEdit?: (task: Task) => void;
  readOnly?: boolean;
  isDragging?: boolean;
  isOverlay?: boolean;
}

/**
 * Presentational task card displaying priority, dependencies, comment/attachment counts, and schedule.
 */
export function TaskCardContent({
  task,
  assigneeName,
  commentCount = 0,
  attachmentCount = 0,
  blockedCount = 0,
  onEdit,
  readOnly = false,
  isDragging = false,
  isOverlay = false,
}: TaskCardContentProps) {
  const priorityMeta = getTaskPriorityMeta(task.priority || "medium");

  const initials = assigneeName
    ? assigneeName
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : null;

  return (
    <div
      onClick={readOnly && onEdit ? () => onEdit(task) : undefined}
      className={`group rounded-[14px] border border-[#e0dbcf] bg-[#fffdf8] p-4 transition-colors select-none ${
        isDragging ? "opacity-35" : ""
      } ${
        isOverlay
          ? "border-[#1a1a18] shadow-lg ring-2 ring-[#2b50ff]/35 cursor-grabbing"
          : readOnly
            ? "hover:border-[#1a1a18] cursor-pointer"
            : "hover:border-[#1a1a18] cursor-grab active:cursor-grabbing"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[15px] font-medium leading-[1.3] text-[#1a1a18]">
          {task.title}
        </p>
        {onEdit && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(task);
            }}
            aria-label={readOnly ? `Inspect ${task.title}` : `Edit ${task.title}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5e5a52] opacity-75 hover:bg-[#ece8dd] hover:text-[#1a1a18] hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-[13px] text-[#5e5a52]">
          {task.description}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${priorityMeta.className}`}
          >
            {priorityMeta.label}
          </span>

          {task.estimate_hours !== null &&
            task.estimate_hours !== undefined && (
              <span className="inline-block rounded-full bg-[#ece8dd] px-2.5 py-0.5 text-[12px] text-[#1a1a18]">
                {task.estimate_hours}h
              </span>
            )}

          {task.due_date && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ece8dd] px-2.5 py-0.5 text-[11px] text-[#5e5a52]">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              {formatShortDate(task.due_date)}
            </span>
          )}

          {blockedCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#1a1a18] px-2 py-0.5 text-[11px] font-medium text-[#1a1a18]">
              <Link2 className="h-3 w-3" aria-hidden="true" />
              {blockedCount}
            </span>
          )}

          {commentCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#5e5a52]">
              <MessageSquare className="h-3 w-3" aria-hidden="true" />
              {commentCount}
            </span>
          )}

          {attachmentCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#5e5a52]">
              <Paperclip className="h-3 w-3" aria-hidden="true" />
              {attachmentCount}
            </span>
          )}
        </div>

        {initials && (
          <span
            title={assigneeName}
            aria-label={`Assigned to ${assigneeName}`}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1a1a18] text-[10px] font-bold text-[#f4f1ea]"
          >
            {initials}
          </span>
        )}
      </div>
    </div>
  );
}

interface TaskCardProps {
  task: Task;
  assigneeName?: string;
  commentCount?: number;
  attachmentCount?: number;
  blockedCount?: number;
  onEdit: (task: Task) => void;
  readOnly?: boolean;
}

export function TaskCard({
  task,
  assigneeName,
  commentCount = 0,
  attachmentCount = 0,
  blockedCount = 0,
  onEdit,
  readOnly = false,
}: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: readOnly,
    data: {
      type: "task",
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(readOnly ? {} : attributes)}
      {...(readOnly ? {} : listeners)}
      className={`${readOnly ? "" : "touch-none"} rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]`}
    >
      <TaskCardContent
        task={task}
        assigneeName={assigneeName}
        commentCount={commentCount}
        attachmentCount={attachmentCount}
        blockedCount={blockedCount}
        onEdit={onEdit}
        readOnly={readOnly}
        isDragging={isDragging}
      />
    </div>
  );
}
