import { addDays } from "../utils/dateKeys.js";

const starterIntervals = [1, 3, 7, 14, 30];

export function scheduleInitialRevision(from = new Date()) {
  return {
    easeFactor: 2.5,
    interval: starterIntervals[0],
    revisionCount: 0,
    nextRevisionDate: addDays(from, starterIntervals[0]),
  };
}

export function scheduleReview({ easeFactor = 2.5, interval = 1, revisionCount = 0, rating = 3, from = new Date() } = {}) {
  const normalizedRating = Math.max(1, Math.min(Number(rating) || 3, 5));
  const nextEaseFactor = Math.max(1.3, easeFactor + (0.1 - (5 - normalizedRating) * (0.08 + (5 - normalizedRating) * 0.02)));
  const nextRevisionCount = revisionCount + 1;

  let nextInterval;
  if (nextRevisionCount <= starterIntervals.length) {
    nextInterval = starterIntervals[nextRevisionCount - 1];
  } else if (normalizedRating < 3) {
    nextInterval = 1;
  } else {
    nextInterval = Math.max(1, Math.round(interval * nextEaseFactor));
  }

  return {
    easeFactor: Number(nextEaseFactor.toFixed(2)),
    interval: nextInterval,
    revisionCount: nextRevisionCount,
    nextRevisionDate: addDays(from, nextInterval),
  };
}
