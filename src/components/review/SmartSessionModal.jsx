import { ExternalLink, Loader2, X } from "lucide-react";
import { useState } from "react";

const grades = [
  { grade: 1, label: "Again", className: "border-red-400/30 bg-red-400/10 text-red-100" },
  { grade: 2, label: "Hard", className: "border-yellow-400/30 bg-yellow-400/10 text-yellow-100" },
  { grade: 3, label: "Good", className: "border-cyan-400/30 bg-cyan-400/10 text-cyan-100" },
  { grade: 4, label: "Easy", className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100" },
];

export default function SmartSessionModal({ current, open, onClose, onGrade }) {
  const [revealed, setRevealed] = useState(false);
  const [grading, setGrading] = useState(false);
  const [startedAt, setStartedAt] = useState(Date.now());

  if (!open) return null;

  const handleGrade = async (grade) => {
    setGrading(true);
    try {
      await onGrade(grade, Date.now() - startedAt);
      setRevealed(false);
      setStartedAt(Date.now());
    } finally {
      setGrading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#101015] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-cyan-300">Smart Session</p>
            <h2 className="mt-1 break-words text-2xl font-semibold text-white">{current?.title || "Queue complete"}</h2>
          </div>
          <button aria-label="Close session" className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:text-white" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        {current ? (
          <>
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <div className="flex flex-wrap gap-2 text-xs text-zinc-300">
                {(current.pattern || []).map((tag) => <span className="rounded-lg bg-white/[0.06] px-2 py-1" key={tag}>{tag}</span>)}
              </div>
              {revealed ? (
                <div className="mt-4 space-y-3 text-sm text-zinc-300">
                  <p>Recall the approach, edge cases, complexity, and implementation details before grading.</p>
                  {current.sourceUrl ? (
                    <a className="inline-flex items-center gap-2 text-cyan-300 hover:text-cyan-200" href={current.sourceUrl} rel="noreferrer" target="_blank">
                      Open problem <ExternalLink size={14} />
                    </a>
                  ) : null}
                </div>
              ) : (
                <button className="mt-5 rounded-xl bg-[#b5a0e1] px-4 py-2 font-medium text-[#16121f]" onClick={() => setRevealed(true)} type="button">
                  Reveal
                </button>
              )}
            </div>

            {revealed ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {grades.map((item) => (
                  <button className={`rounded-xl border px-4 py-3 font-medium ${item.className}`} disabled={grading} key={item.grade} onClick={() => handleGrade(item.grade)} type="button">
                    {grading ? <Loader2 className="mx-auto animate-spin" size={18} /> : item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <div className="mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-6 text-center text-zinc-300">Session complete.</div>
        )}
      </div>
    </div>
  );
}
