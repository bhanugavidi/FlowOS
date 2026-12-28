"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Plus, X } from "lucide-react";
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
import type { ChatSummaryOutput } from "@/lib/ai/schemas";
import { Button } from "@/components/ui/Button";
import { ProjectWorkspaceTabs } from "./ProjectWorkspaceTabs";
import { ProjectChat, type ChatMember } from "./ProjectChat";
import { BriefToTasksModal } from "./BriefToTasksModal";
import type { AssigneeOption } from "./TaskModal";

interface ProjectDetailWorkspaceProps {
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

export function ProjectDetailWorkspace({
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
}: ProjectDetailWorkspaceProps) {
  const router = useRouter();
  const [briefModalOpen, setBriefModalOpen] = useState(false);

  const [summarizing, setSummarizing] = useState(false);
  const [summaryData, setSummaryData] = useState<ChatSummaryOutput | null>(
    null
  );
  const [editableItems, setEditableItems] = useState<string[]>([]);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [creatingFromSummary, setCreatingFromSummary] = useState(false);
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  async function handleSummarizeChat() {
    setSummaryError(null);
    setCreatedBanner(null);
    setSummarizing(true);
    try {
      const response = await fetch("/api/ai/summarize-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });

      const data = await response.json();
      if (!response.ok || !data.summary) {
        setSummaryError(data.error || "Could not summarize project chat.");
        return;
      }

      const result = data as ChatSummaryOutput;
      setSummaryData(result);
      setEditableItems(result.action_items);
    } catch {
      setSummaryError("Network error while summarizing chat.");
    } finally {
      setSummarizing(false);
    }
  }

  async function handleCreateActionTasks() {
    const cleanItems = editableItems.map((s) => s.trim()).filter(Boolean);
    if (cleanItems.length === 0) return;

    setCreatingFromSummary(true);
    setSummaryError(null);
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks: cleanItems.map((title) => ({
            project_id: projectId,
            title,
            description: "Created from Chat Summarizer",
            status: "todo",
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setSummaryError(data.error || "Could not create tasks from summary.");
        return;
      }

      setCreatedBanner(
        `Added ${cleanItems.length} task${cleanItems.length === 1 ? "" : "s"} to To do.`
      );
      setSummaryData(null);
      setEditableItems([]);
      router.refresh();
    } catch {
      setSummaryError("Network error while creating tasks.");
    } finally {
      setCreatingFromSummary(false);
    }
  }

  const aiActionSlot =
    summaryError || createdBanner || summaryData ? (
      <div className="space-y-2.5">
        {summaryError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2 rounded-[14px] border border-[#5e5a52] bg-[#2a2926] p-3 text-[12px] text-[#f4f1ea]"
          >
            <div className="flex items-start gap-1.5">
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7b97ff]"
                aria-hidden="true"
              />
              <span>{summaryError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSummaryError(null)}
              aria-label="Dismiss error"
              className="text-[#cfcabf] hover:text-[#ffffff] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {createdBanner && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-[14px] bg-[#2b50ff] p-3 text-[12px] font-medium text-[#ffffff]"
          >
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{createdBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setCreatedBanner(null)}
              aria-label="Dismiss notice"
              className="cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {summaryData && (
          <div className="rounded-[14px] bg-[#fffdf8] p-3.5 space-y-2.5 text-[12px] text-[#1a1a18]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1a1a18]">
                Chat Summary &amp; Action Items
              </span>
              <button
                type="button"
                onClick={() => setSummaryData(null)}
                aria-label="Close summary"
                className="text-[#5e5a52] hover:text-[#1a1a18] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-[#1a1a18] leading-relaxed">
              {summaryData.summary}
            </p>

            {summaryData.decisions.length > 0 && (
              <div>
                <p className="font-semibold text-[#5e5a52]">Decisions</p>
                <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[#1a1a18]">
                  {summaryData.decisions.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              </div>
            )}

            {editableItems.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-semibold text-[#5e5a52]">
                  Action items (edit before creating)
                </p>
                {editableItems.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      aria-label={`Action item ${idx + 1}`}
                      value={item}
                      onChange={(e) =>
                        setEditableItems((prev) =>
                          prev.map((val, i) =>
                            i === idx ? e.target.value : val
                          )
                        )
                      }
                      className="min-h-[36px] flex-1 rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-3 text-[12px] text-[#1a1a18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditableItems((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label={`Remove action item ${idx + 1}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5e5a52] hover:bg-[#ece8dd] hover:text-[#1a1a18] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}

                <Button
                  size="sm"
                  variant="blue"
                  fullWidth
                  loading={creatingFromSummary}
                  onClick={handleCreateActionTasks}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create tasks ({editableItems.filter((s) => s.trim()).length})
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    ) : null;

  const chatPanel = (
    <ProjectChat
      projectId={projectId}
      currentUserId={currentUserId}
      members={chatMembers}
      initialMessages={messages}
      canSummarize
      onSummarizeClick={handleSummarizeChat}
      summarizing={summarizing}
      aiActionSlot={aiActionSlot}
    />
  );

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 min-w-0">
          <ProjectWorkspaceTabs
            mode="provider"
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
            extraKanbanAction={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setBriefModalOpen(true)}
              >
                Brief to tasks
              </Button>
            }
          />
        </div>

        <aside aria-label="Project chat" className="min-w-0">
          {chatPanel}
        </aside>
      </div>

      <BriefToTasksModal
        open={briefModalOpen}
        onClose={() => setBriefModalOpen(false)}
        projectId={projectId}
      />
    </>
  );
}
