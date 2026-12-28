"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { NewProjectModal } from "@/components/projects/NewProjectModal";

export interface TopNavUser {
  name: string;
  email: string;
  role: string;
}

interface ProviderTopNavProps {
  user: TopNavUser;
  onSignOut?: () => void;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/projects", label: "Projects" },
  { href: "/messages", label: "Messages" },
  { href: "/clients", label: "Clients" },
  { href: "/invoices", label: "Invoices" },
];

/**
 * Top pill navigation replacing the left sidebar (flowos-design).
 */
export function ProviderTopNav({ user, onSignOut }: ProviderTopNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const initial = (user.name.trim()[0] || "P").toUpperCase();

  useEffect(() => {
    if (!profileOpen) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [profileOpen]);

  return (
    <header className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Logo href="/dashboard" />

        {/* Desktop center pill nav */}
        <nav
          aria-label="Provider navigation"
          className="hidden md:flex flex-wrap items-center gap-1 rounded-full border border-[#d9d4c7] bg-[#fffdf8] p-1"
        >
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-full px-[18px] py-[10px] text-[15px] transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] ${
                  isActive
                    ? "bg-[#1a1a18] text-[#f4f1ea]"
                    : "text-[#1a1a18]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setNewProjectOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#1a1a18] bg-[#1a1a18] px-[20px] py-[10px] text-[15px] text-[#f4f1ea] hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
          >
            <span>New project &#8599;</span>
          </button>

          {/* Avatar dropdown for profile & sign out */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-label="Account menu"
              aria-expanded={profileOpen}
              className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-[#1a1a18] bg-[#2b50ff] text-[15px] font-bold text-[#ffffff] hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
            >
              {initial}
            </button>

            {profileOpen && (
              <div className="absolute right-0 z-40 mt-2 w-64 rounded-[20px] border border-[#e0dbcf] bg-[#fffdf8] p-4 shadow-sm">
                <p className="truncate text-[15px] font-semibold text-[#1a1a18]">
                  {user.name}
                </p>
                <p className="truncate text-[13px] text-[#5e5a52]">
                  {user.email}
                </p>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onSignOut();
                    }}
                    className="mt-3 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[14px] font-medium text-[#1a1a18] hover:bg-[#ece8dd] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign out
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#d9d4c7] bg-[#fffdf8] text-[#1a1a18] md:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile pill nav */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="mt-4 flex flex-wrap gap-2 rounded-[20px] border border-[#d9d4c7] bg-[#fffdf8] p-2 md:hidden"
        >
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-full px-4 py-2 text-[14px] ${
                  isActive
                    ? "bg-[#1a1a18] text-[#f4f1ea]"
                    : "text-[#1a1a18] hover:bg-[#ece8dd]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}

      <NewProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onCreated={(id) => router.push(`/projects/${id}`)}
      />
    </header>
  );
}
