import { useCallback, useRef, useState } from "react";
import { gradeReviewCard } from "./reviewApi";

function ordered(cards) {
  return [...cards].sort((a,b) => Date.parse(a.due) - Date.parse(b.due) || (a.retrievability ?? 0) - (b.retrievability ?? 0));
}
export function useReviewQueue(initialQueue = []) {
  const [queue, setQueue] = useState(() => ordered(initialQueue));
  const pending = useRef(null);
  const busy = useRef(false);
  const reset = useCallback(cards => setQueue(ordered(cards || [])), []);
  const current = queue[0] || null;
  const gradeCurrent = useCallback(async (grade, timeSpentMs = 0) => {
    if (!current || busy.current) return null;
    const id = current.cardId || current.id;
    const key = id + ":" + current.reps;
    if (pending.current?.key !== key) pending.current = null;
    if (pending.current && pending.current.payload.grade !== grade) throw new Error("Retry the original grade to confirm its saved status.");
    if (!pending.current) pending.current = { key, payload: { grade, clientLogId: id + "-" + (globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random()), timeSpentMs, expectedReps: current.reps } };
    busy.current = true;
    try {
      const response = await gradeReviewCard(id, pending.current.payload);
      setQueue(items => items.filter(item => (item.cardId || item.id) !== id));
      pending.current = null;
      return response;
    } finally { busy.current = false; }
  }, [current]);
  return { current, queue, reset, gradeCurrent };
}
