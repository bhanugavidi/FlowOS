import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { taskDependencySchema } from "@/lib/validations/schemas";
import { logProjectActivity } from "@/lib/data/activity";

/**
 * POST /api/tasks/[id]/dependencies — Adds a blocking task dependency within the same project.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = taskDependencySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid dependency task ID." },
        { status: 400 }
      );
    }

    if (parsed.data.depends_on_task_id === taskId) {
      return NextResponse.json(
        { error: "A task cannot depend on itself." },
        { status: 400 }
      );
    }

    const { data: tasks } = await supabase
      .from("tasks")
      .select("id, project_id, title")
      .in("id", [taskId, parsed.data.depends_on_task_id]);

    const mainTask = tasks?.find((t) => t.id === taskId);
    const blockerTask = tasks?.find(
      (t) => t.id === parsed.data.depends_on_task_id
    );

    if (!mainTask || !blockerTask || mainTask.project_id !== blockerTask.project_id) {
      return NextResponse.json(
        { error: "Both tasks must belong to the same project." },
        { status: 400 }
      );
    }

    const { data: dependency, error } = await supabase
      .from("task_dependencies")
      .insert({
        project_id: mainTask.project_id,
        task_id: mainTask.id,
        depends_on_task_id: blockerTask.id,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logProjectActivity({
      supabase,
      projectId: mainTask.project_id,
      actorId: user.id,
      entityType: "task",
      entityId: mainTask.id,
      action: "linked",
      summary: `Linked "${mainTask.title}" to wait on "${blockerTask.title}"`,
    });

    return NextResponse.json({ dependency }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add dependency." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const dependencyId = searchParams.get("dependencyId");
    if (!dependencyId) {
      return NextResponse.json(
        { error: "Missing dependencyId." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("task_dependencies")
      .delete()
      .eq("id", dependencyId)
      .eq("task_id", taskId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete dependency." },
      { status: 500 }
    );
  }
}
