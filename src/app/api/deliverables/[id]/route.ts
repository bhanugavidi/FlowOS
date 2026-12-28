import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logProjectActivity } from "@/lib/data/activity";

const updateDeliverableSchema = z.object({
  status: z.enum(["pending", "approved", "changes_requested"]),
  feedback: z.string().trim().max(1000).optional().nullable(),
});

/**
 * PATCH /api/deliverables/[id] — Client approves/requests changes, or provider resets to pending.
 * RLS + DB trigger enforce that clients can only set approved/changes_requested + feedback.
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
    const parsed = updateDeliverableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid deliverable review." },
        { status: 400 }
      );
    }

    if (
      parsed.data.status === "changes_requested" &&
      !parsed.data.feedback?.trim()
    ) {
      return NextResponse.json(
        { error: "Please include brief feedback describing the requested changes." },
        { status: 400 }
      );
    }

    const { data: deliverable, error } = await supabase
      .from("deliverables")
      .update({
        status: parsed.data.status,
        feedback: parsed.data.feedback?.trim() || null,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logProjectActivity({
      supabase,
      projectId: deliverable.project_id,
      actorId: user.id,
      entityType: "deliverable",
      entityId: deliverable.id,
      action: deliverable.status,
      summary:
        deliverable.status === "approved"
          ? `Approved deliverable "${deliverable.title}"`
          : deliverable.status === "changes_requested"
            ? `Requested changes on "${deliverable.title}"`
            : `Resubmitted "${deliverable.title}" for review`,
    });

    return NextResponse.json({ deliverable });
  } catch {
    return NextResponse.json(
      { error: "Failed to update deliverable." },
      { status: 500 }
    );
  }
}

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

    const { error } = await supabase.from("deliverables").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete deliverable." },
      { status: 500 }
    );
  }
}
