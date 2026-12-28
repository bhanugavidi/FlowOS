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
import type { EnrichedProject } from "@/lib/data/provider";
import type { ProjectStatus } from "@/lib/types/database";
import { formatShortDate, getProjectStatusMeta } from "@/lib/utils/format";

interface ProjectsListClientProps {
  projects: EnrichedProject[];
}

export function ProjectsListClient({ projects }: ProjectsListClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter !== "all" && project.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        project.name.toLowerCase().includes(q) ||
        project.clientName.toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter]);

  return (
    <div className="flex flex-col gap-9">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-[48px] sm:text-[56px] font-normal leading-[1.05] text-[#1a1a18]">
            Projects
          </h1>
          <p className="mt-3.5 max-w-[520px] text-[17px] leading-[1.5] text-[#5e5a52]">
            Client deliverables, kanban tasks and timelines.
          </p>
        </div>

        <div className="relative min-w-[260px]">
          <Search
            className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5e5a52]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects…"
            aria-label="Filter projects"
            className="w-full rounded-full border border-[#d9d4c7] bg-[#fffdf8] py-3.5 pl-11 pr-5 text-[15px] text-[#1a1a18] placeholder:text-[#5e5a52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
          />
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2.5">
        {(
          [
            { value: "all", label: "All" },
            { value: "on_track", label: "On track" },
            { value: "at_risk", label: "At risk" },
            { value: "completed", label: "Completed" },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`min-h-[42px] rounded-full border-[1.5px] border-[#1a1a18] px-5 py-2 text-[15px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] ${
                active
                  ? "bg-[#1a1a18] text-[#f4f1ea]"
                  : "bg-[#fffdf8] text-[#1a1a18] hover:bg-[#ece8dd]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
          title="No projects created"
          description="Start your first project to organize tasks, chat, deliverables, and invoices."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const meta = getProjectStatusMeta(project.status);
            return (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="block rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
              >
                <Card
                  padding="md"
                  className="h-full min-w-0 p-7 transition-colors hover:border-[#1a1a18]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] text-[#1a1a18]">
                      {project.name}
                    </h2>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>

                  <p className="mt-1.5 mb-6 text-[15px] text-[#5e5a52]">
                    Client: {project.clientName}
                  </p>

                  <ProgressBar
                    value={project.progress}
                    label={`${project.name} progress`}
                  />

                  <div className="mt-2.5 flex items-center justify-between text-[14px] text-[#5e5a52]">
                    <span>
                      {project.doneTasks}/{project.totalTasks} tasks done
                    </span>
                    <span>Due {formatShortDate(project.due_date)}</span>
                  </div>
                </Card>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex min-h-[170px] items-center justify-center rounded-[20px] border-[1.5px] border-dashed border-[#1a1a18] p-7 text-[18px] text-[#5e5a52] transition-colors hover:bg-[#fffdf8] hover:text-[#1a1a18] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
          >
            + New project
          </button>
        </div>
      )}

      <NewProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(id) => router.push(`/projects/${id}`)}
      />
    </div>
  );
}
