"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Plus, Receipt, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import type { Invoice, InvoiceStatus } from "@/lib/types/database";
import {
  formatCurrency,
  formatShortDate,
  getInvoiceStatusMeta,
} from "@/lib/utils/format";

interface InvoicesSectionProps {
  projectId: string;
  initialInvoices: Invoice[];
}

export function InvoicesSection({
  projectId,
  initialInvoices,
}: InvoicesSectionProps) {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<InvoiceStatus>("pending");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const num = Number(amount);
    if (!num || num <= 0) {
      setError("Enter a valid invoice amount.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          amount: num,
          due_date: dueDate || null,
          status,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.invoice) {
        setError(data.error || "Could not create invoice.");
        return;
      }

      setInvoices((prev) => [data.invoice as Invoice, ...prev]);
      setAmount("");
      setDueDate("");
      setStatus("pending");
      router.refresh();
    } catch {
      setError("Network error while creating invoice.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(inv: Invoice) {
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

  async function handleDelete(id: string) {
    const response = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
    if (response.ok) {
      setInvoices((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    }
  }

  return (
    <Card padding="md" className="space-y-5 p-7">
      <div>
        <h2 className="font-serif text-[32px] font-normal leading-tight text-[#1a1a18]">
          Invoices
        </h2>
        <p className="mt-1 text-[14px] text-[#5e5a52]">
          Simple invoice records synced to the client portal (Pending / Paid).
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

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1fr_140px_auto] sm:items-end"
      >
        <Input
          id="invoice-amount"
          label="Amount ($)"
          type="number"
          min="1"
          step="1"
          placeholder="1200"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          id="invoice-due"
          label="Due date"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        <Select
          id="invoice-status"
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
        >
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
        </Select>
        <Button type="submit" loading={saving}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </Button>
      </form>

      {invoices.length === 0 ? (
        <div className="flex items-center gap-2 rounded-[14px] border border-dashed border-[#cfc9ba] p-5 text-[14px] text-[#5e5a52]">
          <Receipt className="h-4 w-4" aria-hidden="true" />
          <span>No invoices recorded for this project yet.</span>
        </div>
      ) : (
        <ul className="divide-y divide-[#e0dbcf]">
          {invoices.map((inv) => {
            const meta = getInvoiceStatusMeta(inv.status);
            return (
              <li
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3.5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[16px] font-semibold text-[#1a1a18]">
                      {formatCurrency(Number(inv.amount))}
                    </span>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                  <p className="text-[13px] text-[#5e5a52]">
                    Due {formatShortDate(inv.due_date)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleToggleStatus(inv)}
                  >
                    Mark {inv.status === "pending" ? "Paid" : "Pending"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleDelete(inv.id)}
                    aria-label="Delete invoice"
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
