import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: "default" | "dark" | "blue" | "muted" | "ai";
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingClasses = {
  none: "",
  sm: "p-5",
  md: "p-6 sm:p-7",
  lg: "p-7 sm:p-8",
};

/**
 * Editorial card container (20px radius, 1px soft border or solid color block).
 */
export function Card({
  children,
  variant = "default",
  padding = "md",
  className = "",
  ...props
}: CardProps) {
  const surfaceStyles =
    variant === "dark" || variant === "ai"
      ? "bg-[#1a1a18] text-[#f4f1ea] border-[#1a1a18]"
      : variant === "blue"
        ? "bg-[#2b50ff] text-[#ffffff] border-[#e0dbcf]"
        : variant === "muted"
          ? "bg-[#ece8dd] text-[#1a1a18] border-[#e0dbcf]"
          : "bg-[#fffdf8] text-[#1a1a18] border-[#e0dbcf]";

  return (
    <div
      className={`rounded-[20px] border ${surfaceStyles} ${paddingClasses[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
