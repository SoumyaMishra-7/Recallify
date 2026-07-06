export default function StatCard({ icon: Icon, label, value, detail, accent = "text-cyan-300" }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111827]/85 p-5 shadow-xl">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-zinc-400">{label}</p>
          <div className="mt-3 text-4xl font-semibold tracking-normal text-white">{value}</div>
          {detail ? <p className="mt-2 text-sm text-zinc-400">{detail}</p> : null}
        </div>
        {Icon ? (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
            <Icon className={accent} size={20} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
