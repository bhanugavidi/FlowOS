import type { ReactNode } from "react";

export type BadgeVariant =
  | "primary"
  | "success"
  | "warning"
  | "neutral"
  | "ai";

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  primary: "bg-[#2b50ff] text-[#ffffff] border-transparent rounded-[8px]",
  success: "bg-[#2b50ff] text-[#ffffff] border-transparent rounded-[8px]",
  warning: "bg-[#1a1a18] text-[#f4f1ea] border-transparent rounded-[8px]",
  neutral: "bg-[#ece8dd] text-[#1a1a18] border-transparent rounded-full",
  ai: "bg-[#1a1a18] text-[#f4f1ea] border-transparent rounded-full",
};

/**
 * Clean editorial status tag / pill matching flowos-design.
 */
export function Badge({
  children,
  variant = "neutral",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-3 py-1 text-[13px] font-medium leading-5 whitespace-nowrap ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
