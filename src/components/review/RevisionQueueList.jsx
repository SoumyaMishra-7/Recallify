import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

function difficultyClass(difficulty) {
  if (difficulty === "Hard") return "border-red-400/20 bg-red-400/10 text-red-200";
  if (difficulty === "Medium") return "border-yellow-400/20 bg-yellow-400/10 text-yellow-100";
  return "border-emerald-400/20 bg-emerald-400/10 text-emerald-200";
}

function QueueRow({ card, style }) {
  return (
    <div style={style} className="px-1 py-2">
      <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="break-words font-mono text-base text-white">{card.title}</h3>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className={`rounded-lg border px-2 py-1 ${difficultyClass(card.difficultyLabel)}`}>{card.difficultyLabel || "DSA"}</span>
              <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-2 py-1 text-cyan-200">{card.retentionPercent}% R</span>
              <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-zinc-300">{card.state}</span>
            </div>
          </div>
          <div className="text-right text-xs text-zinc-500">
            <div>S {card.stability.toFixed(2)}</div>
            <div>D {card.difficulty.toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RevisionQueueList({ queue = [] }) {
  const parentRef = useRef(null);
  const shouldVirtualize = queue.length > 50;
  const rowVirtualizer = useVirtualizer({
    count: queue.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 104,
    overscan: 8,
  });

  if (!queue.length) {
    return (
      <div className="rounded-2xl border border-dashed border-cyan-400/20 bg-cyan-400/5 p-8 text-center">
        <h3 className="text-xl font-semibold text-white">No reviews due right now</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">Your due reviews are complete. Check upcoming dates or add a solved problem.</p>
      </div>
    );
  }

  if (!shouldVirtualize) {
    return <div className="space-y-3">{queue.map((card) => <QueueRow card={card} key={card.cardId} />)}</div>;
  }

  return (
    <div ref={parentRef} className="h-[620px] overflow-auto">
      <div className="relative w-full" style={{ height: `${rowVirtualizer.getTotalSize()}px` }}>
        {rowVirtualizer.getVirtualItems().map((virtualItem) => (
          <QueueRow
            card={queue[virtualItem.index]}
            key={queue[virtualItem.index].cardId}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              transform: `translateY(${virtualItem.start}px)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
