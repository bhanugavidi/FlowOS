import { Receipt } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  InvoicesTrackerClient,
  type EnrichedInvoice,
} from "@/components/invoices/InvoicesTrackerClient";
import type { Invoice, Project } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function InvoicesPage() {
  const { configured, profile } = await getCurrentProfile();

  if (!configured || !profile) {
    return (
      <EmptyState
        icon={<Receipt className="h-5 w-5" aria-hidden="true" />}
        title="Invoices unavailable"
        description="Configure Supabase in .env.local to manage invoices."
      />
    );
  }

  const supabase = await createClient();
  const { data: rawProjects } = await supabase
    .from("projects")
    .select("id, name, client_id, invited_email")
    .eq("owner_id", profile.id)
    .order("created_at", { ascending: false });

  const projects = (rawProjects || []) as Pick<
    Project,
    "id" | "name" | "client_id" | "invited_email"
  >[];

  const clientIds = Array.from(
    new Set(projects.map((p) => p.client_id).filter(Boolean))
  ) as string[];

  const [invoicesRes, clientsRes] = await Promise.all([
    projects.length > 0
      ? supabase
          .from("invoices")
          .select("*")
          .in(
            "project_id",
            projects.map((p) => p.id)
          )
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    clientIds.length > 0
      ? supabase.from("profiles").select("id, name").in("id", clientIds)
      : Promise.resolve({ data: [] }),
  ]);

  const clientMap = new Map((clientsRes.data || []).map((c) => [c.id, c.name]));

  const enrichedProjects = projects.map((p) => ({
    id: p.id,
    name: p.name,
    clientName:
      (p.client_id && clientMap.get(p.client_id)) ||
      p.invited_email ||
      "Unassigned",
  }));

  const projectMap = new Map(enrichedProjects.map((p) => [p.id, p]));

  const invoices: EnrichedInvoice[] = ((invoicesRes.data || []) as Invoice[]).map(
    (inv) => {
      const proj = projectMap.get(inv.project_id);
      return {
        ...inv,
        projectName: proj?.name || "Project",
        clientName: proj?.clientName || "Unassigned",
      };
    }
  );

  return (
    <InvoicesTrackerClient
      initialInvoices={invoices}
      projects={enrichedProjects}
    />
  );
}
