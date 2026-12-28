import Link from "next/link";

interface LogoProps {
  href?: string;
}

/**
 * Editorial FlowOS mark: 34px #1a1a18 square with #7b97ff dot + bold wordmark.
 */
export function Logo({ href = "/" }: LogoProps) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[44px] items-center gap-2.5 text-[22px] font-bold tracking-[-0.02em] text-[#1a1a18] hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded-full pr-1"
    >
      <span
        aria-hidden="true"
        className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[#1a1a18]"
      >
        <span className="h-3 w-3 rounded-full bg-[#7b97ff]" />
      </span>
      <span>FlowOS</span>
    </Link>
  );
}
