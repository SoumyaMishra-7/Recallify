import { Flame } from "lucide-react";

export default function StreakBadge({ streak = 0, best = 0 }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-xl border border-orange-400/20 bg-orange-400/10 px-3 py-2 text-sm text-orange-200">
      <Flame size={16} />
      <span>{streak} day streak</span>
      <span className="text-orange-200/60">Best {best}</span>
    </div>
  );
}
