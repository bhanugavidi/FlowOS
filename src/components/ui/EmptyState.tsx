import type { ReactNode } from "react";
import { Card } from "./Card";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  variant?: "default" | "dark" | "ai";
}

/**
 * Consistent empty state block matching the warm FlowOS aesthetic.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  variant = "default",
}: EmptyStateProps) {
  const isDark = variant === "dark" || variant === "ai";
  return (
    <Card
      variant={isDark ? "dark" : "default"}
      padding="lg"
      className="flex flex-col items-center justify-center text-center py-12"
    >
      {icon && (
        <div
          className={`mb-3 flex h-11 w-11 items-center justify-center rounded-full ${
            isDark
              ? "bg-[#2b50ff] text-[#ffffff]"
              : "bg-[#ece8dd] text-[#1a1a18]"
          }`}
        >
          {icon}
        </div>
      )}
      <h3
        className={`font-serif text-[26px] leading-tight ${
          isDark ? "text-[#f4f1ea]" : "text-[#1a1a18]"
        }`}
      >
        {title}
      </h3>
      <p
        className={`mt-2 max-w-sm text-[14px] ${
          isDark ? "text-[#cfcabf]" : "text-[#5e5a52]"
        }`}
      >
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}
