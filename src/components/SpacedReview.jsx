import { useCallback, useEffect, useRef, useState } from "react";
import { Brain, Clock3, Flame, Loader2, Target, TriangleAlert } from "lucide-react";
import MemoryDecayHeatmap from "./review/MemoryDecayHeatmap";
import RevisionQueueList from "./review/RevisionQueueList";
import SmartSessionModal from "./review/SmartSessionModal";
import StatCard from "./review/StatCard";
import StreakBadge from "./review/StreakBadge";
import { getReviewHeatmap, getReviewQueue, getReviewStats } from "../spacedReview/reviewApi";
import { useReviewQueue } from "../spacedReview/useReviewQueue";

const emptyMetrics = {
  retention: 0,
  totalTimeSpent: 0,
  completedRevisions: 0,
  plannedRevisions: 0,
  goalCompletion: 0,
  currentStreak: 0,
  bestStreak: 0,
  totalRevisions: 0,
  activeDays: 0,
};

function formatMinutes(minutes) {
  if (!minutes) return "0m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export default function SpacedReview() {
  const [loading, setLoading] = useState(true);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [error, setError] = useState("");
  const [heatmap, setHeatmap] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [metrics, setMetrics] = useState(emptyMetrics);
  const { current, queue, reset, gradeCurrent } = useReviewQueue([]);

  const requestVersion = useRef(0);
  const loadData = useCallback(async (signal) => {
    const version = ++requestVersion.current;
    setError("");
    try {
      const [queueData, heatmapData, statsData] = await Promise.all([
        getReviewQueue(signal, 100),
        getReviewHeatmap(signal, 90),
        getReviewStats(signal),
      ]);
      if (signal?.aborted || version !== requestVersion.current) return;
      reset(queueData.queue || []);
      setUpcoming(queueData.upcoming || []);
      setHeatmap(heatmapData.heatmap || []);
      setMetrics({ ...emptyMetrics, ...(statsData.metrics || {}) });
    } catch (nextError) {
      if (version === requestVersion.current && nextError.name !== "AbortError") setError(nextError.message || "Unable to load spaced review data.");
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [reset]);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  useEffect(() => {
    const handleChanged = () => loadData();
    window.addEventListener("analytics:changed", handleChanged);
    const timer = window.setInterval(handleChanged, 60000);
    return () => { window.clearInterval(timer); window.removeEventListener("analytics:changed", handleChanged); };
  }, [loadData]);

  const handleGrade = async (grade, timeSpentMs) => {
    await gradeCurrent(grade, timeSpentMs);
    await loadData();
  };

  return (
    <div className="min-h-screen bg-[#101015] text-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10">
              <Brain className="text-cyan-300" />
            </div>
            <div>
              <h1 className="text-3xl font-semibold tracking-normal">Spaced Review</h1>
              <p className="mt-1 text-sm text-zinc-400">Adaptive scheduling for your solved DSA problems</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <StreakBadge best={metrics.bestStreak} streak={metrics.currentStreak} />
            <button
              className="rounded-xl bg-[#b5a0e1] px-4 py-2 font-medium text-[#16121f] hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={loading || queue.length === 0}
              onClick={() => setSessionOpen(true)}
              type="button"
            >
              Start Smart Session
            </button>
          </div>
        </div>

        {error ? (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
            <TriangleAlert size={18} />
            {error}
          </div>
        ) : null}

        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Brain} label="Total Retention" value={`${metrics.retention}%`} detail={`${metrics.totalRevisions} graded cards`} />
          <StatCard icon={Clock3} label="Total Time" value={formatMinutes(metrics.totalTimeSpent)} detail="Logged during review" accent="text-emerald-300" />
          <StatCard icon={Target} label="Goal Completion" value={`${metrics.goalCompletion}%`} detail={`${metrics.completedRevisions} / ${metrics.plannedRevisions} today`} />
          <StatCard icon={Flame} label="Consistency" value={metrics.currentStreak} detail={`Best streak ${metrics.bestStreak}`} accent="text-orange-300" />
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
          <section className="rounded-2xl border border-white/10 bg-[#191820]/85 p-5">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">Revision Queue</h2>
                <p className="mt-1 text-sm text-zinc-400">Sorted by due date and retrievability</p>
              </div>
              {loading ? <Loader2 className="animate-spin text-cyan-300" size={20} /> : <span className="text-sm text-zinc-400">{queue.length} due</span>}
            </div>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((item) => <div className="h-24 animate-pulse rounded-2xl bg-white/[0.04]" key={item} />)}
              </div>
            ) : (
              <RevisionQueueList queue={queue} />
            )}
            {upcoming.length > 0 && <div className="mt-8 border-t border-white/10 pt-5"><h3 className="text-lg font-semibold">Upcoming reviews</h3><div className="mt-3 space-y-2">{upcoming.map(card => <div key={card.cardId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[.035] p-3 text-sm"><span>{card.title}</span><span className="text-zinc-400">{new Date(card.due).toLocaleString()}</span></div>)}</div></div>}
          </section>

          <aside className="rounded-2xl border border-white/10 bg-[#191820]/85 p-5">
            <MemoryDecayHeatmap cells={heatmap} />
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-sm leading-6 text-zinc-400">
              Retrievability is computed at read time from stability and the last review date, so the chart does not depend on stale stored memory scores.
            </div>
          </aside>
        </div>
      </div>

      <SmartSessionModal current={current} onClose={() => setSessionOpen(false)} onGrade={handleGrade} open={sessionOpen} />
    </div>
  );
}
