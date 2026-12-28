"use client";

import { useMemo, useState } from "react";
import { FolderOpen } from "lucide-react";
import type {
  ActivityLog,
  Deliverable,
  Invoice,
  Message,
  Milestone,
  Task,
  TaskAttachment,
  TaskComment,
  TaskDependency,
} from "@/lib/types/database";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProjectOverviewTab } from "./ProjectOverviewTab";
import { KanbanBoard } from "./KanbanBoard";
import { ProjectTimelineTab } from "./ProjectTimelineTab";
import { ProjectChat, type ChatMember } from "./ProjectChat";
import { MilestonesSection } from "./MilestonesSection";
import { DeliverablesSection } from "./DeliverablesSection";
import { InvoicesSection } from "./InvoicesSection";
import { DeliverableApprovalCard } from "@/components/portal/DeliverableApprovalCard";
import type { AssigneeOption } from "./TaskModal";
import {
  formatCurrency,
  formatShortDate,
  getInvoiceStatusMeta,
  getMilestoneStatusMeta,
} from "@/lib/utils/format";

export type WorkspaceTabId =
  | "overview"
  | "tasks"
  | "timeline"
  | "files"
  | "discussions"
  | "deliverables"
  | "milestones"
  | "invoices";

interface ProjectWorkspaceTabsProps {
  mode: "provider" | "client";
  projectId: string;
  projectName: string;
  dueDate: string | null;
  currentUserId: string;
  tasks: Task[];
  dependencies: TaskDependency[];
  comments: TaskComment[];
  attachments: TaskAttachment[];
  activityLogs: ActivityLog[];
  milestones: Milestone[];
  deliverables: Deliverable[];
  invoices: Invoice[];
  messages: Message[];
  assignees: AssigneeOption[];
  chatMembers: ChatMember[];
  extraKanbanAction?: React.ReactNode;
  discussionsSlot?: React.ReactNode;
}

export function ProjectWorkspaceTabs({
  mode,
  projectId,
  projectName,
  dueDate,
  currentUserId,
  tasks,
  dependencies,
  comments,
  attachments,
  activityLogs,
  milestones,
  deliverables,
  invoices,
  messages,
  assignees,
  chatMembers,
  extraKanbanAction,
  discussionsSlot,
}: ProjectWorkspaceTabsProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>("overview");
  const isClient = mode === "client";

  const memberNames = useMemo(
    () => new Map(assignees.map((a) => [a.id, a.name])),
    [assignees]
  );

  const tabs: { id: WorkspaceTabId; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "tasks", label: "Tasks", count: tasks.length },
    { id: "timeline", label: "Timeline" },
    { id: "files", label: "Files" },
    { id: "discussions", label: "Discussions", count: messages.length },
    { id: "deliverables", label: "Deliverables", count: deliverables.length },
    { id: "milestones", label: "Milestones", count: milestones.length },
    { id: "invoices", label: "Invoices", count: invoices.length },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div
        role="tablist"
        aria-label="Project workspace sections"
        className="flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[1.5px] border-[#1a1a18] px-4 py-1.5 text-[14px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] ${
                selected
                  ? "bg-[#1a1a18] text-[#f4f1ea]"
                  : "bg-[#fffdf8] text-[#1a1a18] hover:bg-[#ece8dd]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="opacity-75">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === "overview" && (
        <ProjectOverviewTab
          mode={mode}
          projectName={projectName}
          dueDate={dueDate}
          tasks={tasks}
          milestones={milestones}
          deliverables={deliverables}
          invoices={invoices}
          activityLogs={activityLogs}
          memberNames={memberNames}
          onNavigateTab={(t) => setActiveTab(t)}
        />
      )}

      {activeTab === "tasks" && (
        <KanbanBoard
          projectId={projectId}
          currentUserId={currentUserId}
          initialTasks={tasks}
          initialDependencies={dependencies}
          initialComments={comments}
          initialAttachments={attachments}
          assignees={assignees}
          readOnly={isClient}
          extraHeaderAction={extraKanbanAction}
        />
      )}

      {activeTab === "timeline" && (
        <ProjectTimelineTab
          tasks={tasks}
          milestones={milestones}
          dependencies={dependencies}
          onSelectTask={() => setActiveTab("tasks")}
        />
      )}

      {activeTab === "files" && (
        <EmptyState
          icon={<FolderOpen className="h-5 w-5" aria-hidden="true" />}
          title="Shared Files Workspace (Phase 2)"
          description="Project folders, version history, document descriptions, and inline file previews will appear here in Phase 2."
        />
      )}

      {activeTab === "discussions" &&
        (discussionsSlot || (
          <ProjectChat
            projectId={projectId}
            currentUserId={currentUserId}
            members={chatMembers}
            initialMessages={messages}
          />
        ))}

      {activeTab === "deliverables" &&
        (isClient ? (
          <DeliverableApprovalCard initialDeliverables={deliverables} />
        ) : (
          <DeliverablesSection
            projectId={projectId}
            initialDeliverables={deliverables}
          />
        ))}

      {activeTab === "milestones" &&
        (isClient ? (
          <Card padding="md" className="p-7 space-y-4">
            <h2 className="font-serif text-[30px] font-normal leading-tight text-[#1a1a18]">
              Milestones
            </h2>
            {milestones.length === 0 ? (
              <p className="text-[14px] text-[#5e5a52]">
                No milestones added yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#e0dbcf]">
                {milestones.map((m) => {
                  const meta = getMilestoneStatusMeta(m.status);
                  return (
                    <li
                      key={m.id}
                      className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="text-[15px] font-medium text-[#1a1a18]">
                        {m.title}
                      </span>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        ) : (
          <MilestonesSection
            projectId={projectId}
            initialMilestones={milestones}
          />
        ))}

      {activeTab === "invoices" &&
        (isClient ? (
          <Card padding="md" className="p-7 space-y-4">
            <h2 className="font-serif text-[30px] font-normal leading-tight text-[#1a1a18]">
              Invoices
            </h2>
            {invoices.length === 0 ? (
              <p className="text-[14px] text-[#5e5a52]">
                No invoices issued for this project yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#e0dbcf]">
                {invoices.map((inv) => {
                  const meta = getInvoiceStatusMeta(inv.status);
                  return (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-[16px] font-semibold text-[#1a1a18]">
                          {formatCurrency(Number(inv.amount))}
                        </p>
                        <p className="text-[13px] text-[#5e5a52]">
                          Due {formatShortDate(inv.due_date)}
                        </p>
                      </div>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        ) : (
          <InvoicesSection projectId={projectId} initialInvoices={invoices} />
        ))}
    </div>
  );
}
