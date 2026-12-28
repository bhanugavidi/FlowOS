import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { milestoneSchema } from "@/lib/validations/schemas";
import { logProjectActivity } from "@/lib/data/activity";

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
    const parsed = milestoneSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid milestone." },
        { status: 400 }
      );
    }

    const { data: milestone, error } = await supabase
      .from("milestones")
      .insert(parsed.data)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    await logProjectActivity({
      supabase,
      projectId: milestone.project_id,
      actorId: user.id,
      entityType: "milestone",
      entityId: milestone.id,
      action: "created",
      summary: `Added milestone "${milestone.title}"`,
    });

    return NextResponse.json({ milestone }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create milestone." },
      { status: 500 }
    );
  }
}
