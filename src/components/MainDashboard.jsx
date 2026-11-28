import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Flame,
  Gauge,
  GitBranch,
  Layers3,
  ListFilter,
  Pause,
  Play,
  Search,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Target,
  TimerReset,
  Trophy,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

const reviewQueue = [
  { id: "binary-search", title: "Binary Search", due: "Due Today", tone: "today", tag: "Arrays", confidence: 78 },
  { id: "dp-grid", title: "DP Grid", due: "Due Tomorrow", tone: "upcoming", tag: "DP", confidence: 46 },
  { id: "graph-bfs", title: "Graph BFS", due: "Overdue", tone: "overdue", tag: "Graphs", confidence: 39 },
];

const seedProblems = [
  {
    id: "two-sum",
    title: "Two Sum",
    topic: "Arrays",
    difficulty: "Easy",
    platform: "LeetCode",
    status: "Mastered",
    company: "Google",
    lastSolved: "Jul 02",
    level: "L4",
    confidence: 86,
    notes: "Watch complement map edge cases.",
    hints: "One pass hash map.",
    attempts: 3,
    history: "Good, Mastered, Mastered",
  },
  {
    id: "sliding-window-max",
    title: "Sliding Window Maximum",
    topic: "Queues",
    difficulty: "Hard",
    platform: "LeetCode",
    status: "Review",
    company: "Amazon",
    lastSolved: "Jun 29",
    level: "L2",
    confidence: 52,
    notes: "Deque invariants need one warm-up.",
    hints: "Maintain decreasing indices.",
    attempts: 5,
    history: "Again, Good, Review",
  },
  {
    id: "number-islands",
    title: "Number of Islands",
    topic: "Graphs",
    difficulty: "Medium",
    platform: "NeetCode",
    status: "Learning",
    company: "Meta",
    lastSolved: "Jun 30",
    level: "L3",
    confidence: 68,
    notes: "DFS boundary checks are stable.",
    hints: "Mutate grid or visited set.",
    attempts: 4,
    history: "Good, Good, Review",
  },
  {
    id: "coin-change",
    title: "Coin Change",
    topic: "DP",
    difficulty: "Medium",
    platform: "LeetCode",
    status: "Unsolved",
    company: "Microsoft",
    lastSolved: "Not solved",
    level: "L1",
    confidence: 31,
    notes: "Needs bottom-up recurrence practice.",
    hints: "Initialize dp[0] = 0.",
    attempts: 2,
    history: "Again, Again",
  },
];

const columns = ["Unsolved", "Learning", "Review", "Mastered"];
const weeklyBars = [
  { day: "Mon", solved: 2 },
  { day: "Tue", solved: 4 },
  { day: "Wed", solved: 1 },
  { day: "Thu", solved: 5 },
  { day: "Fri", solved: 3 },
  { day: "Sat", solved: 7 },
  { day: "Sun", solved: 4 },
];
const topicRadar = [
  { topic: "Arrays", score: 88 },
  { topic: "Graphs", score: 71 },
  { topic: "Trees", score: 64 },
  { topic: "DP", score: 42 },
  { topic: "Greedy", score: 69 },
  { topic: "Stacks", score: 76 },
];
const heatmap = Array.from({ length: 49 }, (_, index) => {
  const pattern = [0, 1, 2, 3, 1, 4, 2, 0, 3, 2, 4, 1, 0, 2];
  return pattern[index % pattern.length];
});

const filters = {
  topic: ["All Topics", "Arrays", "Queues", "Graphs", "DP"],
  difficulty: ["All Difficulty", "Easy", "Medium", "Hard"],
  platform: ["All Platforms", "LeetCode", "NeetCode"],
  status: ["All Status", "Unsolved", "Learning", "Review", "Mastered"],
  company: ["All Companies", "Google", "Amazon", "Meta", "Microsoft"],
};

