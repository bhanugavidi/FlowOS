import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { buildBriefToTasksPrompt } from "@/lib/ai/prompts";
import { briefToTasksOutputSchema } from "@/lib/ai/schemas";
import { generateValidatedJson } from "@/lib/ai/client";

const requestSchema = z.object({
  projectId: z.string().uuid(),
  brief: z
    .string()
    .trim()
    .min(10, "Please paste a brief of at least 10 characters.")
    .max(8000, "Brief is too long (max 8,000 characters)."),
});

/**
 * POST /api/ai/brief-to-tasks — Turns a client brief into editable task drafts via Gemini.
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

    const body = await request.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid brief input." },
        { status: 400 }
      );
    }

    const { data: project } = await supabase
      .from("projects")
      .select("id, name, owner_id")
      .eq("id", parsed.data.projectId)
      .single();

    if (!project || project.owner_id !== user.id) {
      return NextResponse.json(
        { error: "Project not found or access denied." },
        { status: 404 }
      );
    }

    const prompt = buildBriefToTasksPrompt(parsed.data.brief, project.name);
    const result = await generateValidatedJson(
      prompt,
      briefToTasksOutputSchema
    );

    if (!result.data) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ tasks: result.data });
  } catch {
    return NextResponse.json(
      { error: "Failed to process client brief." },
      { status: 500 }
    );
  }
}
