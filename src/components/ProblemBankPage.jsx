import React, { memo, useCallback, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Flame,
  Loader2,
  Play,
  Plus,
  RefreshCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import ErrorBoundary from "../problemBank/components/ErrorBoundary";
import ProblemModal from "../problemBank/components/ProblemModal";
import Toast from "../problemBank/components/Toast";
import { useDebouncedValue } from "../problemBank/hooks/useDebouncedValue";
import { useProblems } from "../problemBank/hooks/useProblems";
import { createProblem, deleteProblem, getSmartSession, reviseProblem, updateProblem } from "../problemBank/services/problemApi";

const allOption = "All";
const difficulties = [allOption, "Easy", "Medium", "Hard"];
const statuses = [allOption, "Unsolved", "In Progress", "Solved", "Review"];
const basePlatforms = [allOption, "LeetCode", "Codeforces", "CodeChef", "AtCoder", "GeeksForGeeks", "Other"];

const dateFormatter = new Intl.DateTimeFormat("en", { month: "short", day: "2-digit", year: "numeric" });

function formatDate(value) {
  if (!value) return "Not revised";
  return dateFormatter.format(new Date(value));
}

function difficultyClass(difficulty) {
  if (difficulty === "Easy") return "border-emerald-300/20 bg-emerald-300/10 text-emerald-100";
  if (difficulty === "Medium") return "border-amber-300/20 bg-amber-300/10 text-amber-100";
  return "border-rose-300/20 bg-rose-300/10 text-rose-100";
}

function statusIcon(status) {
  return status === "Solved" ? <CheckCircle2 className="h-4 w-4 text-emerald-300" /> : <XCircle className="h-4 w-4 text-rose-300" />;
}

const ProblemCard = memo(function ProblemCard({ problem, onEdit, onDelete, onRevise }) {
  return (
    <motion.article
      layout
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-xl p-4 shadow-2xl transition hover:border-cyan-400/40"
      exit={{ opacity: 0, y: 16 }}
      initial={{ opacity: 0, y: 16 }}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">{problem.platform}</span>
            <span className={`rounded-full border px-3 py-1 text-xs ${difficultyClass(problem.difficulty)}`}>{problem.difficulty}</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
              {statusIcon(problem.status)}
              {problem.status}
            </span>
            {problem.isImportant && <Star className="h-4 w-4 fill-amber-300 text-amber-300" />}
          </div>

          <div className="mt-4 flex items-start gap-3">
            <a className="group min-w-0 text-lg font-bold text-white hover:text-cyan-100" href={problem.problemLink} rel="noreferrer" target="_blank">
              <span className="break-words">{problem.title}</span>
              <ExternalLink className="ml-2 inline h-4 w-4 opacity-60 transition group-hover:opacity-100" />
            </a>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {problem.topicTags.map((tag) => (
              <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300" key={`${problem._id}-${tag}`}>
                {tag}
              </span>
            ))}
            {problem.topicTags.length === 0 && <span className="text-xs text-slate-500">No topics tagged</span>}
          </div>

          {problem.notes && <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-400">{problem.notes}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs text-slate-400 sm:grid-cols-4 lg:w-[28rem]">
          <Metric icon={CalendarClock} label="Solved" value={formatDate(problem.solvedAt)} />
          <Metric icon={RefreshCcw} label="Revisions" value={problem.revisionCount || 0} />
          <Metric icon={Flame} label="Times Solved" value={problem.timesSolved || 0} />
          <Metric icon={CalendarClock} label="Last Review" value={formatDate(problem.lastRevisedAt)} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/15" onClick={() => onRevise(problem)} type="button">
          <RefreshCcw className="h-4 w-4" />
          Revised
        </button>
        <button className="rounded-lg border border-white/10 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white" onClick={() => onEdit(problem)} type="button" aria-label={`Edit ${problem.title}`}>
          <Edit3 className="h-4 w-4" />
        </button>
        <button className="rounded-lg border border-rose-400/20 p-2 text-rose-200 transition hover:bg-rose-400/10" onClick={() => onDelete(problem)} type="button" aria-label={`Delete ${problem.title}`}>
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </motion.article>
  );
});

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
      <div className="mb-2 flex items-center gap-2 text-slate-500">
        <Icon className="h-3.5 w-3.5" />
        <span>{label}</span>
      </div>
      <div className="truncate font-semibold text-slate-200">{value}</div>
    </div>
  );
}

