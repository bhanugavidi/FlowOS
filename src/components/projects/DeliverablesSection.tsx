"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  FileCheck2,
  Paperclip,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import type { Deliverable } from "@/lib/types/database";
import { getDeliverableStatusMeta } from "@/lib/utils/format";

interface DeliverablesSectionProps {
  projectId: string;
  initialDeliverables: Deliverable[];
}

export function DeliverablesSection({
  projectId,
  initialDeliverables,
}: DeliverablesSectionProps) {
  const router = useRouter();
  const [deliverables, setDeliverables] =
    useState<Deliverable[]>(initialDeliverables);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Please enter a deliverable title.");
      return;
    }

    setSaving(true);
    try {
      let fileUrl: string | null = null;

      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${projectId}/${Date.now()}-${safeName}`;
        const supabase = createClient();
        const { error: uploadErr } = await supabase.storage
          .from("deliverables")
          .upload(path, file, { upsert: false });

        if (uploadErr) {
          setError(`Upload failed: ${uploadErr.message}`);
          setSaving(false);
          return;
        }
        fileUrl = path;
      }

      const response = await fetch("/api/deliverables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          title: title.trim(),
          file_url: fileUrl,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.deliverable) {
        setError(data.error || "Could not create deliverable.");
        return;
      }

      setDeliverables((prev) => [data.deliverable as Deliverable, ...prev]);
      setTitle("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch {
      setError("Network error while creating deliverable.");
    } finally {
      setSaving(false);
    }
  }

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
    }
  }

  async function handleResetToPending(id: string) {
    setError(null);
    const response = await fetch(`/api/deliverables/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "pending", feedback: null }),
    });
    const data = await response.json();
    if (response.ok && data.deliverable) {
      setDeliverables((prev) =>
        prev.map((d) => (d.id === id ? (data.deliverable as Deliverable) : d))
      );
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    const response = await fetch(`/api/deliverables/${id}`, {
      method: "DELETE",
    });
    if (response.ok) {
      setDeliverables((prev) => prev.filter((d) => d.id !== id));
      router.refresh();
    }
  }

  return (
    <Card padding="md" className="space-y-5 p-7">
      <div>
        <h2 className="font-serif text-[32px] font-normal leading-tight text-[#1a1a18]">
          Deliverables for approval
        </h2>
        <p className="mt-1 text-[14px] text-[#5e5a52]">
          Upload files or deliverables for the client to approve in their portal.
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

      <form onSubmit={handleAdd} className="space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="flex-1">
            <Input
              id="deliverable-title"
              aria-label="Deliverable title"
              placeholder="e.g. Homepage Final Mockup v2"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <Button
            variant="secondary"
            onClick={() => fileRef.current?.click()}
          >
            <Paperclip className="h-4 w-4" aria-hidden="true" />
            {file ? file.name.slice(0, 18) : "Attach file"}
          </Button>

          <Button type="submit" loading={saving}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Send for approval
          </Button>
        </div>
      </form>

      {deliverables.length === 0 ? (
        <div className="flex items-center gap-2 rounded-[14px] border border-dashed border-[#cfc9ba] p-5 text-[14px] text-[#5e5a52]">
          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          <span>No deliverables sent yet.</span>
        </div>
      ) : (
        <ul className="divide-y divide-[#e0dbcf]">
          {deliverables.map((d) => {
            const meta = getDeliverableStatusMeta(d.status);
            return (
              <li key={d.id} className="space-y-2 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[16px] font-medium text-[#1a1a18]">
                      {d.title}
                    </span>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    {d.file_url && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleOpenFile(d.file_url!)}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        View file
                      </Button>
                    )}

                    {d.status !== "pending" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleResetToPending(d.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Resubmit
                      </Button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(d.id)}
                      aria-label={`Delete ${d.title}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#5e5a52] hover:bg-[#ece8dd] hover:text-[#1a1a18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {d.feedback && (
                  <p className="rounded-[14px] bg-[#ece8dd] px-3.5 py-2.5 text-[13px] text-[#1a1a18]">
                    Client feedback: {d.feedback}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
