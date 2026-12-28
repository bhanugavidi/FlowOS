"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ExternalLink,
  Link2,
  MessageSquare,
  Paperclip,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import type {
  Task,
  TaskAttachment,
  TaskComment,
  TaskDependency,
  TaskPriority,
  TaskStatus,
} from "@/lib/types/database";
import {
  formatRelativeTime,
  formatShortDate,
  getTaskPriorityMeta,
  getTaskStatusLabel,
} from "@/lib/utils/format";

export interface AssigneeOption {
  id: string;
  name: string;
  role: string;
}

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  currentUserId: string;
  readOnly?: boolean;
  initialStatus: TaskStatus;
  editingTask: Task | null;
  allTasks: Task[];
  dependencies: TaskDependency[];
  comments: TaskComment[];
  attachments: TaskAttachment[];
  assignees: AssigneeOption[];
  onSaved: (task: Task, isNew: boolean) => void;
  onDeleted: (taskId: string) => void;
  onDependencyAdded: (dep: TaskDependency) => void;
  onDependencyDeleted: (depId: string) => void;
  onCommentAdded: (comment: TaskComment) => void;
  onCommentDeleted: (commentId: string) => void;
  onAttachmentAdded: (attachment: TaskAttachment) => void;
  onAttachmentDeleted: (attachmentId: string) => void;
}

export function TaskModal(props: TaskModalProps) {
  if (!props.open) return null;

  return (
    <TaskModalInner
      key={`${props.editingTask?.id ?? "new"}-${props.initialStatus}`}
      {...props}
    />
  );
}

