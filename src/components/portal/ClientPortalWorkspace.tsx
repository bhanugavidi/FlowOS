"use client";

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
import { ProjectWorkspaceTabs } from "@/components/projects/ProjectWorkspaceTabs";
import { ProjectChat, type ChatMember } from "@/components/projects/ProjectChat";
import type { AssigneeOption } from "@/components/projects/TaskModal";

interface ClientPortalWorkspaceProps {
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
}

export function ClientPortalWorkspace({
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
}: ClientPortalWorkspaceProps) {
  const chatPanel = (
    <ProjectChat
      projectId={projectId}
      currentUserId={currentUserId}
      members={chatMembers}
      initialMessages={messages}
    />
  );

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 min-w-0">
        <ProjectWorkspaceTabs
          mode="client"
          projectId={projectId}
          projectName={projectName}
          dueDate={dueDate}
          currentUserId={currentUserId}
          tasks={tasks}
          dependencies={dependencies}
          comments={comments}
          attachments={attachments}
          activityLogs={activityLogs}
          milestones={milestones}
          deliverables={deliverables}
          invoices={invoices}
          messages={messages}
          assignees={assignees}
          chatMembers={chatMembers}
          discussionsSlot={chatPanel}
        />
      </div>

      <aside aria-label="Project chat" className="min-w-0">
        {chatPanel}
      </aside>
    </div>
  );
}
