interface ProgressBarProps {
  value: number; // 0 to 100
  label?: string;
  className?: string;
  segments?: number;
}

/**
 * Segmented 5-bar progress indicator matching the flowos-design mockups.
 */
export function ProgressBar({
  value,
  label = "Progress",
  className = "",
  segments = 5,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const filledCount = Math.round((clamped / 100) * segments);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`flex gap-1.5 w-full ${className}`}
    >
      {Array.from({ length: segments }).map((_, index) => {
        const isFilled = index < filledCount;
        return (
          <div
            key={index}
            className={`h-[10px] flex-1 rounded-full border border-[#1a1a18] transition-colors ${
              isFilled ? "bg-[#2b50ff]" : "bg-[#ece8dd]"
            }`}
          />
        );
      })}
    </div>
  );
}
