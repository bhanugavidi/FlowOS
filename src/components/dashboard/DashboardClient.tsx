"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderKanban, Plus, Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewProjectModal } from "@/components/projects/NewProjectModal";
import type { ProviderDashboardData } from "@/lib/data/provider";
import {
  formatCurrency,
  formatRelativeTime,
  formatShortDate,
  getProjectStatusMeta,
} from "@/lib/utils/format";

interface DashboardClientProps {
  userName: string;
  greeting: string;
  data: ProviderDashboardData;
}

export function DashboardClient({
  userName,
  greeting,
  data,
}: DashboardClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  const firstName = userName.split(" ")[0] || userName;

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data.projects;
    return data.projects.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.clientName.toLowerCase().includes(query)
    );
  }, [data.projects, search]);

  const primaryInsight = data.insights[0];

  return (
    <div className="flex flex-col gap-10">
      {/* Editorial Hero Header */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-[48px] sm:text-[64px] font-normal leading-[0.98] tracking-[-1px] text-[#1a1a18]">
            {greeting},
            <br />
            <i>{firstName}.</i>
          </h1>
          <p className="mt-4 max-w-[460px] text-[17px] leading-[1.5] text-[#5e5a52]">
            Client progress, pending approvals and the deadlines coming up, in
            one place.
          </p>
        </div>

        <div className="relative min-w-[260px] sm:min-w-[290px]">
          <Search
            className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5e5a52]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or clients"
            aria-label="Search projects or clients"
            className="w-full rounded-full border border-[#d9d4c7] bg-[#fffdf8] py-3.5 pl-11 pr-5 text-[15px] text-[#1a1a18] placeholder:text-[#5e5a52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
          />
        </div>
      </div>

      {/* 4 Stat Cards: Blue, Plain, Plain, Black */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          variant="blue"
          padding="sm"
          className="flex min-h-[150px] flex-col justify-between p-6"
        >
          <span className="text-[15px]">Active projects</span>
          <span className="font-serif text-[56px] leading-[1.05]">
            {data.stats.activeProjects}
          </span>
        </Card>

        <Card
          padding="sm"
          className="flex min-h-[150px] flex-col justify-between p-6"
        >
          <span className="text-[15px] text-[#1a1a18]">
            Tasks due this week
          </span>
          <span className="font-serif text-[56px] leading-none text-[#1a1a18]">
            {data.stats.tasksDueThisWeek}
          </span>
        </Card>

        <Card
          padding="sm"
          className="flex min-h-[150px] flex-col justify-between p-6"
        >
          <span className="text-[15px] text-[#1a1a18]">Awaiting approval</span>
          <span className="font-serif text-[72px] leading-none text-[#1a1a18]">
            {data.stats.awaitingApproval}
          </span>
        </Card>

        <Card
          variant="dark"
          padding="sm"
          className="flex min-h-[150px] flex-col justify-between p-6"
        >
          <span className="text-[15px] text-[#f4f1ea]">
            Outstanding invoices
          </span>
          <span className="font-serif text-[72px] leading-none text-[#f4f1ea]">
            {formatCurrency(data.stats.outstandingInvoices)}
          </span>
        </Card>
      </div>

      {/* Main 2-column content: Active projects left (2 cols), Dark insight + Activity right (1 col) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card padding="lg" className="lg:col-span-2 min-w-0">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-[36px] sm:text-[40px] font-normal leading-tight text-[#1a1a18]">
              Active projects
            </h2>
            <Link
              href="/projects"
              className="text-[15px] text-[#1a1a18] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded"
            >
              View all &#8599;
            </Link>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
                title={search ? "No matching projects" : "No projects yet"}
                description={
                  search
                    ? "Try a different project name or client."
                    : "Create your first client project to track tasks, approvals, and invoices."
                }
                action={
                  !search ? (
                    <Button onClick={() => setNewProjectOpen(true)}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      New project
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <div className="mt-6 divide-y divide-[#e0dbcf]">
              {filteredProjects.map((project, idx) => {
                const statusMeta = getProjectStatusMeta(project.status);
                const nextTasks = project.nextTasks || [];
                return (
                  <div
                    key={project.id}
                    className={idx === 0 ? "pb-6" : "py-6"}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Link
                        href={`/projects/${project.id}`}
                        className="text-[26px] sm:text-[28px] font-bold tracking-[-0.02em] text-[#1a1a18] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded"
                      >
                        {project.name}
                      </Link>
                      <Badge variant={statusMeta.variant}>
                        {statusMeta.label}
                      </Badge>
                    </div>

                    <p className="mt-1.5 mb-5 text-[15px] text-[#5e5a52]">
                      {project.clientName} &middot; Due{" "}
                      {formatShortDate(project.due_date)}
                    </p>

                    <ProgressBar
                      value={project.progress}
                      label={`${project.name} progress`}
                    />

                    <p className="mt-2.5 text-[14px] text-[#5e5a52]">
                      {project.doneTasks} of {project.totalTasks} tasks
                      completed
                    </p>

                    {idx === 0 && nextTasks.length > 0 && (
                      <div className="mt-6">
                        <div className="mb-1.5 text-[14px] text-[#5e5a52]">
                          To do next
                        </div>
                        {nextTasks.map((t) => (
                          <Link
                            key={t.id}
                            href={`/projects/${project.id}`}
                            className="flex items-center justify-between gap-3 border-t border-[#e0dbcf] py-3.5 hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
                          >
                            <span className="text-[16px] font-medium text-[#1a1a18]">
                              {t.title}
                            </span>
                            {t.estimate_hours !== null &&
                              t.estimate_hours !== undefined && (
                                <span className="whitespace-nowrap rounded-full bg-[#ece8dd] px-3 py-1 text-[13px] text-[#1a1a18]">
                                  {t.estimate_hours}h
                                </span>
                              )}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right rail: Solid Black insight block + clean Recent activity list */}
        <div className="flex min-w-0 flex-col gap-5">
          {primaryInsight && (
            <Card
              variant="dark"
              padding="md"
              className="flex flex-col gap-5 p-7"
            >
              <span className="font-serif text-[30px] leading-[1.1] text-[#f4f1ea]">
                {primaryInsight.text}
              </span>

              {primaryInsight.projectId ? (
                <Link
                  href={`/projects/${primaryInsight.projectId}`}
                  className="self-start rounded-full bg-[#2b50ff] px-5 py-3 text-[15px] font-medium text-[#ffffff] hover:bg-[#1f42e8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7b97ff]"
                >
                  {primaryInsight.actionLabel || "Open project"} &#8599;
                </Link>
              ) : (
                <Link
                  href="/projects"
                  className="self-start rounded-full bg-[#2b50ff] px-5 py-3 text-[15px] font-medium text-[#ffffff] hover:bg-[#1f42e8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7b97ff]"
                >
                  Open projects &#8599;
                </Link>
              )}
            </Card>
          )}

          <div className="px-1 py-2">
            <h2 className="mb-3 font-serif text-[32px] font-normal text-[#1a1a18]">
              Recent activity
            </h2>
            {data.recentActivity.length === 0 ? (
              <p className="text-[14px] text-[#5e5a52]">
                Activity from tasks, messages, deliverables, and invoices will
                appear here.
              </p>
            ) : (
              <div>
                {data.recentActivity.map((item) => (
                  <Link
                    key={item.id}
                    href={`/projects/${item.projectId}`}
                    className="flex items-center justify-between gap-3 border-t border-[#e0dbcf] py-3.5 hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
                  >
                    <span className="truncate text-[15px] text-[#1a1a18]">
                      {item.title}
                    </span>
                    <time
                      dateTime={item.createdAt}
                      suppressHydrationWarning
                      className="whitespace-nowrap text-[13px] text-[#5e5a52]"
                    >
                      {formatRelativeTime(item.createdAt)}
                    </time>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <NewProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onCreated={(projectId) => router.push(`/projects/${projectId}`)}
      />
    </div>
  );
}
