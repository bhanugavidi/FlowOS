import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f1ea] px-4 py-10">
      <div className="mb-7">
        <Logo href="/" />
      </div>
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
