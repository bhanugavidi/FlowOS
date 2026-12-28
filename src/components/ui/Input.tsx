import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

interface FieldWrapperProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
}

const baseFieldClass =
  "w-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[15px] text-[#1a1a18] placeholder:text-[#5e5a52] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] focus-visible:border-[#1a1a18] disabled:bg-[#ece8dd] disabled:text-[#5e5a52]";

export function Input({
  label,
  id,
  error,
  hint,
  className = "",
  onClick,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[13px] font-medium text-[#1a1a18]">
          {label}
        </label>
      )}
      <input
        id={id}
        onClick={(e) => {
          if (props.type === "date") {
            try {
              (e.currentTarget as HTMLInputElement).showPicker?.();
            } catch {
              // Ignore if browser restricts programmatic picker
            }
          }
          onClick?.(e);
        }}
        className={`${baseFieldClass} min-h-[44px] rounded-full [color-scheme:light] ${error ? "border-[#1a1a18]" : ""} ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-[12px] text-[#5e5a52]">{hint}</p>}
      {error && (
        <p role="alert" className="text-[12px] font-medium text-[#1a1a18]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Textarea({
  label,
  id,
  error,
  hint,
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[13px] font-medium text-[#1a1a18]">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={`${baseFieldClass} rounded-[14px] py-3 min-h-[96px] ${error ? "border-[#1a1a18]" : ""} ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-[12px] text-[#5e5a52]">{hint}</p>}
      {error && (
        <p role="alert" className="text-[12px] font-medium text-[#1a1a18]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Select({
  label,
  id,
  error,
  hint,
  children,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[13px] font-medium text-[#1a1a18]">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`${baseFieldClass} min-h-[44px] rounded-full ${error ? "border-[#1a1a18]" : ""} ${className}`}
        {...props}
      >
        {children}
      </select>
      {hint && !error && <p className="text-[12px] text-[#5e5a52]">{hint}</p>}
      {error && (
        <p role="alert" className="text-[12px] font-medium text-[#1a1a18]">
          {error}
        </p>
      )}
    </div>
  );
}
