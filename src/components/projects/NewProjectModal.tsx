"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { ProjectStatus } from "@/lib/types/database";

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (projectId: string) => void;
}

export function NewProjectModal({
  open,
  onClose,
  onCreated,
}: NewProjectModalProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("on_track");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Please enter a project name.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          clientEmail: clientEmail.trim(),
          dueDate: dueDate || "",
          status,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Could not create project.");
        return;
      }

      setName("");
      setClientEmail("");
      setDueDate("");
      setStatus("on_track");
      onClose();
      router.refresh();
      if (onCreated && payload.project?.id) {
        onCreated(payload.project.id);
      }
    } catch {
      setError("Network error while creating project.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New project"
      description="Set up a workspace and optionally invite your client by email."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[10px] border border-[#F6D5A3] bg-[#FEF1DC] p-3 text-[13px] text-[#8A4B06]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <Input
          id="project-name"
          label="Project name"
          placeholder="Website Redesign & Brand System"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <Input
          id="project-client-email"
          label="Client email (optional)"
          type="email"
          placeholder="client@company.com"
          hint="If they already have a client account, they get access right away. Otherwise they are linked on signup."
          value={clientEmail}
          onChange={(e) => setClientEmail(e.target.value)}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="project-due-date"
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />

          <Select
            id="project-status"
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          >
            <option value="on_track">On track</option>
            <option value="at_risk">At risk</option>
            <option value="completed">Completed</option>
          </Select>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Create project
          </Button>
        </div>
      </form>
    </Modal>
  );
}
