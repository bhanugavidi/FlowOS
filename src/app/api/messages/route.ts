import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { messageSchema } from "@/lib/validations/schemas";

const projectIdQuerySchema = z.string().uuid("Invalid project ID.");

/**
 * GET /api/messages?projectId=... — Returns messages for an authorized project.
 * Used as a resilient sync fallback when Realtime WebSockets are unavailable.
 */
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const parsedProjectId = projectIdQuerySchema.safeParse(
      searchParams.get("projectId")
    );
    if (!parsedProjectId.success) {
      return NextResponse.json(
        { error: "A valid projectId query parameter is required." },
        { status: 400 }
      );
    }

    const projectId = parsedProjectId.data;

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id")
      .eq("id", projectId)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const { data: messages, error } = await supabase
      .from("messages")
      .select("id, project_id, sender_id, body, file_url, file_name, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    return NextResponse.json({ messages: messages || [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to load messages." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/messages — Validates and inserts a chat message (with optional file attachment).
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
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message." },
        { status: 400 }
      );
    }

    if (!parsed.data.body && !parsed.data.file_url) {
      return NextResponse.json(
        { error: "Enter a message or attach a file." },
        { status: 400 }
      );
    }

    const { data: message, error } = await supabase
      .from("messages")
      .insert({
        project_id: parsed.data.project_id,
        sender_id: user.id,
        body: parsed.data.body || "",
        file_url: parsed.data.file_url || null,
        file_name: parsed.data.file_name || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to send message." },
      { status: 500 }
    );
  }
}