function RingProgress({ value }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative grid h-36 w-36 place-items-center">
      <svg className="-rotate-90" height="128" width="128" viewBox="0 0 128 128">
        <circle cx="64" cy="64" fill="none" r={radius} stroke="rgba(255,255,255,.09)" strokeWidth="12" />
        <motion.circle
          animate={{ strokeDashoffset: offset }}
          cx="64"
          cy="64"
          fill="none"
          initial={{ strokeDashoffset: circumference }}
          r={radius}
          stroke="url(#goalGradient)"
          strokeDasharray={circumference}
          strokeLinecap="round"
          strokeWidth="12"
          transition={{ duration: 1, ease: "easeOut" }}
        />
        <defs>
          <linearGradient id="goalGradient" x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#ad96db" />
            <stop offset="0.52" stopColor="#818cf8" />
            <stop offset="1" stopColor="#34d399" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-black text-white">{Math.round(value)}%</p>
        <p className="text-xs text-slate-500">3 today</p>
      </div>
    </div>
  );
}

function Confetti({ active }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
      {Array.from({ length: 18 }, (_, index) => (
        <span
          className="confetti-piece"
          key={index}
          style={{
            left: `${12 + ((index * 17) % 76)}%`,
            background: ["#ad96db", "#a78bfa", "#34d399", "#f59e0b"][index % 4],
            animationDelay: `${index * 28}ms`,
          }}
        />
      ))}
    </div>
  );
}

function DashboardCard({ children, className = "" }) {
  return (
    <motion.article
      className={`glass dashboard-card rounded-xl p-4 shadow-[0_24px_80px_-42px_rgba(173, 150, 219,.55)] ${className}`}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.article>
  );
}

