import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";

const defaultTopics = ["Array", "DP", "Graph", "Binary Search", "Sliding Window", "Trees", "Greedy", "Hashing", "Stack", "Queue", "Heap", "Backtracking"];

export default function TagInput({ value, onChange, suggestions = [] }) {
  const [query, setQuery] = useState("");
  const options = useMemo(() => [...new Set([...defaultTopics, ...suggestions])].filter((tag) => !value.includes(tag)), [suggestions, value]);
  const filtered = useMemo(() => options.filter((tag) => tag.toLowerCase().includes(query.toLowerCase())).slice(0, 8), [options, query]);

  const addTag = (tag) => {
    const clean = tag.trim();
    if (!clean || value.includes(clean)) return;
    onChange([...value, clean]);
    setQuery("");
  };

  const removeTag = (tag) => {
    onChange(value.filter((item) => item !== tag));
  };

  return (
    <div>
      <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 focus-within:border-cyan-300">
        {value.map((tag) => (
          <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-xs text-cyan-100" key={tag}>
            {tag}
            <button aria-label={`Remove ${tag}`} className="rounded p-0.5 hover:bg-white/10" onClick={() => removeTag(tag)} type="button">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          className="min-w-32 flex-1 bg-transparent py-1 text-sm text-white outline-none placeholder:text-slate-600"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addTag(query);
            }
          }}
          placeholder={value.length ? "Add topic..." : "Search or create topics..."}
          value={query}
        />
        {query.trim() && (
          <button className="rounded-lg bg-white/10 p-1.5 text-cyan-200 hover:bg-white/15" onClick={() => addTag(query)} type="button" aria-label="Create topic tag">
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      {(filtered.length > 0 || query.trim()) && (
        <div className="mt-2 flex flex-wrap gap-2">
          {filtered.map((tag) => (
            <button className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/40 hover:text-white" key={tag} onClick={() => addTag(tag)} type="button">
              {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
