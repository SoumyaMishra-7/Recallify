import { AnimatePresence, motion } from "framer-motion";
import { Loader2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { detectProblemData } from "../utils/linkDetection";
import TagInput from "./TagInput";

const blankForm = {
  title: "",
  platform: "",
  problemLink: "",
  difficulty: "",
  topicTags: [],
  solvedAt: new Date().toISOString().slice(0, 10),
  notes: "",
  status: "Solved",
  isImportant: false,
};

const difficulties = ["Easy", "Medium", "Hard"];
const statuses = ["Unsolved", "In Progress", "Solved", "Review"];
const platforms = ["LeetCode", "Codeforces", "CodeChef", "AtCoder", "GeeksForGeeks", "Other"];

function normalizeProblem(problem) {
  if (!problem) return blankForm;

  return {
    title: problem.title || "",
    platform: problem.platform || "",
    problemLink: problem.problemLink || "",
    difficulty: problem.difficulty || "",
    topicTags: problem.topicTags || [],
    solvedAt: problem.solvedAt ? new Date(problem.solvedAt).toISOString().slice(0, 10) : "",
    notes: problem.notes || "",
    status: problem.status || "Solved",
    isImportant: Boolean(problem.isImportant),
  };
}

export default function ProblemModal({ open, problem, topicSuggestions, onClose, onSubmit }) {
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const titleRef = useRef(null);
  const isEditing = Boolean(problem?._id);

  useEffect(() => {
    if (!open) return;
    setForm(normalizeProblem(problem));
    setErrors({});
    window.setTimeout(() => titleRef.current?.focus(), 80);
  }, [open, problem]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose, open]);

  const difficultyRequired = useMemo(() => !form.difficulty, [form.difficulty]);

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const handleLinkChange = (value) => {
    const detected = detectProblemData(value);
    setForm((current) => ({
      ...current,
      problemLink: value,
      platform: current.platform || detected.platform || "",
      title: current.title || detected.title || "",
      difficulty: current.difficulty || detected.difficulty || "",
    }));
    setErrors((current) => ({ ...current, problemLink: "", title: "", platform: "", difficulty: "" }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "Problem title is required.";
    if (!form.platform.trim()) nextErrors.platform = "Platform is required.";
    if (!form.problemLink.trim()) nextErrors.problemLink = "Problem link is required.";
    if (!form.difficulty) nextErrors.difficulty = "Select a difficulty.";
    if (!form.solvedAt) nextErrors.solvedAt = "Date solved is required.";
    if (!form.status) nextErrors.status = "Select a status.";

    try {
      const url = new URL(form.problemLink);
      if (!["http:", "https:"].includes(url.protocol)) nextErrors.problemLink = "Use a valid http(s) link.";
    } catch {
      nextErrors.problemLink = "Use a valid problem URL.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        platform: form.platform === "Other" ? "Other" : form.platform.trim(),
        problemLink: form.problemLink.trim(),
      });
      onClose();
    } catch (error) {
      setErrors(error.errors || { form: error.message || "Unable to save problem." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-3 backdrop-blur-md sm:items-center sm:p-6"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="problem-modal-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.form
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="glass scroll-soft max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border-cyan-400/20 p-5 shadow-2xl sm:p-6"
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            onSubmit={handleSubmit}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.24em] text-cyan-300">{isEditing ? "Edit Entry" : "New Entry"}</p>
                <h2 className="mt-2 text-2xl font-bold text-white" id="problem-modal-title">
                  {isEditing ? "Edit Problem" : "Add Problem"}
                </h2>
              </div>
              <button aria-label="Close modal" className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white" onClick={onClose} type="button">
                <X className="h-5 w-5" />
              </button>
            </div>

            {errors.form && <div className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{errors.form}</div>}

            <div className="grid gap-4 md:grid-cols-2">
              <Field error={errors.problemLink} label="Problem Link">
                <input className="input-glass" onChange={(event) => handleLinkChange(event.target.value)} placeholder="https://leetcode.com/problems/..." value={form.problemLink} />
              </Field>

              <Field error={errors.title} label="Problem Title">
                <input ref={titleRef} className="input-glass" onChange={(event) => setField("title", event.target.value)} placeholder="Problem title" value={form.title} />
              </Field>

              <Field error={errors.platform} label="Competitive Platform">
                <select className="input-glass" onChange={(event) => setField("platform", event.target.value)} value={form.platform}>
                  <option value="">Select platform</option>
                  {platforms.map((platform) => (
                    <option key={platform} value={platform}>
                      {platform}
                    </option>
                  ))}
                </select>
              </Field>

              <Field error={errors.difficulty} label={difficultyRequired ? "Difficulty (required)" : "Difficulty"}>
                <select className="input-glass" onChange={(event) => setField("difficulty", event.target.value)} value={form.difficulty}>
                  <option value="">Select difficulty</option>
                  {difficulties.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {difficulty}
                    </option>
                  ))}
                </select>
              </Field>

              <Field error={errors.solvedAt} label="Date Solved">
                <input className="input-glass" onChange={(event) => setField("solvedAt", event.target.value)} type="date" value={form.solvedAt} />
              </Field>

              <Field error={errors.status} label="Status">
                <select className="input-glass" onChange={(event) => setField("status", event.target.value)} value={form.status}>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Topic Tags</label>
              <TagInput onChange={(tags) => setField("topicTags", tags)} suggestions={topicSuggestions} value={form.topicTags} />
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Notes</label>
              <textarea className="input-glass min-h-28 resize-y" onChange={(event) => setField("notes", event.target.value)} placeholder="Approach, pitfalls, edge cases..." value={form.notes} />
            </div>

            <label className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
              <input checked={form.isImportant} className="h-4 w-4 accent-cyan-400" onChange={(event) => setField("isImportant", event.target.checked)} type="checkbox" />
              Mark as important for smart practice
            </label>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white" onClick={onClose} type="button">
                Cancel
              </button>
              <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-70" disabled={submitting} type="submit">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditing ? "Save Changes" : "Add Problem"}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.18em] text-slate-400">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-rose-300">{error}</span>}
    </label>
  );
}
