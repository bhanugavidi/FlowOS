"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

interface ShareClientModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  currentEmail: string | null;
}

export function ShareClientModal({
  open,
  onClose,
  projectId,
  currentEmail,
}: ShareClientModalProps) {
  const router = useRouter();
  const [email, setEmail] = useState(currentEmail || "");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim()) {
      setError("Please enter a client email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/projects/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, email: email.trim() }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Could not send invite.");
        return;
      }

      setSuccess(
        payload.linkedExistingAccount
          ? "Client account found and linked! They can view this project in their Client Portal now."
          : "Invitation saved! Once the client signs up with this email, they will automatically see this project."
      );
      router.refresh();
    } catch {
      setError("Network error while inviting client.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share with client"
      description="Invite a client by email to give them read-only portal access, deliverable approvals, and project chat."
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

        {success && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-[10px] border border-[#BEE8DC] bg-[#E3F6F1] p-3 text-[13px] text-[#0B6B5D]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <Input
          id="invite-client-email"
          label="Client email"
          type="email"
          placeholder="client@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" loading={loading}>
            Save &amp; invite
          </Button>
        </div>
      </form>
    </Modal>
  );
}
