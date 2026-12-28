"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShareClientModal } from "./ShareClientModal";
import { createClient } from "@/lib/supabase/client";
import type { ProjectStatus } from "@/lib/types/database";

interface ProjectHeaderActionsProps {
  projectId: string;
  currentStatus: ProjectStatus;
  invitedEmail: string | null;
}

export function ProjectHeaderActions({
  projectId,
  currentStatus,
  invitedEmail,
}: ProjectHeaderActionsProps) {
  const router = useRouter();
  const [shareOpen, setShareOpen] = useState(false);
  const [status, setStatus] = useState<ProjectStatus>(currentStatus);
  const [updating, setUpdating] = useState(false);

  async function handleStatusChange(nextStatus: ProjectStatus) {
    setStatus(nextStatus);
    setUpdating(true);
    try {
      const supabase = createClient();
      await supabase
        .from("projects")
        .update({ status: nextStatus })
        .eq("id", projectId);
      router.refresh();
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        aria-label="Project status"
        value={status}
        disabled={updating}
        onChange={(e) => handleStatusChange(e.target.value as ProjectStatus)}
        className={`min-h-[38px] rounded-[8px] px-3 py-1.5 text-[14px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] ${
          status === "at_risk"
            ? "bg-[#1a1a18] text-[#f4f1ea]"
            : "bg-[#2b50ff] text-[#ffffff]"
        }`}
      >
        <option value="on_track" className="bg-[#fffdf8] text-[#1a1a18]">
          On track
        </option>
        <option value="at_risk" className="bg-[#fffdf8] text-[#1a1a18]">
          At risk
        </option>
        <option value="completed" className="bg-[#fffdf8] text-[#1a1a18]">
          Completed
        </option>
      </select>

      <button
        type="button"
        onClick={() => setShareOpen(true)}
        className="inline-flex min-h-[44px] items-center rounded-full border border-[#1a1a18] bg-[#1a1a18] px-[22px] text-[15px] text-[#f4f1ea] hover:opacity-80 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
      >
        Share with client &#8599;
      </button>

      <ShareClientModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        projectId={projectId}
        currentEmail={invitedEmail}
      />
    </div>
  );
}
