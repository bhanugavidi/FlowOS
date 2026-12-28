export default function ProviderLoading() {
  return (
    <div
      className="flex flex-col gap-10 animate-pulse"
      aria-busy="true"
      aria-label="Loading workspace"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-3">
          <div className="h-14 w-64 rounded-[14px] bg-[#e0dbcf]" />
          <div className="h-5 w-80 rounded-full bg-[#e0dbcf]" />
        </div>
        <div className="h-12 w-72 rounded-full bg-[#e0dbcf]" />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-[150px] rounded-[20px] bg-[#2b50ff]/35" />
        <div className="h-[150px] rounded-[20px] border border-[#e0dbcf] bg-[#fffdf8]" />
        <div className="h-[150px] rounded-[20px] border border-[#e0dbcf] bg-[#fffdf8]" />
        <div className="h-[150px] rounded-[20px] bg-[#1a1a18]/20" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 h-80 rounded-[20px] border border-[#e0dbcf] bg-[#fffdf8]" />
        <div className="h-80 rounded-[20px] bg-[#1a1a18]/15" />
      </div>
    </div>
  );
}
