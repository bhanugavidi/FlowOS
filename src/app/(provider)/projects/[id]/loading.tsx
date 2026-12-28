export default function ProjectDetailLoading() {
  return (
    <div
      className="flex flex-col gap-9 animate-pulse"
      aria-busy="true"
      aria-label="Loading project"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-3">
          <div className="h-12 w-64 rounded-[14px] bg-[#e0dbcf]" />
          <div className="h-5 w-72 rounded-full bg-[#e0dbcf]" />
        </div>
        <div className="h-11 w-48 rounded-full bg-[#e0dbcf]" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 h-[480px] rounded-[20px] border border-[#e0dbcf] bg-[#fffdf8]" />
        <div className="h-[560px] rounded-[20px] bg-[#1a1a18]/20" />
      </div>
    </div>
  );
}
