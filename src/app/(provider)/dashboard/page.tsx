import { getCurrentProfile } from "@/lib/supabase/auth";
import { getProviderDashboardData } from "@/lib/data/provider";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getGreeting } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { configured, profile } = await getCurrentProfile();
  const greeting = getGreeting();

  const data =
    configured && profile
      ? await getProviderDashboardData(profile.id)
      : {
          projects: [],
          stats: {
            activeProjects: 0,
            tasksDueThisWeek: 0,
            awaitingApproval: 0,
            outstandingInvoices: 0,
          },
          insights: [
            {
              id: "setup-needed",
              text: "Configure Supabase in .env.local to load live projects, tasks, approvals, and invoices.",
            },
          ],
          recentActivity: [],
        };

  return (
    <DashboardClient
      userName={profile?.name || "Alex"}
      greeting={greeting}
      data={data}
    />
  );
}
