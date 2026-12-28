import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { invoiceSchema } from "@/lib/validations/schemas";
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
    const parsed = invoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid invoice." },
        { status: 400 }
      );
    }

    const { data: invoice, error } = await supabase
      .from("invoices")
      .insert({
        project_id: parsed.data.project_id,
        amount: parsed.data.amount,
        due_date: parsed.data.due_date || null,
        status: parsed.data.status,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    await logProjectActivity({
      supabase,
      projectId: invoice.project_id,
      actorId: user.id,
      entityType: "invoice",
      entityId: invoice.id,
      action: "created",
      summary: `Created invoice for $${Number(invoice.amount).toLocaleString()}`,
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create invoice." },
      { status: 500 }
    );
  }
}
