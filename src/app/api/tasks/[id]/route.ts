import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logProjectActivity } from "@/lib/data/activity";
import { getTaskStatusLabel } from "@/lib/utils/format";

const updateTaskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required.").max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  status: z.enum(["todo", "in_progress", "in_review", "done"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignee_id: z.string().uuid().nullable().optional(),
  start_date: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),
  estimate_hours: z.coerce.number().min(0).max(1000).nullable().optional(),
  position: z.number().int().min(0).optional(),
});

/**
 * PATCH /api/tasks/[id] — Updates task fields or Kanban column/position.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid task update." },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("tasks")
      .select("id, project_id, title, status, start_date, due_date")
      .eq("id", id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    const nextStart =
      parsed.data.start_date !== undefined
        ? parsed.data.start_date || null
        : existing.start_date;
    const nextDue =
      parsed.data.due_date !== undefined
        ? parsed.data.due_date || null
        : existing.due_date;

    if (nextStart && nextDue && nextStart > nextDue) {
      return NextResponse.json(
        { error: "Start date cannot be after due date." },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title;
    if (parsed.data.description !== undefined) {
      updatePayload.description = parsed.data.description?.trim() || null;
    }
    if (parsed.data.status !== undefined) updatePayload.status = parsed.data.status;
    if (parsed.data.priority !== undefined) {
      updatePayload.priority = parsed.data.priority;
    }
    if (parsed.data.assignee_id !== undefined) {
      updatePayload.assignee_id = parsed.data.assignee_id || null;
    }
    if (parsed.data.start_date !== undefined) {
      updatePayload.start_date = parsed.data.start_date || null;
    }
    if (parsed.data.due_date !== undefined) {
      updatePayload.due_date = parsed.data.due_date || null;
    }
    if (parsed.data.estimate_hours !== undefined) {
      updatePayload.estimate_hours = parsed.data.estimate_hours;
    }
    if (parsed.data.position !== undefined) {
      updatePayload.position = parsed.data.position;
    }

    const { data: updated, error } = await supabase
      .from("tasks")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (updated) {
      const statusChanged =
        parsed.data.status && parsed.data.status !== existing.status;
      await logProjectActivity({
        supabase,
        projectId: updated.project_id,
        actorId: user.id,
        entityType: "task",
        entityId: updated.id,
        action: statusChanged ? "moved" : "updated",
        summary: statusChanged
          ? `Moved "${updated.title}" to ${getTaskStatusLabel(updated.status)}`
          : `Updated task "${updated.title}"`,
      });
    }

    return NextResponse.json({ task: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update task." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tasks/[id] — Deletes a task from an owned project.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: existing } = await supabase
      .from("tasks")
      .select("id, project_id, title")
      .eq("id", id)
      .single();

    const { error } = await supabase.from("tasks").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (existing) {
      await logProjectActivity({
        supabase,
        projectId: existing.project_id,
        actorId: user.id,
        entityType: "task",
        entityId: existing.id,
        action: "deleted",
        summary: `Removed task "${existing.title}"`,
      });
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete task." },
      { status: 500 }
    );
  }
}
