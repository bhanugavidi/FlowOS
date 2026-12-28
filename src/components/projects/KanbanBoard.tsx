"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { AlertCircle, CalendarDays, LayoutGrid, List, Plus } from "lucide-react";
import type {
  Task,
  TaskAttachment,
  TaskComment,
  TaskDependency,
  TaskStatus,
} from "@/lib/types/database";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCardContent } from "./TaskCard";
import { TaskCalendarView } from "./TaskCalendarView";
import { TaskModal, type AssigneeOption } from "./TaskModal";
import {
  formatShortDate,
  getTaskPriorityMeta,
  getTaskStatusLabel,
} from "@/lib/utils/format";

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: "todo", title: "To do" },
  { id: "in_progress", title: "In progress" },
  { id: "in_review", title: "In review" },
  { id: "done", title: "Done" },
];

type TaskViewMode = "kanban" | "list" | "calendar";

interface KanbanBoardProps {
  projectId: string;
  currentUserId: string;
  initialTasks: Task[];
  initialDependencies?: TaskDependency[];
  initialComments?: TaskComment[];
  initialAttachments?: TaskAttachment[];
  assignees: AssigneeOption[];
  readOnly?: boolean;
  extraHeaderAction?: React.ReactNode;
}

export function KanbanBoard({
  projectId,
  currentUserId,
  initialTasks,
  initialDependencies = [],
  initialComments = [],
  initialAttachments = [],
  assignees,
  readOnly = false,
  extraHeaderAction,
}: KanbanBoardProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<TaskViewMode>("kanban");

  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [prevInitialTasks, setPrevInitialTasks] = useState<Task[]>(initialTasks);
  if (prevInitialTasks !== initialTasks) {
    setPrevInitialTasks(initialTasks);
    setTasks(initialTasks);
  }

  const [dependencies, setDependencies] =
    useState<TaskDependency[]>(initialDependencies);
  const [comments, setComments] = useState<TaskComment[]>(initialComments);
  const [attachments, setAttachments] =
    useState<TaskAttachment[]>(initialAttachments);

  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [dragOriginStatus, setDragOriginStatus] = useState<TaskStatus | null>(
    null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialStatus, setModalInitialStatus] =
    useState<TaskStatus>("todo");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const collisionDetection: CollisionDetection = useCallback((args) => {
    const pointerCollisions = pointerWithin(args);
    if (pointerCollisions.length > 0) return pointerCollisions;
    const rectCollisions = rectIntersection(args);
    if (rectCollisions.length > 0) return rectCollisions;
    return closestCorners(args);
  }, []);

  const assigneeMap = useMemo(
    () => new Map(assignees.map((a) => [a.id, a.name])),
    [assignees]
  );

  const commentCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of comments) {
      map.set(c.task_id, (map.get(c.task_id) || 0) + 1);
    }
    return map;
  }, [comments]);

  const attachmentCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of attachments) {
      map.set(a.task_id, (map.get(a.task_id) || 0) + 1);
    }
    return map;
  }, [attachments]);

  const blockedCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of dependencies) {
      map.set(d.task_id, (map.get(d.task_id) || 0) + 1);
    }
    return map;
  }, [dependencies]);

  const tasksByColumn = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      in_review: [],
      done: [],
    };
    for (const task of tasks) {
      grouped[task.status].push(task);
    }
    return grouped;
  }, [tasks]);

  function openNewTask(status: TaskStatus = "todo") {
    if (readOnly) return;
    setEditingTask(null);
    setModalInitialStatus(status);
    setModalOpen(true);
  }

  function openEditTask(task: Task) {
    setEditingTask(task);
    setModalInitialStatus(task.status);
    setModalOpen(true);
  }

  function resolveTargetStatus(
    overId: string,
    currentTasks: Task[]
  ): TaskStatus | null {
    const columnMatch = COLUMNS.find((c) => c.id === overId);
    if (columnMatch) return columnMatch.id;
    const overTask = currentTasks.find((t) => t.id === overId);
    return overTask ? overTask.status : null;
  }

  function handleDragStart(event: DragStartEvent) {
    if (readOnly) return;
    const found = tasks.find((t) => t.id === String(event.active.id)) || null;
    setActiveTask(found);
    setDragOriginStatus(found?.status || null);
    setError(null);
  }

  function handleDragOver(event: DragOverEvent) {
    if (readOnly) return;
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    setTasks((prev) => {
      const dragged = prev.find((t) => t.id === activeId);
      if (!dragged) return prev;
      const nextStatus = resolveTargetStatus(overId, prev);
      if (!nextStatus || nextStatus === dragged.status) return prev;
      return prev.map((t) =>
        t.id === activeId ? { ...t, status: nextStatus } : t
      );
    });
  }

  async function handleDragEnd(event: DragEndEvent) {
    if (readOnly) return;
    const { active, over } = event;
    const activeId = String(active.id);
    const originStatus = dragOriginStatus;

    setActiveTask(null);
    setDragOriginStatus(null);

    const currentTask = tasks.find((t) => t.id === activeId);
    if (!currentTask) return;

    let finalStatus = currentTask.status;
    if (over) {
      const resolved = resolveTargetStatus(String(over.id), tasks);
      if (resolved) finalStatus = resolved;
    }

    if (finalStatus !== currentTask.status) {
      setTasks((prev) =>
        prev.map((t) => (t.id === activeId ? { ...t, status: finalStatus } : t))
      );
    }

    if (originStatus && originStatus === finalStatus) {
      return;
    }

    try {
      const response = await fetch(`/api/tasks/${activeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: finalStatus }),
      });

      if (!response.ok) {
        throw new Error("Could not persist task status.");
      }

      router.refresh();
    } catch {
      setError("Failed to save task move. Reverted to previous column.");
      if (originStatus) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === activeId ? { ...t, status: originStatus } : t
          )
        );
      }
    }
  }

  function handleSaved(saved: Task, isNew: boolean) {
    setTasks((prev) =>
      isNew ? [...prev, saved] : prev.map((t) => (t.id === saved.id ? saved : t))
    );
    router.refresh();
  }

  function handleDeleted(taskId: string) {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    router.refresh();
  }

  return (
    <Card padding="md" className="space-y-5 min-w-0 p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-serif text-[34px] font-normal leading-tight text-[#1a1a18]">
            Tasks
          </h2>

          {/* View Switcher: Kanban | List | Calendar */}
          <div className="inline-flex rounded-full border border-[#d9d4c7] bg-[#f4f1ea] p-1">
            {(
              [
                { id: "kanban", label: "Kanban", icon: LayoutGrid },
                { id: "list", label: "List", icon: List },
                { id: "calendar", label: "Calendar", icon: CalendarDays },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewMode(v.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1a1a18] text-[#f4f1ea]"
                      : "text-[#5e5a52] hover:text-[#1a1a18]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{v.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2.5">
            {extraHeaderAction}
            <Button size="sm" onClick={() => openNewTask("todo")}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add task
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[14px] border border-[#1a1a18] bg-[#ece8dd] p-3 text-[13px] text-[#1a1a18]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {viewMode === "kanban" && (
        <DndContext
          id={`kanban-${projectId}`}
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                id={col.id}
                title={col.title}
                tasks={tasksByColumn[col.id]}
                assigneeMap={assigneeMap}
                commentCounts={commentCounts}
                attachmentCounts={attachmentCounts}
                blockedCounts={blockedCounts}
                onAddTask={openNewTask}
                onEditTask={openEditTask}
                readOnly={readOnly}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask ? (
              <TaskCardContent
                task={activeTask}
                assigneeName={
                  activeTask.assignee_id
                    ? assigneeMap.get(activeTask.assignee_id)
                    : undefined
                }
                commentCount={commentCounts.get(activeTask.id) || 0}
                attachmentCount={attachmentCounts.get(activeTask.id) || 0}
                blockedCount={blockedCounts.get(activeTask.id) || 0}
                isOverlay
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {viewMode === "list" && (
        <div className="overflow-x-auto">
          {tasks.length === 0 ? (
            <p className="py-6 text-[14px] text-[#5e5a52]">
              No tasks created yet.
            </p>
          ) : (
            <div className="min-w-[620px]">
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-3 pb-2.5 text-[13px] text-[#5e5a52]">
                <span>Task</span>
                <span>Status</span>
                <span>Priority</span>
                <span>Assignee</span>
                <span>Due</span>
              </div>
              {tasks.map((task) => {
                const pMeta = getTaskPriorityMeta(task.priority || "medium");
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => openEditTask(task)}
                    className="grid w-full grid-cols-[2fr_1fr_1fr_1fr_1fr] items-center gap-3 border-t border-[#e0dbcf] py-3.5 text-left text-[14px] hover:bg-[#ece8dd]/40 cursor-pointer"
                  >
                    <span className="truncate font-medium text-[#1a1a18]">
                      {task.title}
                    </span>
                    <span className="text-[#5e5a52]">
                      {getTaskStatusLabel(task.status)}
                    </span>
                    <span>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-medium ${pMeta.className}`}
                      >
                        {pMeta.label}
                      </span>
                    </span>
                    <span className="truncate text-[#5e5a52]">
                      {task.assignee_id
                        ? assigneeMap.get(task.assignee_id) || "Member"
                        : "Unassigned"}
                    </span>
                    <span className="text-[#5e5a52]">
                      {formatShortDate(task.due_date)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {viewMode === "calendar" && (
        <TaskCalendarView tasks={tasks} onSelectTask={openEditTask} />
      )}

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        projectId={projectId}
        currentUserId={currentUserId}
        readOnly={readOnly}
        initialStatus={modalInitialStatus}
        editingTask={editingTask}
        allTasks={tasks}
        dependencies={dependencies}
        comments={comments}
        attachments={attachments}
        assignees={assignees}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
        onDependencyAdded={(dep) => setDependencies((prev) => [...prev, dep])}
        onDependencyDeleted={(depId) =>
          setDependencies((prev) => prev.filter((d) => d.id !== depId))
        }
        onCommentAdded={(c) => setComments((prev) => [...prev, c])}
        onCommentDeleted={(id) =>
          setComments((prev) => prev.filter((c) => c.id !== id))
        }
        onAttachmentAdded={(att) => setAttachments((prev) => [...prev, att])}
        onAttachmentDeleted={(id) =>
          setAttachments((prev) => prev.filter((a) => a.id !== id))
        }
      />
    </Card>
  );
}
