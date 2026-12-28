import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { taskSchema } from "@/lib/validations/schemas";
import { logProjectActivity } from "@/lib/data/activity";

/**
 * POST /api/tasks — Creates a single task (or batch of tasks) on an owned project.
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await request.json();
    const items = Array.isArray(rawBody.tasks) ? rawBody.tasks : [rawBody];

    if (items.length === 0) {
      return NextResponse.json(
        { error: "At least one task is required." },
        { status: 400 }
      );
    }

    const validatedTasks = [];
    for (const item of items) {
      const parsed = taskSchema.safeParse(item);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid task payload." },
          { status: 400 }
        );
      }
      if (
        parsed.data.start_date &&
        parsed.data.due_date &&
        parsed.data.start_date > parsed.data.due_date
      ) {
        return NextResponse.json(
          { error: "Start date cannot be after due date." },
          { status: 400 }
        );
      }
      validatedTasks.push(parsed.data);
    }

    const projectId = validatedTasks[0].project_id;
    const { data: project } = await supabase
      .from("projects")
      .select("id, owner_id")
      .eq("id", projectId)
      .single();

    if (!project || project.owner_id !== user.id) {
      return NextResponse.json(
        { error: "Project not found or access denied." },
        { status: 404 }
      );
    }

    const { count } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId);

    const basePos = count || 0;

    const rowsToInsert = validatedTasks.map((t, index) => ({
      project_id: t.project_id,
      title: t.title,
      description: t.description?.trim() || null,
      status: t.status,
      priority: t.priority,
      assignee_id: t.assignee_id || null,
      start_date: t.start_date || null,
      due_date: t.due_date || null,
      estimate_hours: t.estimate_hours ?? null,
      position: basePos + index,
    }));

    const { data: created, error } = await supabase
      .from("tasks")
      .insert(rowsToInsert)
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (created && created.length > 0) {
      const summary =
        created.length === 1
          ? `Created task "${created[0].title}"`
          : `Created ${created.length} tasks`;
      await logProjectActivity({
        supabase,
        projectId,
        actorId: user.id,
        entityType: "task",
        entityId: created.length === 1 ? created[0].id : null,
        action: "created",
        summary,
      });
    }

    return NextResponse.json(
      Array.isArray(rawBody.tasks)
        ? { tasks: created }
        : { task: created?.[0] },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to create task." },
      { status: 500 }
    );
  }
}
