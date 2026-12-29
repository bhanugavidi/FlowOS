"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  FileText,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/types/database";
import { formatRelativeTime } from "@/lib/utils/format";

export interface ChatMember {
  id: string;
  name: string;
  role: "provider" | "client";
}

interface ProjectChatProps {
  projectId: string;
  currentUserId: string;
  members: ChatMember[];
  initialMessages: Message[];
  canSummarize?: boolean;
  onSummarizeClick?: () => void;
  summarizing?: boolean;
  aiActionSlot?: React.ReactNode;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const FALLBACK_POLL_MS = 4000;

function mergeMessages(prev: Message[], incoming: Message[]): Message[] {
  if (incoming.length === 0) return prev;
  const seen = new Set(prev.map((m) => m.id));
  const additions = incoming.filter((m) => !seen.has(m.id));
  if (additions.length === 0) return prev;
  return [...prev, ...additions].sort((a, b) =>
    a.created_at.localeCompare(b.created_at)
  );
}

/**
 * Solid black Project Chat card matching flowos-design/project-detail.html & messages.html.
 */
export function ProjectChat({
  projectId,
  currentUserId,
  members,
  initialMessages,
  canSummarize = false,
  onSummarizeClick,
  summarizing = false,
  aiActionSlot,
}: ProjectChatProps) {
  const channelInstanceId = useId();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [prevProjectId, setPrevProjectId] = useState(projectId);
  const [prevInitialRef, setPrevInitialRef] = useState(initialMessages);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  if (prevProjectId !== projectId) {
    setPrevProjectId(projectId);
    setPrevInitialRef(initialMessages);
    setMessages(initialMessages);
    setRealtimeConnected(false);
  } else if (prevInitialRef !== initialMessages) {
    setPrevInitialRef(initialMessages);
    setMessages((prev) => mergeMessages(prev, initialMessages));
  }
  const [body, setBody] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  useEffect(() => {
    const supabase = createClient();
    const channelName = `project-chat-${projectId}-${channelInstanceId}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `project_id=eq.${projectId}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => mergeMessages(prev, [incoming]));
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setRealtimeConnected(true);
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          setRealtimeConnected(false);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [projectId, channelInstanceId]);

  useEffect(() => {
    if (realtimeConnected) return;

    let cancelled = false;

    async function syncMessages() {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      try {
        const res = await fetch(
          `/api/messages?projectId=${encodeURIComponent(projectId)}`,
          { cache: "no-store" }
        );
        if (!res.ok || cancelled) return;
        const payload = await res.json();
        if (!cancelled && Array.isArray(payload.messages)) {
          setMessages((prev) =>
            mergeMessages(prev, payload.messages as Message[])
          );
        }
      } catch {
        // Ignore transient network errors; next poll will retry.
      }
    }

    const timer = window.setInterval(syncMessages, FALLBACK_POLL_MS);
    window.addEventListener("focus", syncMessages);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", syncMessages);
    };
  }, [projectId, realtimeConnected]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleOpenAttachment(msg: Message) {
    if (!msg.file_url) return;
    setError(null);
    setOpeningFileId(msg.id);
    try {
      if (msg.file_url.startsWith("http")) {
        window.open(msg.file_url, "_blank", "noopener,noreferrer");
        return;
      }

      const supabase = createClient();
      const { data, error: signErr } = await supabase.storage
        .from("chat-attachments")
        .createSignedUrl(msg.file_url, 3600);

      if (signErr || !data?.signedUrl) {
        setError("Could not open attachment.");
        return;
      }

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } finally {
      setOpeningFileId(null);
    }
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!body.trim() && !pendingFile) {
      return;
    }

    setSending(true);
    try {
      let filePath: string | null = null;
      let fileName: string | null = null;

      if (pendingFile) {
        if (pendingFile.size > MAX_FILE_BYTES) {
          setError("File size must be under 10 MB.");
          setSending(false);
          return;
        }

        const safeName = pendingFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const storagePath = `${projectId}/${Date.now()}-${safeName}`;
        const supabase = createClient();

        const { error: uploadError } = await supabase.storage
          .from("chat-attachments")
          .upload(storagePath, pendingFile, { upsert: false });

        if (uploadError) {
          setError(`Upload failed: ${uploadError.message}`);
          setSending(false);
          return;
        }

        filePath = storagePath;
        fileName = pendingFile.name;
      }

      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          body: body.trim(),
          file_url: filePath,
          file_name: fileName,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.message) {
        setError(payload.error || "Could not send message.");
        return;
      }

      const created = payload.message as Message;
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created]
      );
      setBody("");
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Card
      variant="dark"
      padding="md"
      className="flex h-[560px] flex-col gap-4 p-7"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="font-serif text-[30px] font-normal leading-tight text-[#f4f1ea]">
            Project chat
          </h2>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3a3833] px-2.5 py-0.5 text-[11px] text-[#cfcabf]"
            title={
              realtimeConnected
                ? "Connected via Supabase Realtime"
                : "Syncing via secure HTTP polling"
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                realtimeConnected ? "bg-emerald-400" : "bg-amber-400"
              }`}
              aria-hidden="true"
            />
            {realtimeConnected ? "Live" : "Sync"}
          </span>
        </div>

        {canSummarize && (
          <button
            type="button"
            onClick={onSummarizeClick}
            disabled={summarizing || messages.length === 0}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#2b50ff] px-[18px] py-2 text-[14px] font-medium text-[#ffffff] hover:bg-[#1f42e8] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7b97ff] whitespace-nowrap"
          >
            {summarizing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Summarizing…
              </>
            ) : (
              <>Summarize &#8599;</>
            )}
          </button>
        )}
      </div>

      {/* Optional AI action items slot */}
      {aiActionSlot && <div>{aiActionSlot}</div>}

      {/* Messages feed */}
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center">
            <p className="text-[14px] text-[#cfcabf]">
              No messages yet. Start the conversation below.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.sender_id === currentUserId;
            const sender = memberMap.get(msg.sender_id);
            const senderLabel = isOwn
              ? "You"
              : sender?.name || "Project member";

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
              >
                <div className="mb-1 flex items-center gap-1.5 text-[12px] text-[#cfcabf]">
                  <span>{senderLabel}</span>
                  <span aria-hidden="true">&middot;</span>
                  <time dateTime={msg.created_at} suppressHydrationWarning>
                    {formatRelativeTime(msg.created_at)}
                  </time>
                </div>

                <div
                  className={`max-w-[85%] rounded-[16px] px-4 py-2.5 text-[15px] ${
                    isOwn
                      ? "bg-[#2b50ff] text-[#ffffff]"
                      : "bg-[#f4f1ea] text-[#1a1a18]"
                  }`}
                >
                  {msg.body && (
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                  )}

                  {msg.file_url && (
                    <button
                      type="button"
                      onClick={() => handleOpenAttachment(msg)}
                      disabled={openingFileId === msg.id}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7b97ff] ${
                        isOwn
                          ? "bg-[#1f42e8] text-[#ffffff] hover:bg-[#1a37c4]"
                          : "bg-[#ece8dd] text-[#1a1a18] hover:bg-[#e0dbcf]"
                      } ${msg.body ? "mt-2" : ""}`}
                    >
                      {openingFileId === msg.id ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span className="truncate max-w-[170px]">
                        {msg.file_name || "Attachment"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Error & pending file */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[14px] border border-[#5e5a52] bg-[#2a2926] px-3 py-2 text-[13px] text-[#f4f1ea]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[#7b97ff]" aria-hidden="true" />
          <span className="truncate">{error}</span>
        </div>
      )}

      {pendingFile && (
        <div className="flex items-center justify-between gap-2 rounded-full border border-[#5e5a52] bg-[#2a2926] px-4 py-1.5 text-[13px] text-[#f4f1ea]">
          <span className="truncate">{pendingFile.name}</span>
          <button
            type="button"
            onClick={() => {
              setPendingFile(null);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            aria-label="Remove attachment"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#cfcabf] hover:text-[#ffffff] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Pill Input Form */}
      <form onSubmit={handleSend} className="mt-auto flex items-center gap-2.5">
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => setPendingFile(e.target.files?.[0] || null)}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach file"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#5e5a52] text-[#cfcabf] hover:border-[#f4f1ea] hover:text-[#ffffff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7b97ff] cursor-pointer"
        >
          <Paperclip className="h-4 w-4" aria-hidden="true" />
        </button>

        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a message…"
          aria-label="Message body"
          className="min-h-[44px] min-w-0 flex-1 rounded-full border border-[#5e5a52] bg-transparent px-4 text-[15px] text-[#f4f1ea] placeholder:text-[#cfcabf] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7b97ff]"
        />

        <button
          type="submit"
          disabled={sending || (!body.trim() && !pendingFile)}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full bg-[#2b50ff] px-5 text-[15px] font-medium text-[#ffffff] hover:bg-[#1f42e8] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7b97ff] cursor-pointer disabled:cursor-not-allowed"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            "Send"
          )}
        </button>
      </form>
    </Card>
  );
}
