"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Plus, Search, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProjectChat, type ChatMember } from "@/components/projects/ProjectChat";
import type { ChatSummaryOutput } from "@/lib/ai/schemas";
import type { Message } from "@/lib/types/database";

export interface MessageThreadItem {
  projectId: string;
  projectName: string;
  members: ChatMember[];
  messages: Message[];
}

interface MessagesInboxClientProps {
  currentUserId: string;
  threads: MessageThreadItem[];
}

export function MessagesInboxClient({
  currentUserId,
  threads,
}: MessagesInboxClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>(
    threads[0]?.projectId || ""
  );

  const [summarizing, setSummarizing] = useState(false);
  const [summaryData, setSummaryData] = useState<ChatSummaryOutput | null>(
    null
  );
  const [editableItems, setEditableItems] = useState<string[]>([]);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [creatingTasks, setCreatingTasks] = useState(false);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => {
      if (t.projectName.toLowerCase().includes(q)) return true;
      return t.messages.some((m) => m.body.toLowerCase().includes(q));
    });
  }, [threads, search]);

  const activeThread =
    filteredThreads.find((t) => t.projectId === selectedId) ||
    filteredThreads[0] ||
    null;

  async function handleSummarize(projectId: string) {
    setSummaryError(null);
    setSummarizing(true);
    try {
      const response = await fetch("/api/ai/summarize-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const data = await response.json();
      if (!response.ok || !data.summary) {
        setSummaryError(data.error || "Could not summarize chat.");
        return;
      }
      const parsed = data as ChatSummaryOutput;
      setSummaryData(parsed);
      setEditableItems(parsed.action_items);
    } catch {
      setSummaryError("Network error while summarizing chat.");
    } finally {
      setSummarizing(false);
    }
  }

  async function handleCreateTasks(projectId: string) {
    const clean = editableItems.map((s) => s.trim()).filter(Boolean);
    if (clean.length === 0) return;
    setCreatingTasks(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks: clean.map((title) => ({
            project_id: projectId,
            title,
            description: "Created from Chat Summarizer",
            status: "todo",
          })),
        }),
      });
      if (res.ok) {
        setSummaryData(null);
        setEditableItems([]);
        router.refresh();
      }
    } finally {
      setCreatingTasks(false);
    }
  }

  return (
    <div className="flex flex-col gap-9">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-[48px] sm:text-[56px] font-normal leading-[1.05] text-[#1a1a18]">
            Messages
          </h1>
          <p className="mt-3.5 max-w-[520px] text-[17px] leading-[1.5] text-[#5e5a52]">
            Every client conversation, by project.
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
            placeholder="Search messages…"
            aria-label="Search messages"
            className="w-full rounded-full border border-[#d9d4c7] bg-[#fffdf8] py-3.5 pl-11 pr-5 text-[15px] text-[#1a1a18] placeholder:text-[#5e5a52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
          />
        </div>
      </div>

      {threads.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
          title="No project conversations yet"
          description="Create a project and invite a client to start chatting in real time."
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
          {/* Left: Threads list */}
          <Card padding="md" className="min-w-0 p-7">
            <h2 className="mb-3 font-serif text-[30px] font-normal text-[#1a1a18]">
              Threads
            </h2>
            {filteredThreads.length === 0 ? (
              <p className="text-[14px] text-[#5e5a52]">
                No matching conversations.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredThreads.map((thread) => {
                  const isSelected = activeThread?.projectId === thread.projectId;
                  const lastMsg = thread.messages[thread.messages.length - 1];
                  const memberMap = new Map(
                    thread.members.map((m) => [m.id, m.name])
                  );
                  const lastSender = lastMsg
                    ? lastMsg.sender_id === currentUserId
                      ? "You"
                      : memberMap.get(lastMsg.sender_id) || "Client"
                    : null;

                  return (
                    <button
                      key={thread.projectId}
                      type="button"
                      onClick={() => {
                        setSelectedId(thread.projectId);
                        setSummaryData(null);
                        setSummaryError(null);
                      }}
                      className={`w-full rounded-[16px] px-4 py-3.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] ${
                        isSelected
                          ? "bg-[#ece8dd]"
                          : "hover:bg-[#ece8dd]/60"
                      }`}
                    >
                      <div className="font-bold text-[15px] text-[#1a1a18]">
                        {thread.projectName}
                      </div>
                      <div className="mt-0.5 truncate text-[14px] text-[#5e5a52]">
                        {lastMsg
                          ? `${lastSender}: ${
                              lastMsg.body || lastMsg.file_name || "Attachment"
                            }`
                          : "No messages yet"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Right: Active Dark Project Chat */}
          <div className="lg:col-span-2 min-w-0">
            {activeThread && (
              <ProjectChat
                projectId={activeThread.projectId}
                currentUserId={currentUserId}
                members={activeThread.members}
                initialMessages={activeThread.messages}
                canSummarize
                onSummarizeClick={() =>
                  handleSummarize(activeThread.projectId)
                }
                summarizing={summarizing}
                aiActionSlot={
                  summaryError || summaryData ? (
                    <div className="space-y-2">
                      {summaryError && (
                        <div className="rounded-[14px] border border-[#5e5a52] bg-[#2a2926] p-3 text-[12px] text-[#f4f1ea]">
                          {summaryError}
                        </div>
                      )}
                      {summaryData && (
                        <div className="rounded-[14px] bg-[#fffdf8] p-3.5 space-y-2 text-[12px] text-[#1a1a18]">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">
                              Chat Summary &amp; Action Items
                            </span>
                            <button
                              type="button"
                              onClick={() => setSummaryData(null)}
                              aria-label="Close summary"
                              className="cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          <p>{summaryData.summary}</p>
                          {editableItems.length > 0 && (
                            <Button
                              size="sm"
                              variant="blue"
                              loading={creatingTasks}
                              onClick={() =>
                                handleCreateTasks(activeThread.projectId)
                              }
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              Create {editableItems.length} task
                              {editableItems.length === 1 ? "" : "s"}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : null
                }
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
