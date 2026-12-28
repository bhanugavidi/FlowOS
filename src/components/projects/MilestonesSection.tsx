"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Flag, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { Milestone, MilestoneStatus } from "@/lib/types/database";
import { getMilestoneStatusMeta } from "@/lib/utils/format";

interface MilestonesSectionProps {
  projectId: string;
  initialMilestones: Milestone[];
}

export function MilestonesSection({
  projectId,
  initialMilestones,
}: MilestonesSectionProps) {
  const router = useRouter();
  const [milestones, setMilestones] = useState<Milestone[]>(initialMilestones);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!title.trim()) return;

    setSaving(true);
    try {
      const response = await fetch("/api/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          title: title.trim(),
          status: "pending",
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.milestone) {
        setError(data.error || "Could not add milestone.");
        return;
      }
      setMilestones((prev) => [...prev, data.milestone as Milestone]);
      setTitle("");
      router.refresh();
    } catch {
      setError("Network error while adding milestone.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id: string, status: MilestoneStatus) {
    setError(null);
    const prevList = milestones;
    setMilestones((curr) =>
      curr.map((m) => (m.id === id ? { ...m, status } : m))
    );

    try {
      const response = await fetch(`/api/milestones/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      setMilestones(prevList);
      setError("Could not update milestone status.");
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    const prevList = milestones;
    setMilestones((curr) => curr.filter((m) => m.id !== id));
    try {
      const response = await fetch(`/api/milestones/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      setMilestones(prevList);
      setError("Could not delete milestone.");
    }
  }

  return (
    <Card padding="md" className="space-y-5 p-7">
      <div>
        <h2 className="font-serif text-[32px] font-normal leading-tight text-[#1a1a18]">
          Milestones
        </h2>
        <p className="mt-1 text-[14px] text-[#5e5a52]">
          High-level checkpoints visible to your client in the portal.
        </p>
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

      <form onSubmit={handleAdd} className="flex flex-col gap-2.5 sm:flex-row">
        <div className="flex-1">
          <Input
            id="milestone-title"
            aria-label="New milestone title"
            placeholder="e.g. Wireframe sign-off"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <Button type="submit" loading={saving}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add milestone
        </Button>
      </form>

      {milestones.length === 0 ? (
        <div className="flex items-center gap-2 rounded-[14px] border border-dashed border-[#cfc9ba] p-5 text-[14px] text-[#5e5a52]">
          <Flag className="h-4 w-4" aria-hidden="true" />
          <span>No milestones yet. Add checkpoints above.</span>
        </div>
      ) : (
        <ul className="divide-y divide-[#e0dbcf]">
          {milestones.map((m) => {
            const meta = getMilestoneStatusMeta(m.status);
            return (
              <li
                key={m.id}
                className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[16px] font-medium text-[#1a1a18]">
                    {m.title}
                  </span>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Status for ${m.title}`}
                    value={m.status}
                    onChange={(e) =>
                      handleStatusChange(m.id, e.target.value as MilestoneStatus)
                    }
                    className="min-h-[42px] rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[14px] text-[#1a1a18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In progress</option>
                    <option value="completed">Completed</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleDelete(m.id)}
                    aria-label={`Delete ${m.title}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#5e5a52] hover:bg-[#ece8dd] hover:text-[#1a1a18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
