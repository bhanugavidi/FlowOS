import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { taskCommentSchema } from "@/lib/validations/schemas";
import { logProjectActivity } from "@/lib/data/activity";

/**
 * POST /api/tasks/[id]/comments — Allows any authorized project member (provider or client) to comment on a task.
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
    const parsed = taskCommentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid comment." },
        { status: 400 }
      );
    }

    const { data: task } = await supabase
      .from("tasks")
      .select("id, project_id, title")
      .eq("id", taskId)
      .single();

    if (!task) {
      return NextResponse.json(
        { error: "Task not found or access denied." },
        { status: 404 }
      );
    }

    const { data: comment, error } = await supabase
      .from("task_comments")
      .insert({
        project_id: task.project_id,
        task_id: task.id,
        author_id: user.id,
        body: parsed.data.body,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    await logProjectActivity({
      supabase,
      projectId: task.project_id,
      actorId: user.id,
      entityType: "task_comment",
      entityId: comment.id,
      action: "commented",
      summary: `Commented on "${task.title}"`,
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add task comment." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tasks/[id]/comments?commentId=... — Author deletes own comment.
 */
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get("commentId");
    if (!commentId) {
      return NextResponse.json(
        { error: "Missing commentId parameter." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("task_comments")
      .delete()
      .eq("id", commentId)
      .eq("author_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete comment." },
      { status: 500 }
    );
  }
}
