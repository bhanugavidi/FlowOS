import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createProjectSchema } from "@/lib/validations/schemas";

/**
 * Resolves a client email to an existing client profile ID if one exists.
 */
async function lookupClientByEmail(email: string): Promise<{
  clientId: string | null;
  conflictMessage?: string;
}> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return { clientId: null };

  try {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id, role")
      .eq("email", normalized)
      .maybeSingle();

    if (!profile) {
      return { clientId: null };
    }

    if (profile.role !== "client") {
      return {
        clientId: null,
        conflictMessage:
          "That email belongs to a provider account. Please invite a client email.",
      };
    }

    return { clientId: profile.id };
  } catch {
    return { clientId: null };
  }
}

/**
 * POST /api/projects — Creates a project owned by the authenticated provider.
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

    const { data: existingProfile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      if (profileError.message.includes("schema cache") || profileError.code === "42P01") {
        return NextResponse.json(
          {
            error:
              "Database tables are not created yet. Run supabase/migrations/0001_initial_schema.sql in your Supabase SQL Editor.",
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { error: profileError.message },
        { status: 500 }
      );
    }

    let role = existingProfile?.role;

    // Self-heal if the user signed up before the SQL migration trigger existed
    if (!existingProfile) {
      const metaRole =
        user.user_metadata?.role === "provider" ? "provider" : "client";
      try {
        const admin = createAdminClient();
        await admin.from("profiles").upsert({
          id: user.id,
          name:
            (user.user_metadata?.name as string) ||
            user.email?.split("@")[0] ||
            "User",
          email: (user.email || "").toLowerCase(),
          role: metaRole,
        });
        role = metaRole;
      } catch {
        role = metaRole;
      }
    }

    if (role !== "provider") {
      return NextResponse.json(
        { error: "Only providers can create projects." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid project data." },
        { status: 400 }
      );
    }

    const invitedEmail = parsed.data.clientEmail
      ? parsed.data.clientEmail.trim().toLowerCase()
      : null;

    let clientId: string | null = null;
    if (invitedEmail) {
      const lookup = await lookupClientByEmail(invitedEmail);
      if (lookup.conflictMessage) {
        return NextResponse.json(
          { error: lookup.conflictMessage },
          { status: 400 }
        );
      }
      clientId = lookup.clientId;
    }

    const { data: project, error } = await supabase
      .from("projects")
      .insert({
        name: parsed.data.name,
        owner_id: user.id,
        client_id: clientId,
        invited_email: invitedEmail,
        status: parsed.data.status,
        due_date: parsed.data.dueDate || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ project }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create project." },
      { status: 500 }
    );
  }
}
