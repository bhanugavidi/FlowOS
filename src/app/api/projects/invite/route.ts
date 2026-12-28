import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { inviteClientSchema } from "@/lib/validations/schemas";

/**
 * POST /api/projects/invite — Links an existing client or stores invited_email on a project.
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
    const parsed = inviteClientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address." },
        { status: 400 }
      );
    }

    const { data: project } = await supabase
      .from("projects")
      .select("id, owner_id")
      .eq("id", parsed.data.projectId)
      .single();

    if (!project || project.owner_id !== user.id) {
      return NextResponse.json(
        { error: "Project not found or access denied." },
        { status: 404 }
      );
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    let clientId: string | null = null;

    try {
      const admin = createAdminClient();
      const { data: clientProfile } = await admin
        .from("profiles")
        .select("id, role")
        .eq("email", normalizedEmail)
        .maybeSingle();

      if (clientProfile) {
        if (clientProfile.role !== "client") {
          return NextResponse.json(
            {
              error:
                "That email belongs to a provider account. Please invite a client email.",
            },
            { status: 400 }
          );
        }
        clientId = clientProfile.id;
      }
    } catch {
      clientId = null;
    }

    const { data: updated, error } = await supabase
      .from("projects")
      .update({
        invited_email: normalizedEmail,
        client_id: clientId,
      })
      .eq("id", project.id)
      .select("id, client_id, invited_email")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      project: updated,
      linkedExistingAccount: Boolean(clientId),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to invite client." },
      { status: 500 }
    );
  }
}
