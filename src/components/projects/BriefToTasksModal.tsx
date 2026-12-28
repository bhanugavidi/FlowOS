"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import type { BriefTaskItem } from "@/lib/ai/schemas";

interface BriefToTasksModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
}

export function BriefToTasksModal({
  open,
  onClose,
  projectId,
}: BriefToTasksModalProps) {
  const router = useRouter();
  const [brief, setBrief] = useState("");
  const [drafts, setDrafts] = useState<BriefTaskItem[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (brief.trim().length < 10) {
      setError(
        "Please paste at least a short paragraph describing the project brief."
      );
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch("/api/ai/brief-to-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, brief: brief.trim() }),
      });

      const data = await response.json();
      if (!response.ok || !Array.isArray(data.tasks)) {
        setError(data.error || "Could not generate tasks from brief.");
        return;
      }

      setDrafts(data.tasks as BriefTaskItem[]);
    } catch {
      setError("Network error while calling brief parser.");
    } finally {
      setGenerating(false);
    }
  }

  function updateDraft(index: number, patch: Partial<BriefTaskItem>) {
    setDrafts((prev) =>
      prev
        ? prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
        : prev
    );
  }

  function removeDraft(index: number) {
    setDrafts((prev) => (prev ? prev.filter((_, i) => i !== index) : prev));
  }

  async function handleConfirmCreate() {
    if (!drafts || drafts.length === 0) return;
    setError(null);

    const validDrafts = drafts.filter((d) => d.title.trim().length > 0);
    if (validDrafts.length === 0) {
      setError("Keep at least one task with a title before saving.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks: validDrafts.map((d) => ({
            project_id: projectId,
            title: d.title.trim(),
            description: d.description.trim() || null,
            status: "todo",
            estimate_hours: Number(d.estimate_hours) || 1,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not save generated tasks.");
        return;
      }

      setBrief("");
      setDrafts(null);
      onClose();
      router.refresh();
    } catch {
      setError("Network error while creating tasks.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Brief to tasks"
      description="Paste a client brief and review generated tasks before adding them to To do."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[14px] border border-[#1a1a18] bg-[#ece8dd] p-3 text-[13px] text-[#1a1a18]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {!drafts ? (
          <form onSubmit={handleGenerate} className="space-y-4">
            <Textarea
              id="client-brief-input"
              label="Client brief"
              placeholder="Paste the client's email, requirements, or scope notes here..."
              className="min-h-[160px]"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              required
            />

            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="blue" loading={generating}>
                Generate tasks
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
              {drafts.map((draft, idx) => (
                <div
                  key={idx}
                  className="rounded-[14px] border border-[#e0dbcf] bg-[#ece8dd]/60 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <Input
                        id={`draft-title-${idx}`}
                        aria-label={`Task ${idx + 1} title`}
                        value={draft.title}
                        onChange={(e) =>
                          updateDraft(idx, { title: e.target.value })
                        }
                      />
                    </div>
                    <div className="w-24">
                      <Input
                        id={`draft-hours-${idx}`}
                        aria-label={`Task ${idx + 1} estimate hours`}
                        type="number"
                        min="0.25"
                        step="0.5"
                        value={String(draft.estimate_hours)}
                        onChange={(e) =>
                          updateDraft(idx, {
                            estimate_hours: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDraft(idx)}
                      aria-label={`Remove draft task ${idx + 1}`}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#5e5a52] hover:bg-[#fffdf8] hover:text-[#1a1a18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <Textarea
                    id={`draft-desc-${idx}`}
                    aria-label={`Task ${idx + 1} description`}
                    className="min-h-[64px]"
                    value={draft.description}
                    onChange={(e) =>
                      updateDraft(idx, { description: e.target.value })
                    }
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDrafts(null);
                  setError(null);
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Edit brief
              </Button>

              <div className="flex gap-2.5">
                <Button variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  loading={saving}
                  disabled={drafts.length === 0}
                  onClick={handleConfirmCreate}
                >
                  Create {drafts.length} task{drafts.length === 1 ? "" : "s"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