function FilterSelect({ label, value, options, onChange }) {
  return (
    <label className="min-w-0">
      <span className="sr-only">{label}</span>
      <select className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white outline-none backdrop-blur-xl transition focus:border-cyan-300" onChange={(event) => onChange(event.target.value)} value={value}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option === "All" ? label : option}
          </option>
        ))}
      </select>
    </label>
  );
}

function EmptyState({ onAdd }) {
  return (
    <section className="glass flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-cyan-400/20 p-10 text-center">
      <div className="rounded-2xl bg-cyan-500/10 p-5">
        <Sparkles className="h-10 w-10 text-cyan-300" />
      </div>

      <h2 className="mt-6 text-2xl font-bold text-white">No Questions Added Yet</h2>

      <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">
        Start building your personal DSA problem bank by adding questions, tracking revisions, and organizing topics for practice.
      </p>

      <button className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-bold text-white" onClick={onAdd} type="button">
        <Plus className="h-4 w-4" />
        Add Problem
      </button>
    </section>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <div className="glass animate-pulse rounded-xl p-5" key={item}>
          <div className="h-4 w-40 rounded bg-white/10"></div>
          <div className="mt-5 h-6 w-2/3 rounded bg-white/10"></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            {[1, 2, 3, 4].map((metric) => (
              <div className="h-16 rounded-lg bg-white/10" key={metric}></div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function SmartSessionPanel({ open, loading, problems, onClose, onRevise }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          animate={{ opacity: 1, x: 0 }}
          className="fixed bottom-0 right-0 top-0 z-50 w-full max-w-xl overflow-y-auto border-l border-white/10 bg-slate-950/90 p-5 backdrop-blur-2xl sm:p-6"
          exit={{ opacity: 0, x: 40 }}
          initial={{ opacity: 0, x: 40 }}
        >
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.24em] text-cyan-300">Smart Practice</p>
              <h2 className="mt-2 text-2xl font-bold text-white">Practice Session</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">Balanced by difficulty, age, revision history, and unresolved status.</p>
            </div>
            <button aria-label="Close smart session" className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/10 hover:text-white" onClick={onClose} type="button">
              <X className="h-5 w-5" />
            </button>
          </div>

          {loading && <SkeletonList />}

          {!loading && problems.length === 0 && (
            <div className="glass rounded-xl p-6 text-center text-sm text-slate-400">Add problems first to generate a smart practice session.</div>
          )}

          {!loading && problems.length > 0 && (
            <div className="space-y-3">
              {problems.map((problem, index) => (
                <article className="glass rounded-xl p-4" key={problem._id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-cyan-300">#{index + 1}</p>
                      <h3 className="mt-2 font-semibold text-white">{problem.title}</h3>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-xs ${difficultyClass(problem.difficulty)}`}>{problem.difficulty}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300">{problem.platform}</span>
                    {problem.topicTags.slice(0, 3).map((tag) => (
                      <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300" key={`${problem._id}-${tag}`}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <a className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10" href={problem.problemLink} rel="noreferrer" target="_blank">
                      Open
                    </a>
                    <button className="rounded-lg bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-400/15" onClick={() => onRevise(problem)} type="button">
                      Mark Revised
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function ProblemBankPageContent() {
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState(allOption);
  const [topic, setTopic] = useState(allOption);
  const [platform, setPlatform] = useState(allOption);
  const [status, setStatus] = useState(allOption);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProblem, setEditingProblem] = useState(null);
  const [toast, setToast] = useState(null);
  const [smartOpen, setSmartOpen] = useState(false);
  const [smartLoading, setSmartLoading] = useState(false);
  const [smartProblems, setSmartProblems] = useState([]);
  const debouncedSearch = useDebouncedValue(search, 300);

  const filters = useMemo(
    () => ({ search: debouncedSearch, difficulty, topic, platform, status }),
    [debouncedSearch, difficulty, platform, status, topic],
  );

  const { problems, facets, loading, error, refresh } = useProblems(filters);

  const platformOptions = useMemo(() => [...new Set([...basePlatforms, ...(facets.platforms || [])])], [facets.platforms]);
  const topicOptions = useMemo(() => [allOption, ...(facets.topics || [])], [facets.topics]);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const handleAdd = () => {
    setEditingProblem(null);
    setModalOpen(true);
  };

  const handleSubmit = async (payload) => {
    if (editingProblem?._id) {
      await updateProblem(editingProblem._id, payload);
      showToast("Problem updated.");
    } else {
      await createProblem(payload);
      showToast("Problem added.");
    }
    await refresh();
  };

  const handleDelete = async (problem) => {
    if (!window.confirm(`Delete "${problem.title}" from your Problem Bank?`)) return;
    await deleteProblem(problem._id);
    showToast("Problem deleted.");
    await refresh();
  };

  const handleRevise = async (problem) => {
    await reviseProblem(problem._id);
    showToast("Revision recorded.");
    await refresh();
    if (smartOpen) {
      const data = await getSmartSession();
      setSmartProblems(data.problems || []);
    }
  };

  const handleSmartSession = async () => {
    setSmartOpen(true);
    setSmartLoading(true);
    try {
      const data = await getSmartSession();
      setSmartProblems(data.problems || []);
    } catch (smartError) {
      showToast(smartError.message || "Unable to generate practice session.", "error");
      setSmartProblems([]);
    } finally {
      setSmartLoading(false);
    }
  };

  const activeFilters = [difficulty, topic, platform, status].some((value) => value !== allOption) || Boolean(search);
  const clearFilters = () => {
    setSearch("");
    setDifficulty(allOption);
    setTopic(allOption);
    setPlatform(allOption);
    setStatus(allOption);
  };

  return (
    <div className="pb-28">
      <section className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.28em] text-cyan-300">Revision Repository</p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">Problem Bank</h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Organize and manage your DSA questions from one focused workspace.</p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />

            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-12 pr-4 text-sm text-white outline-none backdrop-blur-xl transition placeholder:text-slate-600 focus:border-cyan-300"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search problems..."
              value={search}
            />
          </label>

          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-bold text-white" onClick={handleAdd} type="button">
            <Plus className="h-4 w-4" />
            Add Problem
          </button>
        </div>
      </section>

      <section className="glass mb-5 grid gap-3 rounded-xl p-3 sm:grid-cols-2 xl:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <FilterSelect label="Difficulty" onChange={setDifficulty} options={difficulties} value={difficulty} />
        <FilterSelect label="Topic" onChange={setTopic} options={topicOptions} value={topic} />
        <FilterSelect label="Platform" onChange={setPlatform} options={platformOptions} value={platform} />
        <FilterSelect label="Solved Status" onChange={setStatus} options={statuses} value={status} />
        <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40" disabled={!activeFilters} onClick={clearFilters} type="button">
          <X className="h-4 w-4" />
          Clear
        </button>
      </section>

      {error && (
        <section className="glass mb-5 rounded-xl border-rose-400/30 p-4 text-sm text-rose-100">
          {error} Start the API server with <span className="font-semibold text-white">npm run server</span> and make sure MongoDB is running.
        </section>
      )}

      {loading && <SkeletonList />}

      {!loading && !error && problems.length === 0 && <EmptyState onAdd={handleAdd} />}

      {!loading && !error && problems.length > 0 && (
        <motion.section className="space-y-4" layout>
          <AnimatePresence mode="popLayout">
            {problems.map((problem) => (
              <ProblemCard
                key={problem._id}
                onDelete={handleDelete}
                onEdit={(nextProblem) => {
                  setEditingProblem(nextProblem);
                  setModalOpen(true);
                }}
                onRevise={handleRevise}
                problem={problem}
              />
            ))}
          </AnimatePresence>
        </motion.section>
      )}

      <div className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 lg:left-[calc(50%+4rem)]">
        <motion.button
          className="glass relative w-full overflow-hidden rounded-2xl px-6 py-4 text-sm font-bold text-white shadow-2xl disabled:cursor-not-allowed disabled:opacity-60"
          disabled={smartLoading}
          onClick={handleSmartSession}
          type="button"
          whileHover={{ scale: 1.03, y: -2 }}
          whileTap={{ scale: 0.98 }}
        >
          <span className="absolute inset-x-8 bottom-0 h-px bg-cyan-300 shadow-[0_0_24px_6px_rgba(173, 150, 219,0.55)]"></span>

          <span className="relative flex items-center justify-center gap-3">
            {smartLoading ? <Loader2 className="h-5 w-5 animate-spin text-cyan-200" /> : <Play className="h-5 w-5 fill-cyan-200 text-cyan-200" />}
            Start Smart Practice Session
            <ArrowUpRight className="h-4 w-4 text-cyan-200" />
          </span>
        </motion.button>
      </div>

      <ProblemModal
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        open={modalOpen}
        problem={editingProblem}
        topicSuggestions={facets.topics || []}
      />

      <SmartSessionPanel loading={smartLoading} onClose={() => setSmartOpen(false)} onRevise={handleRevise} open={smartOpen} problems={smartProblems} />
      <Toast onDismiss={() => setToast(null)} toast={toast} />
    </div>
  );
}

export default function ProblemBankPage() {
  return (
    <ErrorBoundary>
      <ProblemBankPageContent />
    </ErrorBoundary>
  );
}
