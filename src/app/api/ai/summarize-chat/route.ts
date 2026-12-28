import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { buildChatSummarizerPrompt } from "@/lib/ai/prompts";
import { chatSummaryOutputSchema } from "@/lib/ai/schemas";
import { generateValidatedJson } from "@/lib/ai/client";

const requestSchema = z.object({
  projectId: z.string().uuid(),
});

/**
 * POST /api/ai/summarize-chat — Summarizes recent project chat into decisions & action items.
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
        { error: "Invalid project ID." },
        { status: 400 }
      );
    }

    const { data: project } = await supabase
      .from("projects")
      .select("id, name, owner_id, client_id")
      .eq("id", parsed.data.projectId)
      .single();

    if (!project || project.owner_id !== user.id) {
      return NextResponse.json(
        { error: "Project not found or access denied." },
        { status: 404 }
      );
    }

    const { data: recentMessages } = await supabase
      .from("messages")
      .select("sender_id, body, file_name, created_at")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false })
      .limit(40);

    if (!recentMessages || recentMessages.length === 0) {
      return NextResponse.json(
        { error: "There are no chat messages to summarize yet." },
        { status: 400 }
      );
    }

    const memberIds = Array.from(
      new Set(recentMessages.map((m) => m.sender_id))
    );
    const { data: memberProfiles } = await supabase
      .from("profiles")
      .select("id, name, role")
      .in("id", memberIds);

    const memberMap = new Map(
      (memberProfiles || []).map((p) => [p.id, `${p.name} (${p.role})`])
    );

    const transcript = [...recentMessages]
      .reverse()
      .map((m) => {
        const who = memberMap.get(m.sender_id) || "Member";
        const content = m.body
          ? m.body
          : `[Shared file: ${m.file_name || "Attachment"}]`;
        return `${who}: ${content}`;
      })
      .join("\n");

    const prompt = buildChatSummarizerPrompt(transcript, project.name);
    const result = await generateValidatedJson(
      prompt,
      chatSummaryOutputSchema
    );

    if (!result.data) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result.data);
  } catch {
    return NextResponse.json(
      { error: "Failed to summarize chat." },
      { status: 500 }
    );
  }
}
