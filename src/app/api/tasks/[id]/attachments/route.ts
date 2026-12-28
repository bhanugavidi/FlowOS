import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { taskAttachmentSchema } from "@/lib/validations/schemas";
import { logProjectActivity } from "@/lib/data/activity";

/**
 * POST /api/tasks/[id]/attachments — Records metadata for an uploaded task attachment.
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
    const parsed = taskAttachmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid attachment." },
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

    // Ensure storage path belongs to this project
    if (!parsed.data.file_path.startsWith(`${task.project_id}/`)) {
      return NextResponse.json(
        { error: "Invalid attachment storage path." },
        { status: 400 }
      );
    }

    const { data: attachment, error } = await supabase
      .from("task_attachments")
      .insert({
        project_id: task.project_id,
        task_id: task.id,
        uploader_id: user.id,
        file_path: parsed.data.file_path,
        file_name: parsed.data.file_name,
        mime_type: parsed.data.mime_type || null,
        size_bytes: parsed.data.size_bytes ?? null,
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
      entityType: "task_attachment",
      entityId: attachment.id,
      action: "attached",
      summary: `Attached "${attachment.file_name}" to "${task.title}"`,
    });

    return NextResponse.json({ attachment }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save attachment." },
      { status: 500 }
    );
  }
}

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
    const attachmentId = searchParams.get("attachmentId");
    if (!attachmentId) {
      return NextResponse.json(
        { error: "Missing attachmentId." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("task_attachments")
      .delete()
      .eq("id", attachmentId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete attachment." },
      { status: 500 }
    );
  }
}
