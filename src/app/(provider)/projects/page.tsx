import { getCurrentProfile } from "@/lib/supabase/auth";
import { getProviderProjectsList } from "@/lib/data/provider";
import { ProjectsListClient } from "@/components/projects/ProjectsListClient";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const { configured, profile } = await getCurrentProfile();

  const projects =
    configured && profile ? await getProviderProjectsList(profile.id) : [];

  return <ProjectsListClient projects={projects} />;
}
