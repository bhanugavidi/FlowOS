export default function PortalLoading() {
  return (
    <div
      className="flex flex-col gap-9 animate-pulse"
      aria-busy="true"
      aria-label="Loading client portal"
    >
      <div className="space-y-3">
        <div className="h-12 w-64 rounded-[14px] bg-[#e0dbcf]" />
        <div className="h-5 w-52 rounded-full bg-[#e0dbcf]" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-5">
          <div className="h-36 rounded-[20px] border border-[#e0dbcf] bg-[#fffdf8]" />
          <div className="h-44 rounded-[20px] border border-[#e0dbcf] bg-[#fffdf8]" />
          <div className="h-44 rounded-[20px] border border-[#e0dbcf] bg-[#fffdf8]" />
        </div>
        <div className="h-[560px] rounded-[20px] bg-[#1a1a18]/20" />
      </div>
    </div>
  );
}