function TaskModalInner({
  open,
  onClose,
  projectId,
  currentUserId,
  readOnly = false,
  initialStatus,
  editingTask,
  allTasks,
  dependencies,
  comments,
  attachments,
  assignees,
  onSaved,
  onDeleted,
  onDependencyAdded,
  onDependencyDeleted,
  onCommentAdded,
  onCommentDeleted,
  onAttachmentAdded,
  onAttachmentDeleted,
}: TaskModalProps) {
  const [title, setTitle] = useState(editingTask?.title || "");
  const [description, setDescription] = useState(
    editingTask?.description || ""
  );
  const [status, setStatus] = useState<TaskStatus>(
    editingTask?.status || initialStatus
  );
  const [priority, setPriority] = useState<TaskPriority>(
    editingTask?.priority || "medium"
  );
  const [assigneeId, setAssigneeId] = useState(
    editingTask ? editingTask.assignee_id || "" : assignees[0]?.id || ""
  );
  const [startDate, setStartDate] = useState(editingTask?.start_date || "");
  const [dueDate, setDueDate] = useState(editingTask?.due_date || "");
  const [estimateHours, setEstimateHours] = useState(
    editingTask?.estimate_hours !== null &&
      editingTask?.estimate_hours !== undefined
      ? String(editingTask.estimate_hours)
      : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Dependencies, comments & attachments state
  const [blockerTaskId, setBlockerTaskId] = useState("");
  const [addingDep, setAddingDep] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const memberNameMap = new Map(assignees.map((a) => [a.id, a.name]));
  const taskMap = new Map(allTasks.map((t) => [t.id, t]));

  const taskDependencies = editingTask
    ? dependencies.filter((d) => d.task_id === editingTask.id)
    : [];
  const taskComments = editingTask
    ? comments.filter((c) => c.task_id === editingTask.id)
    : [];
  const taskAttachments = editingTask
    ? attachments.filter((a) => a.task_id === editingTask.id)
    : [];

  const availableBlockers = editingTask
    ? allTasks.filter(
        (t) =>
          t.id !== editingTask.id &&
          !taskDependencies.some((d) => d.depends_on_task_id === t.id)
      )
    : [];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly) return;
    setError(null);

    if (!title.trim()) {
      setError("Task title is required.");
      return;
    }

    if (startDate && dueDate && startDate > dueDate) {
      setError("Start date cannot be after due date.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        project_id: projectId,
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        assignee_id: assigneeId || null,
        start_date: startDate || null,
        due_date: dueDate || null,
        estimate_hours: estimateHours ? Number(estimateHours) : null,
      };

      const response = await fetch(
        editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks",
        {
          method: editingTask ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();
      if (!response.ok || !data.task) {
        setError(data.error || "Could not save task.");
        return;
      }

      onSaved(data.task as Task, !editingTask);
      onClose();
    } catch {
      setError("Network error while saving task.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editingTask || readOnly) return;
    setError(null);
    setDeleting(true);
    try {
      const response = await fetch(`/api/tasks/${editingTask.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Could not delete task.");
        return;
      }
      onDeleted(editingTask.id);
      onClose();
    } catch {
      setError("Network error while deleting task.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddDependency() {
    if (!editingTask || !blockerTaskId || readOnly) return;
    setError(null);
    setAddingDep(true);
    try {
      const response = await fetch(`/api/tasks/${editingTask.id}/dependencies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ depends_on_task_id: blockerTaskId }),
      });
      const data = await response.json();
      if (!response.ok || !data.dependency) {
        setError(data.error || "Could not link dependency.");
        return;
      }
      onDependencyAdded(data.dependency as TaskDependency);
      setBlockerTaskId("");
    } catch {
      setError("Network error while adding dependency.");
    } finally {
      setAddingDep(false);
    }
  }

  async function handleRemoveDependency(depId: string) {
    if (!editingTask || readOnly) return;
    const response = await fetch(
      `/api/tasks/${editingTask.id}/dependencies?dependencyId=${depId}`,
      { method: "DELETE" }
    );
    if (response.ok) {
      onDependencyDeleted(depId);
    }
  }

  async function handlePostComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingTask || !commentBody.trim()) return;
    setError(null);
    setPostingComment(true);
    try {
      const response = await fetch(`/api/tasks/${editingTask.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentBody.trim() }),
      });
      const data = await response.json();
      if (!response.ok || !data.comment) {
        setError(data.error || "Could not post comment.");
        return;
      }
      onCommentAdded(data.comment as TaskComment);
      setCommentBody("");
    } catch {
      setError("Network error while posting comment.");
    } finally {
      setPostingComment(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!editingTask) return;
    const response = await fetch(
      `/api/tasks/${editingTask.id}/comments?commentId=${commentId}`,
      { method: "DELETE" }
    );
    if (response.ok) {
      onCommentDeleted(commentId);
    }
  }

  async function handleUploadAttachment(file: File) {
    if (!editingTask || readOnly) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("Attachment must be under 10 MB.");
      return;
    }

    setError(null);
    setUploadingFile(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${projectId}/${editingTask.id}/${Date.now()}-${safeName}`;
      const supabase = createClient();

      const { error: uploadErr } = await supabase.storage
        .from("task-attachments")
        .upload(storagePath, file, { upsert: false });

      if (uploadErr) {
        setError(`Upload failed: ${uploadErr.message}`);
        return;
      }

      const response = await fetch(`/api/tasks/${editingTask.id}/attachments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file_path: storagePath,
          file_name: file.name,
          mime_type: file.type || null,
          size_bytes: file.size,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.attachment) {
        setError(data.error || "Could not save attachment.");
        return;
      }
      onAttachmentAdded(data.attachment as TaskAttachment);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setError("Network error while uploading attachment.");
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleOpenAttachment(filePath: string) {
    const supabase = createClient();
    const { data, error: signErr } = await supabase.storage
      .from("task-attachments")
      .createSignedUrl(filePath, 3600);
    if (signErr || !data?.signedUrl) {
      setError("Could not generate download link.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function handleDeleteAttachment(attachmentId: string) {
    if (!editingTask || readOnly) return;
    const response = await fetch(
      `/api/tasks/${editingTask.id}/attachments?attachmentId=${attachmentId}`,
      { method: "DELETE" }
    );
    if (response.ok) {
      onAttachmentDeleted(attachmentId);
    }
  }

  const priorityMeta = getTaskPriorityMeta(priority);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        readOnly
          ? editingTask?.title || "Task details"
          : editingTask
            ? "Task details"
            : "New task"
      }
      description={
        readOnly
          ? "Review task schedule, attachments, and leave comments for your provider."
          : "Manage task fields, dependencies, attachments, and team comments."
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[14px] border border-[#1a1a18] bg-[#ece8dd] p-3 text-[13px] text-[#1a1a18]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {readOnly && editingTask ? (
          <div className="space-y-4 rounded-[14px] border border-[#e0dbcf] bg-[#ece8dd]/40 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-[8px] bg-[#1a1a18] px-3 py-1 text-[13px] font-medium text-[#f4f1ea]">
                {getTaskStatusLabel(editingTask.status)}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[13px] font-medium ${priorityMeta.className}`}
              >
                {priorityMeta.label} priority
              </span>
              {editingTask.estimate_hours !== null && (
                <span className="rounded-full bg-[#ece8dd] px-3 py-1 text-[13px] text-[#1a1a18]">
                  {editingTask.estimate_hours}h estimate
                </span>
              )}
            </div>

            {editingTask.description && (
              <p className="text-[14px] text-[#1a1a18] whitespace-pre-wrap">
                {editingTask.description}
              </p>
            )}

            <div className="grid grid-cols-1 gap-2 text-[13px] text-[#5e5a52] sm:grid-cols-3">
              <div>
                <span className="font-medium text-[#1a1a18]">Assignee: </span>
                {editingTask.assignee_id
                  ? memberNameMap.get(editingTask.assignee_id) || "Team member"
                  : "Unassigned"}
              </div>
              <div>
                <span className="font-medium text-[#1a1a18]">Start: </span>
                {formatShortDate(editingTask.start_date)}
              </div>
              <div>
                <span className="font-medium text-[#1a1a18]">Due: </span>
                {formatShortDate(editingTask.due_date)}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="task-title"
              label="Title"
              placeholder="Design homepage wireframe"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <Textarea
              id="task-description"
              label="Description (optional)"
              placeholder="Scope details or acceptance notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                id="task-status"
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="in_review">In review</option>
                <option value="done">Done</option>
              </Select>

              <Select
                id="task-priority"
                label="Priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>

              <Select
                id="task-assignee"
                label="Assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {assignees.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} ({person.role})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                id="task-start-date"
                label="Start date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />

              <Input
                id="task-due-date"
                label="Due date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />

              <Input
                id="task-estimate"
                label="Estimate (hours)"
                type="number"
                min="0"
                step="0.5"
                placeholder="4"
                value={estimateHours}
                onChange={(e) => setEstimateHours(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {editingTask ? (
                <Button
                  variant="danger"
                  size="sm"
                  loading={deleting}
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </Button>
              ) : (
                <span />
              )}

              <div className="flex gap-2.5">
                <Button variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editingTask ? "Save changes" : "Create task"}
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* Dependencies, Attachments, and Comments (when editing/viewing existing task) */}
        {editingTask && (
          <div className="space-y-5 border-t border-[#e0dbcf] pt-5">
            {/* Dependencies */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1a1a18]">
                <Link2 className="h-4 w-4" aria-hidden="true" />
                <span>Dependencies (waiting on)</span>
              </div>

              {taskDependencies.length === 0 ? (
                <p className="text-[13px] text-[#5e5a52]">
                  No blocking dependencies.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {taskDependencies.map((dep) => {
                    const blocker = taskMap.get(dep.depends_on_task_id);
                    return (
                      <span
                        key={dep.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#d9d4c7] bg-[#ece8dd] px-3 py-1 text-[13px] text-[#1a1a18]"
                      >
                        <span>
                          {blocker
                            ? `${blocker.title} (${getTaskStatusLabel(blocker.status)})`
                            : "Linked task"}
                        </span>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => handleRemoveDependency(dep.id)}
                            aria-label="Remove dependency"
                            className="rounded-full p-0.5 hover:bg-[#fffdf8] cursor-pointer"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}

              {!readOnly && availableBlockers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Add blocking task"
                    value={blockerTaskId}
                    onChange={(e) => setBlockerTaskId(e.target.value)}
                    className="min-h-[40px] flex-1 rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[14px] text-[#1a1a18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
                  >
                    <option value="">Select task this depends on…</option>
                    {availableBlockers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!blockerTaskId}
                    loading={addingDep}
                    onClick={handleAddDependency}
                  >
                    Add link
                  </Button>
                </div>
              )}
            </div>

            {/* Attachments */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1a1a18]">
                  <Paperclip className="h-4 w-4" aria-hidden="true" />
                  <span>Attachments ({taskAttachments.length})</span>
                </div>

                {!readOnly && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadAttachment(f);
                      }}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={uploadingFile}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Attach file
                    </Button>
                  </>
                )}
              </div>

              {taskAttachments.length === 0 ? (
                <p className="text-[13px] text-[#5e5a52]">
                  No files attached to this task.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {taskAttachments.map((att) => (
                    <div
                      key={att.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-3 py-1.5 text-[13px]"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenAttachment(att.file_path)}
                        className="inline-flex items-center gap-1.5 font-medium text-[#2b50ff] hover:underline cursor-pointer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{att.file_name}</span>
                      </button>
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(att.id)}
                          aria-label={`Remove ${att.file_name}`}
                          className="rounded-full p-0.5 text-[#5e5a52] hover:text-[#1a1a18] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Collaborative Comments */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1a1a18]">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Task comments ({taskComments.length})</span>
              </div>

              {taskComments.length > 0 && (
                <div className="max-h-48 space-y-2.5 overflow-y-auto pr-1">
                  {taskComments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-[14px] border border-[#e0dbcf] bg-[#fffdf8] p-3 text-[13px]"
                    >
                      <div className="flex items-center justify-between gap-2 text-[12px] text-[#5e5a52]">
                        <span className="font-medium text-[#1a1a18]">
                          {memberNameMap.get(c.author_id) || "Project member"}
                        </span>
                        <div className="flex items-center gap-2">
                          <time dateTime={c.created_at} suppressHydrationWarning>
                            {formatRelativeTime(c.created_at)}
                          </time>
                          {c.author_id === currentUserId && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(c.id)}
                              aria-label="Delete comment"
                              className="text-[#5e5a52] hover:text-[#1a1a18] cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-1 text-[#1a1a18] whitespace-pre-wrap">
                        {c.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handlePostComment} className="flex gap-2">
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write a comment on this task…"
                  aria-label="Task comment"
                  className="min-h-[42px] flex-1 rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[14px] text-[#1a1a18] placeholder:text-[#5e5a52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="blue"
                  loading={postingComment}
                  disabled={!commentBody.trim()}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Comment
                </Button>
              </form>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