function TodayMission({ completed, setCompleted, focusActive, setFocusActive }) {
  const progress = Math.min(100, (completed / 3) * 100);
  const complete = completed >= 3;

  return (
    <DashboardCard className={`relative overflow-hidden ${complete ? "success-glow" : ""}`}>
      <Confetti active={complete} />
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">
            <Target className="h-4 w-4" />
            Today&apos;s Mission
          </div>
          <h1 className="mt-4 text-3xl font-black text-white">3 problems today</h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
            Review priority work first, then finish one fresh problem while confidence is high.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-300/30 bg-orange-400/10 px-3 py-1.5 text-sm font-semibold text-orange-100">
              <Flame className="h-4 w-4 text-orange-300" />
              12 day streak
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-3 py-1.5 text-sm text-cyan-100">
              <Sparkles className="h-4 w-4" />
              AI: Revise Sliding Window today before DP
            </span>
          </div>
        </div>
        <RingProgress value={progress} />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-300 px-4 py-3 text-sm font-black text-slate-950 transition hover:bg-cyan-200"
          type="button"
          onClick={() => setFocusActive((value) => !value)}
        >
          {focusActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-slate-950" />}
          Start Focus Session
        </button>
        <button
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-slate-200 transition hover:border-emerald-300/40 hover:text-emerald-100"
          type="button"
          onClick={() => setCompleted((value) => Math.min(3, value + 1))}
        >
          <CheckCircle2 className="h-4 w-4" />
          Mark Done
        </button>
      </div>
    </DashboardCard>
  );
}

function ReviewQueue() {
  const [flipped, setFlipped] = useState({});
  const toneClass = {
    overdue: "border-rose-400/35 bg-rose-500/10 shadow-[0_0_28px_-12px_rgba(244,63,94,.9)]",
    today: "border-violet-300/35 bg-violet-500/10 shadow-[0_0_28px_-12px_rgba(173, 150, 219,.95)]",
    upcoming: "border-sky-300/35 bg-sky-500/10 shadow-[0_0_28px_-12px_rgba(56,189,248,.9)]",
  };

  return (
    <DashboardCard>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">Spaced Review Queue</h2>
          <p className="mt-1 text-sm text-slate-500">Due order</p>
        </div>
        <CalendarClock className="h-5 w-5 text-violet-200" />
      </div>
      <div className="mt-5 space-y-3">
        {reviewQueue.map((item) => (
          <motion.div
            animate={{ rotateY: flipped[item.id] ? 180 : 0 }}
            className={`review-flip rounded-xl border p-3 ${toneClass[item.tone]}`}
            key={item.id}
            transition={{ duration: 0.45 }}
          >
            <div className="review-face">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-white">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.due}</p>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-slate-200">{item.tag}</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {["Again", "Good", "Mastered"].map((action) => (
                  <button
                    className="rounded-lg border border-white/10 bg-black/20 px-2 py-2 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/40 hover:text-white"
                    key={action}
                    type="button"
                    onClick={() => setFlipped((value) => ({ ...value, [item.id]: true }))}
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>
            <div className="review-back">
              <CheckCircle2 className="h-5 w-5 text-emerald-300" />
              <span className="text-sm font-bold text-white">Logged</span>
            </div>
          </motion.div>
        ))}
      </div>
    </DashboardCard>
  );
}

function StreakCard() {
  return (
    <DashboardCard>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-200">Streak</p>
          <p className="mt-2 text-4xl font-black text-white">12</p>
          <p className="mt-1 text-sm text-slate-500">Best: 21 days</p>
        </div>
        <div className="grid h-16 w-16 place-items-center rounded-xl border border-orange-300/30 bg-orange-400/10">
          <Flame className="h-8 w-8 text-orange-300" />
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-sky-300/20 bg-sky-400/10 p-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-sky-100">
          <Snowflake className="h-4 w-4" />
          Streak freeze available
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-400">1 saved day remains this month.</p>
      </div>
    </DashboardCard>
  );
}

function ProblemCard({ problem, onDragStart }) {
  const [open, setOpen] = useState(false);
  const difficulty = {
    Easy: "border-emerald-300/30 bg-emerald-400/10 text-emerald-200",
    Medium: "border-amber-300/30 bg-amber-400/10 text-amber-200",
    Hard: "border-rose-300/30 bg-rose-400/10 text-rose-200",
  }[problem.difficulty];

  return (
    <motion.div
      className="new-problem-shimmer rounded-xl border border-white/10 bg-black/25 p-3 transition hover:border-cyan-300/40"
      draggable
      layout
      onDragStart={(event) => onDragStart(event, problem.id)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">{problem.title}</p>
          <p className="mt-1 text-xs text-slate-500">{problem.platform} · {problem.company}</p>
        </div>
        <span className={`rounded-full border px-2 py-1 text-[11px] font-bold ${difficulty}`}>{problem.difficulty}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-300">
        <span className="rounded-md bg-white/5 px-2 py-1">{problem.topic}</span>
        <span className="rounded-md bg-white/5 px-2 py-1">{problem.level}</span>
        <span className="rounded-md bg-white/5 px-2 py-1">{problem.lastSolved}</span>
      </div>
      <div className="mt-3">
        <div className="mb-1 flex justify-between text-[11px] text-slate-500">
          <span>Confidence</span>
          <span>{problem.confidence}%</span>
        </div>
        <input className="dashboard-slider w-full" max="100" min="0" readOnly type="range" value={problem.confidence} />
      </div>
      <button
        className="mt-3 flex w-full items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        Details
        <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
          >
            <div className="mt-3 grid gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs leading-5 text-slate-400">
              <p><span className="font-semibold text-slate-200">Notes:</span> {problem.notes}</p>
              <p><span className="font-semibold text-slate-200">Hints:</span> {problem.hints}</p>
              <p><span className="font-semibold text-slate-200">Attempts:</span> {problem.attempts}</p>
              <p><span className="font-semibold text-slate-200">History:</span> {problem.history}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ProblemBank({ problems, setProblems }) {
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState({
    topic: "All Topics",
    difficulty: "All Difficulty",
    platform: "All Platforms",
    status: "All Status",
    company: "All Companies",
  });

  const filteredProblems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return problems.filter((problem) => {
      const textMatch = !term || [problem.title, problem.topic, problem.platform, problem.company].join(" ").toLowerCase().includes(term);
      const filterMatch = Object.entries(activeFilters).every(([key, value]) => value.startsWith("All") || problem[key] === value);
      return textMatch && filterMatch;
    });
  }, [activeFilters, problems, search]);

  const onDragStart = (event, id) => {
    event.dataTransfer.setData("text/problem-id", id);
  };

  const onDrop = (event, status) => {
    const id = event.dataTransfer.getData("text/problem-id");
    setProblems((items) => items.map((item) => (item.id === id ? { ...item, status } : item)));
  };

  return (
    <DashboardCard className="xl:col-span-2">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">Problem Bank</h2>
          <p className="mt-1 text-sm text-slate-500">Search, filter, and move work through your review loop.</p>
        </div>
        <label className="relative w-full xl:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-200" />
          <input
            className="w-full rounded-lg border border-white/10 bg-black/25 py-3 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50"
            placeholder="Search problems"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-5">
        {Object.entries(filters).map(([key, options]) => (
          <label className="relative" key={key}>
            <ListFilter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <select
              className="w-full rounded-lg border border-white/10 bg-black/25 py-2.5 pl-9 pr-2 text-xs text-slate-200 outline-none focus:border-cyan-300/50"
              value={activeFilters[key]}
              onChange={(event) => setActiveFilters((value) => ({ ...value, [key]: event.target.value }))}
            >
              {options.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="mt-5 grid gap-3 lg:grid-cols-4">
        {columns.map((status) => (
          <div
            className="min-h-72 rounded-xl border border-white/10 bg-white/[0.025] p-3"
            key={status}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => onDrop(event, status)}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200">{status}</h3>
              <span className="rounded-full bg-white/5 px-2 py-1 text-xs text-slate-500">
                {filteredProblems.filter((problem) => problem.status === status).length}
              </span>
            </div>
            <div className="grid gap-3">
              {filteredProblems.filter((problem) => problem.status === status).map((problem) => (
                <ProblemCard key={problem.id} problem={problem} onDragStart={onDragStart} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
}

function FocusTimer({ active }) {
  const [seconds, setSeconds] = useState(25 * 60);

  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => setSeconds((value) => (value > 0 ? value - 1 : 25 * 60)), 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainingSeconds = String(seconds % 60).padStart(2, "0");

  return (
    <DashboardCard>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Focus Mode</h2>
        <TimerReset className="h-5 w-5 text-emerald-200" />
      </div>
      <div className="mt-6 grid place-items-center">
        <div className={`breathing-circle ${active ? "is-active" : ""}`}>
          <Clock3 className="h-7 w-7 text-cyan-100" />
          <span>{minutes}:{remainingSeconds}</span>
        </div>
      </div>
    </DashboardCard>
  );
}

function ProgressPanel() {
  return (
    <DashboardCard className="xl:col-span-2">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">Progress Timeline</h2>
          <p className="mt-1 text-sm text-slate-500">Strongest in Arrays, weakest in DP.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-sm text-emerald-100">
          <Trophy className="h-4 w-4" />
          78% mastery
        </div>
      </div>
      <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_18rem]">
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <div className="grid grid-cols-7 gap-2">
            {heatmap.map((level, index) => (
              <motion.span
                className={`heat-cell level-${level}`}
                key={index}
                whileHover={{ scale: 1.22 }}
              />
            ))}
          </div>
          <div className="mt-5 h-40">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart data={weeklyBars}>
                <Tooltip contentStyle={{ background: "#14131a", border: "1px solid rgba(255,255,255,.12)", borderRadius: 8 }} />
                <Bar dataKey="solved" fill="#ad96db" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <ResponsiveContainer height={250} width="100%">
            <RadarChart data={topicRadar}>
              <PolarGrid stroke="rgba(255,255,255,.12)" />
              <PolarAngleAxis dataKey="topic" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Radar dataKey="score" fill="#8b5cf6" fillOpacity={0.28} stroke="#a78bfa" strokeWidth={2} />
              <Tooltip contentStyle={{ background: "#14131a", border: "1px solid rgba(255,255,255,.12)", borderRadius: 8 }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </DashboardCard>
  );
}

function CommandPalette({ open, setOpen, problems }) {
  const [query, setQuery] = useState("");
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return problems.slice(0, 4);
    return problems.filter((problem) => [problem.title, problem.topic, problem.company].join(" ").toLowerCase().includes(term)).slice(0, 5);
  }, [problems, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 grid place-items-start bg-black/55 px-4 pt-24 backdrop-blur-sm"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          onMouseDown={() => setOpen(false)}
        >
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto w-full max-w-2xl rounded-xl border border-white/10 bg-slate-950/95 p-3 shadow-2xl"
            exit={{ opacity: 0, y: -12 }}
            initial={{ opacity: 0, y: -12 }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <label className="relative block">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-cyan-200" />
              <input
                autoFocus
                className="w-full rounded-lg border border-white/10 bg-black/30 py-4 pl-12 pr-4 text-sm text-white outline-none focus:border-cyan-300/50"
                placeholder="Search problems"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <div className="mt-3 grid gap-2">
              {matches.map((problem) => (
                <button
                  className="flex items-center justify-between rounded-lg px-3 py-3 text-left transition hover:bg-white/5"
                  key={problem.id}
                  type="button"
                  onClick={() => setOpen(false)}
                >
                  <span>
                    <span className="block text-sm font-bold text-white">{problem.title}</span>
                    <span className="text-xs text-slate-500">{problem.topic} · {problem.status}</span>
                  </span>
                  <Zap className="h-4 w-4 text-cyan-200" />
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function MainDashboard({ onNavigate }) {
  const [completed, setCompleted] = useState(2);
  const [focusActive, setFocusActive] = useState(false);
  const [problems, setProblems] = useState(seedProblems);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      className="dashboard-shell"
      initial={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.35 }}
    >
      <CommandPalette open={paletteOpen} problems={problems} setOpen={setPaletteOpen} />

      <header className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200">Recallify Dashboard</p>
          <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">DSA command center</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-300/40 hover:text-white"
            type="button"
            onClick={() => setPaletteOpen(true)}
          >
            <Search className="h-4 w-4" />
            Search problems
          </button>
          <button
            className="inline-flex items-center gap-2 rounded-lg border border-violet-300/25 bg-violet-400/10 px-4 py-3 text-sm font-semibold text-violet-100 transition hover:border-violet-200/50"
            type="button"
            onClick={() => onNavigate?.("spaced-review")}
          >
            <Brain className="h-4 w-4" />
            Review Queue
          </button>
          <div className="inline-flex items-center gap-2 rounded-lg border border-orange-300/25 bg-orange-400/10 px-4 py-3 text-sm font-bold text-orange-100">
            <Flame className="h-4 w-4" />
            12
          </div>
        </div>
      </header>

      <section className="grid gap-4 xl:grid-cols-[1.25fr_.82fr_.55fr]">
        <TodayMission completed={completed} focusActive={focusActive} setCompleted={setCompleted} setFocusActive={setFocusActive} />
        <ReviewQueue />
        <StreakCard />
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
        <ProblemBank problems={problems} setProblems={setProblems} />
        <div className="grid gap-4">
          <FocusTimer active={focusActive} />
          <DashboardCard>
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-lg border border-emerald-300/25 bg-emerald-400/10">
                <ShieldCheck className="h-5 w-5 text-emerald-200" />
              </div>
              <div>
                <h2 className="font-bold text-white">AI Suggestion</h2>
                <p className="mt-1 text-sm leading-6 text-slate-400">Revise Sliding Window today before DP.</p>
              </div>
            </div>
          </DashboardCard>
          <DashboardCard>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-white">Review Mix</h2>
                <p className="mt-1 text-sm text-slate-500">Again 1 · Good 4 · Mastered 2</p>
              </div>
              <Gauge className="h-5 w-5 text-cyan-200" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[31, 58, 82].map((value, index) => (
                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-center" key={value}>
                  <p className="text-lg font-black text-white">{value}%</p>
                  <p className="text-[11px] text-slate-500">{["Again", "Good", "Mastered"][index]}</p>
                </div>
              ))}
            </div>
          </DashboardCard>
        </div>
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
        <ProgressPanel />
        <DashboardCard>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Topic Focus</h2>
            <Layers3 className="h-5 w-5 text-violet-200" />
          </div>
          <div className="mt-5 space-y-4">
            {[
              ["Arrays", 88, "bg-emerald-300"],
              ["Graphs", 71, "bg-cyan-300"],
              ["DP", 42, "bg-rose-300"],
              ["Greedy", 69, "bg-violet-300"],
            ].map(([topic, value, color]) => (
              <div key={topic}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-semibold text-slate-200">{topic}</span>
                  <span className="text-slate-500">{value}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/10">
                  <motion.div className={`h-2 rounded-full ${color}`} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8 }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-cyan-300/20 bg-cyan-400/10 p-3 text-sm leading-6 text-cyan-50">
            <GitBranch className="mb-2 h-4 w-4" />
            Arrays are stable. DP needs two medium reps before the next mock.
          </div>
        </DashboardCard>
      </section>
    </motion.section>
  );
}
