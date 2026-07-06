import { useCallback, useMemo, useRef, useState } from "react";
import { gradeReviewCard } from "./reviewApi";

const AGAIN_DELAY_MS = 10 * 60 * 1000;

function score(card) {
  return [new Date(card.localDue || card.due || card.dueAt || 0).getTime(), card.retrievability ?? 0];
}

function compareCards(a, b) {
  const [dueA, rA] = score(a);
  const [dueB, rB] = score(b);
  return dueA === dueB ? rA - rB : dueA - dueB;
}

function heapify(items) {
  const heap = [...items].sort(compareCards);
  return heap;
}

function makeClientLogId(cardId) {
  return `${cardId}-${Date.now()}-${crypto.randomUUID?.() || Math.random().toString(36).slice(2)}`;
}

export function useReviewQueue(initialQueue = []) {
  const [heap, setHeap] = useState(() => heapify(initialQueue));
  const pendingLogs = useRef([]);

  const reset = useCallback((cards) => {
    pendingLogs.current = [];
    setHeap(heapify(cards || []));
  }, []);

  const current = heap[0] || null;

  const orderedQueue = useMemo(() => heapify(heap), [heap]);

  const gradeCurrent = useCallback(async (grade, timeSpentMs = 0) => {
    if (!current) return null;
    const clientLogId = makeClientLogId(current.cardId || current.id);
    const payload = { grade, clientLogId, timeSpentMs };
    pendingLogs.current.push({ cardId: current.cardId || current.id, ...payload });

    setHeap((items) => {
      const rest = items.slice(1);
      if (grade === 1) {
        rest.push({
          ...current,
          localDue: new Date(Date.now() + AGAIN_DELAY_MS).toISOString(),
          state: "relearning",
        });
      }
      return heapify(rest);
    });

    const response = await gradeReviewCard(current.cardId || current.id, payload);
    pendingLogs.current = pendingLogs.current.filter((log) => log.clientLogId !== clientLogId);
    return response;
  }, [current]);

  return {
    current,
    queue: orderedQueue,
    pendingLogs: pendingLogs.current,
    reset,
    gradeCurrent,
  };
}
