import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "ai" | "danger" | "blue";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
  size?: "md" | "sm";
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#1a1a18] text-[#f4f1ea] border-[#1a1a18] hover:opacity-80 disabled:opacity-50",
  blue:
    "bg-[#2b50ff] text-[#ffffff] border-[#2b50ff] hover:bg-[#1f42e8] disabled:opacity-50",
  secondary:
    "bg-[#fffdf8] text-[#1a1a18] border-[#d9d4c7] hover:bg-[#ece8dd] disabled:opacity-50",
  ghost:
    "bg-transparent text-[#5e5a52] border-transparent hover:bg-[#ece8dd] hover:text-[#1a1a18] disabled:opacity-50",
  ai: "bg-[#fffdf8] text-[#1a1a18] border-[#d9d4c7] hover:bg-[#ece8dd] disabled:opacity-50",
  danger:
    "bg-[#ece8dd] text-[#1a1a18] border-[#1a1a18] hover:bg-[#1a1a18] hover:text-[#f4f1ea] disabled:opacity-50",
};

/**
 * Pill-shaped button (999px radius) matching the FlowOS editorial design system.
 */
export function Button({
  children,
  variant = "primary",
  loading = false,
  fullWidth = false,
  size = "md",
  disabled,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const sizeClass =
    size === "sm"
      ? "min-h-[40px] px-[18px] text-[14px]"
      : "min-h-[44px] px-[22px] text-[15px]";

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full border font-medium transition-all cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f1ea] whitespace-nowrap ${sizeClass} ${variantClasses[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
