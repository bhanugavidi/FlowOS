"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  ExternalLink,
  MessageSquareWarning,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import type { Deliverable } from "@/lib/types/database";
import { getDeliverableStatusMeta } from "@/lib/utils/format";

interface DeliverableApprovalCardProps {
  initialDeliverables: Deliverable[];
}

export function DeliverableApprovalCard({
  initialDeliverables,
}: DeliverableApprovalCardProps) {
  const router = useRouter();
  const [deliverables, setDeliverables] =
    useState<Deliverable[]>(initialDeliverables);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleOpenFile(fileUrl: string) {
    if (fileUrl.startsWith("http")) {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
      return;
    }
    const supabase = createClient();
    const { data } = await supabase.storage
      .from("deliverables")
      .createSignedUrl(fileUrl, 3600);
    if (data?.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } else {
      setError("Could not open deliverable file.");
    }
  }

  async function handleReview(
    id: string,
    status: "approved" | "changes_requested"
  ) {
    setError(null);
    if (status === "changes_requested" && !feedback.trim()) {
      setError("Please describe what changes are needed before submitting.");
      return;
    }

    setLoadingId(id);
    try {
      const response = await fetch(`/api/deliverables/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          feedback: status === "changes_requested" ? feedback.trim() : null,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.deliverable) {
        setError(data.error || "Could not submit review.");
        return;
      }

      setDeliverables((prev) =>
        prev.map((d) => (d.id === id ? (data.deliverable as Deliverable) : d))
      );
      setRequestingId(null);
      setFeedback("");
      router.refresh();
    } catch {
      setError("Network error while updating approval status.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <Card padding="md" className="space-y-4 p-7">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-serif text-[30px] font-normal leading-tight text-[#1a1a18]">
          Needs your approval
        </h2>
        <span className="rounded-full bg-[#ece8dd] px-3 py-1 text-[13px] text-[#1a1a18]">
          {deliverables.filter((d) => d.status === "pending").length} pending
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[14px] border border-[#1a1a18] bg-[#ece8dd] p-3 text-[13px] text-[#1a1a18]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {deliverables.length === 0 ? (
        <p className="text-[14px] text-[#5e5a52]">
          No deliverables have been submitted for review yet.
        </p>
      ) : (
        <div className="space-y-3.5">
          {deliverables.map((d) => {
            const meta = getDeliverableStatusMeta(d.status);
            const isRequesting = requestingId === d.id;

            return (
              <div
                key={d.id}
                className="rounded-[14px] border border-[#e0dbcf] bg-[#fffdf8] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[16px] font-medium text-[#1a1a18]">
                      {d.title}
                    </p>
                    {d.file_url && (
                      <button
                        type="button"
                        onClick={() => handleOpenFile(d.file_url!)}
                        className="mt-1 inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-[#2b50ff] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        Inspect deliverable file
                      </button>
                    )}
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>

                {d.feedback && (
                  <p className="rounded-[12px] bg-[#ece8dd] px-3.5 py-2.5 text-[13px] text-[#1a1a18]">
                    Your note: {d.feedback}
                  </p>
                )}

                {d.status === "pending" && !isRequesting && (
                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      size="sm"
                      variant="blue"
                      loading={loadingId === d.id}
                      onClick={() => handleReview(d.id, "approved")}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setRequestingId(d.id);
                        setFeedback("");
                        setError(null);
                      }}
                    >
                      <MessageSquareWarning
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                      Request changes
                    </Button>
                  </div>
                )}

                {isRequesting && (
                  <div className="space-y-2.5 pt-1">
                    <Textarea
                      id={`feedback-${d.id}`}
                      label="Requested changes"
                      placeholder="Share specific edits or notes for your provider..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        loading={loadingId === d.id}
                        onClick={() => handleReview(d.id, "changes_requested")}
                      >
                        Submit feedback
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setRequestingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
