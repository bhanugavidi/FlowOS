import { getCurrentProfile } from "@/lib/supabase/auth";
import { getProviderProjectsList } from "@/lib/data/provider";
import {
  ClientsListClient,
  type ClientDirectoryRow,
} from "@/components/clients/ClientsListClient";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const { configured, profile } = await getCurrentProfile();
  const projects =
    configured && profile ? await getProviderProjectsList(profile.id) : [];

  const clientMap = new Map<string, ClientDirectoryRow>();

  for (const project of projects) {
    const email = project.clientEmail;
    if (!email && !project.client_id) continue;
    const key = project.client_id || email!.toLowerCase();
    const existing = clientMap.get(key);
    if (existing) {
      existing.projects.push({ id: project.id, name: project.name });
    } else {
      clientMap.set(key, {
        key,
        name: project.client_id ? project.clientName : "Pending signup",
        email: email || "Unknown email",
        joined: Boolean(project.client_id),
        projects: [{ id: project.id, name: project.name }],
      });
    }
  }

  return <ClientsListClient clients={Array.from(clientMap.values())} />;
}
