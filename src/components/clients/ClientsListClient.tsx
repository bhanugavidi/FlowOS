"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewProjectModal } from "@/components/projects/NewProjectModal";

export interface ClientDirectoryRow {
  key: string;
  name: string;
  email: string;
  joined: boolean;
  projects: { id: string; name: string }[];
}

interface ClientsListClientProps {
  clients: ClientDirectoryRow[];
}

export function ClientsListClient({ clients }: ClientsListClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    );
  }, [clients, search]);

  return (
    <div className="flex flex-col gap-9">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-[48px] sm:text-[56px] font-normal leading-[1.05] text-[#1a1a18]">
            Clients
          </h1>
          <p className="mt-3.5 max-w-[520px] text-[17px] leading-[1.5] text-[#5e5a52]">
            Everyone you&apos;re building for.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px]">
            <Search
              className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5e5a52]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clients…"
              aria-label="Search clients"
              className="w-full rounded-full border border-[#d9d4c7] bg-[#fffdf8] py-3.5 pl-11 pr-5 text-[15px] text-[#1a1a18] placeholder:text-[#5e5a52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
            />
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#1a1a18] bg-[#1a1a18] px-[22px] text-[15px] text-[#f4f1ea] hover:opacity-80 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
          >
            Add client &#8599;
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          title={
            clients.length === 0
              ? "No clients invited yet"
              : "No matching clients"
          }
          description={
            clients.length === 0
              ? "Invite a client by email when creating a project or using Share with client."
              : "Try a different client name or email."
          }
        />
      ) : (
        <Card padding="md" className="min-w-0 overflow-x-auto p-7">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-[2fr_2fr_1fr_auto] gap-4 pb-3 text-[14px] text-[#5e5a52]">
              <span>Client</span>
              <span>Email</span>
              <span>Projects</span>
              <span className="sr-only">Action</span>
            </div>

            {filtered.map((client) => (
              <div
                key={client.key}
                className="grid grid-cols-[2fr_2fr_1fr_auto] items-center gap-4 border-t border-[#e0dbcf] py-4 text-[16px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="truncate font-medium text-[#1a1a18]">
                    {client.name}
                  </span>
                  <Badge variant={client.joined ? "success" : "neutral"}>
                    {client.joined ? "Joined" : "Invited"}
                  </Badge>
                </div>

                <span className="truncate text-[#5e5a52]">{client.email}</span>

                <span className="text-[#1a1a18]">
                  {client.projects.length} active
                </span>

                <Link
                  href={`/projects/${client.projects[0].id}`}
                  className="inline-flex min-h-[40px] items-center rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-5 text-[15px] text-[#1a1a18] hover:bg-[#ece8dd] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
                >
                  Open
                </Link>
              </div>
            ))}
          </div>
        </Card>
      )}

      <NewProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(id) => router.push(`/projects/${id}`)}
      />
    </div>
  );
}
