function colorFor(value = 0) {
  if (value >= 0.9) return "#2dd4bf";
  if (value >= 0.75) return "#14b8a6";
  if (value >= 0.5) return "#0f766e";
  if (value > 0) return "#164e63";
  return "#1f2937";
}

export default function MemoryDecayHeatmap({ cells = [] }) {
  const displayCells = cells.length ? cells : Array.from({ length: 90 }, (_, index) => ({ id: `empty-${index}`, retrievability: 0, count: 0 }));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-white">Memory Decay</h3>
        <span className="text-xs text-zinc-500">90 days</span>
      </div>
      <svg className="h-auto w-full" role="img" aria-label="Memory decay heatmap" viewBox="0 0 210 126">
        {displayCells.map((cell, index) => {
          const x = (index % 15) * 14;
          const y = Math.floor(index / 15) * 21;
          const label = `${cell.dateKey || "No revision"}: ${cell.count || 0} reviews, ${Math.round((cell.retrievability || 0) * 100)}% retrievability`;
          return (
            <rect
              aria-label={label}
              fill={colorFor(cell.retrievability)}
              height="12"
              key={cell.id || index}
              rx="3"
              tabIndex="0"
              width="12"
              x={x}
              y={y}
            >
              <title>{label}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}
