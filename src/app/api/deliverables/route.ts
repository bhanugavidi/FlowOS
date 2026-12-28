import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logProjectActivity } from "@/lib/data/activity";

const createDeliverableSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().trim().min(1, "Deliverable title is required.").max(180),
  file_url: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createDeliverableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid deliverable." },
        { status: 400 }
      );
    }

    const { data: deliverable, error } = await supabase
      .from("deliverables")
      .insert({
        project_id: parsed.data.project_id,
        title: parsed.data.title,
        file_url: parsed.data.file_url || null,
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    await logProjectActivity({
      supabase,
      projectId: deliverable.project_id,
      actorId: user.id,
      entityType: "deliverable",
      entityId: deliverable.id,
      action: "submitted",
      summary: `Submitted deliverable "${deliverable.title}" for approval`,
    });

    return NextResponse.json({ deliverable }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create deliverable." },
      { status: 500 }
    );
  }
}
