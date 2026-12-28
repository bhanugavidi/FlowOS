"use client";

import { LogOut } from "lucide-react";
import { Logo } from "./Logo";

interface ClientTopBarProps {
  clientName: string;
  onSignOut?: () => void;
}

/**
 * Minimal warm editorial header for the Client Portal.
 */
export function ClientTopBar({ clientName, onSignOut }: ClientTopBarProps) {
  return (
    <header className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Logo href="/portal" />

        <div className="flex items-center gap-3">
          <span className="rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 py-2 text-[14px] font-medium text-[#1a1a18]">
            {clientName}
          </span>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#1a1a18] bg-[#1a1a18] px-5 text-[14px] font-medium text-[#f4f1ea] hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
