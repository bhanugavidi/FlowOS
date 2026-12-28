"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Plus, Receipt } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Invoice, InvoiceStatus } from "@/lib/types/database";
import {
  formatCurrency,
  getInvoiceStatusMeta,
} from "@/lib/utils/format";

export interface EnrichedInvoice extends Invoice {
  projectName: string;
  clientName: string;
}

interface InvoicesTrackerClientProps {
  initialInvoices: EnrichedInvoice[];
  projects: { id: string; name: string; clientName: string }[];
}

export function InvoicesTrackerClient({
  initialInvoices,
  projects,
}: InvoicesTrackerClientProps) {
  const router = useRouter();
  const [invoices, setInvoices] = useState<EnrichedInvoice[]>(initialInvoices);
  const [modalOpen, setModalOpen] = useState(false);
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<InvoiceStatus>("pending");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendingTotal = invoices
    .filter((i) => i.status === "pending")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!projectId || !amount || Number(amount) <= 0) {
      setError("Select a project and enter an amount greater than 0.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          amount: Number(amount),
          due_date: dueDate || null,
          status,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.invoice) {
        setError(data.error || "Could not create invoice.");
        return;
      }

      const proj = projects.find((p) => p.id === projectId);
      setInvoices((prev) => [
        {
          ...(data.invoice as Invoice),
          projectName: proj?.name || "Project",
          clientName: proj?.clientName || "No client",
        },
        ...prev,
      ]);
      setAmount("");
      setDueDate("");
      setStatus("pending");
      setModalOpen(false);
      router.refresh();
    } catch {
      setError("Network error while creating invoice.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(inv: EnrichedInvoice) {
    const nextStatus: InvoiceStatus =
      inv.status === "pending" ? "paid" : "pending";
    setInvoices((prev) =>
      prev.map((item) =>
        item.id === inv.id ? { ...item, status: nextStatus } : item
      )
    );
    const response = await fetch(`/api/invoices/${inv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (response.ok) {
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-9">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-[48px] sm:text-[56px] font-normal leading-[1.05] text-[#1a1a18]">
            Invoices
          </h1>
          <p className="mt-3.5 max-w-[520px] text-[17px] leading-[1.5] text-[#5e5a52]">
            What&apos;s been billed and what&apos;s still owed.
          </p>
        </div>

        <button
          type="button"
          disabled={projects.length === 0}
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-[44px] items-center rounded-full border border-[#1a1a18] bg-[#1a1a18] px-[22px] text-[15px] text-[#f4f1ea] hover:opacity-80 disabled:opacity-50 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
        >
          New invoice &#8599;
        </button>
      </div>

      {/* 2 Stat Cards: Black Outstanding, Plain Invoices count */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Card
          variant="dark"
          padding="sm"
          className="flex min-h-[140px] flex-col justify-between p-6"
        >
          <span className="text-[15px] text-[#f4f1ea]">Outstanding</span>
          <span className="font-serif text-[64px] font-normal leading-none text-[#f4f1ea]">
            {formatCurrency(pendingTotal)}
          </span>
        </Card>

        <Card
          padding="sm"
          className="flex min-h-[140px] flex-col justify-between p-6"
        >
          <span className="text-[15px] text-[#1a1a18]">Invoices</span>
          <span className="font-serif text-[64px] font-normal leading-none text-[#1a1a18]">
            {invoices.length}
          </span>
        </Card>
      </div>

      {invoices.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-5 w-5" aria-hidden="true" />}
          title="No invoices recorded yet"
          description={
            projects.length === 0
              ? "Create a project first before tracking invoices."
              : "Create an invoice record to share payment status in the client portal."
          }
          action={
            projects.length > 0 ? (
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New invoice
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card padding="md" className="min-w-0 overflow-x-auto p-7">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-[2fr_2fr_1fr_1fr] gap-4 pb-3 text-[14px] text-[#5e5a52]">
              <span>Project</span>
              <span>Client</span>
              <span>Amount</span>
              <span>Status</span>
            </div>

            {invoices.map((inv) => {
              const meta = getInvoiceStatusMeta(inv.status);
              return (
                <div
                  key={inv.id}
                  className="grid grid-cols-[2fr_2fr_1fr_1fr] items-center gap-4 border-t border-[#e0dbcf] py-4 text-[16px]"
                >
                  <Link
                    href={`/projects/${inv.project_id}`}
                    className="truncate font-medium text-[#1a1a18] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded"
                  >
                    {inv.projectName}
                  </Link>

                  <span className="truncate text-[#5e5a52]">
                    {inv.clientName}
                  </span>

                  <span className="font-medium text-[#1a1a18]">
                    {formatCurrency(Number(inv.amount))}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(inv)}
                      title={`Click to mark ${
                        inv.status === "pending" ? "Paid" : "Pending"
                      }`}
                      className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded-[8px]"
                    >
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New invoice record"
        description="Simple record tracking (no online payment gateway)."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-[14px] border border-[#1a1a18] bg-[#ece8dd] p-3 text-[13px] text-[#1a1a18]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <Select
            id="tracker-project"
            label="Project"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="tracker-amount"
              label="Amount ($)"
              type="number"
              min="1"
              step="1"
              placeholder="1500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <Input
              id="tracker-due"
              label="Due date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <Select
            id="tracker-status"
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
          >
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </Select>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create invoice
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
