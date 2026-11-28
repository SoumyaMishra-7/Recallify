export const DEFAULT_REQUESTED_RETENTION = 0.9;

export const FSRS_DEFAULT_WEIGHTS = Object.freeze([
  0.4072, 1.1829, 3.1262, 15.4722, 7.2102, 0.5316, 1.0651, 0.0234, 1.616, 0.1544, 1.0824, 1.9813,
  0.0953, 0.2975, 2.2042, 0.2407, 2.9466,
]);

const DAY_MS = 24 * 60 * 60 * 1000;
const TEN_MINUTES_DAYS = 10 / (24 * 60);

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function daysElapsed(from, to = new Date()) {
  if (!from) return 0;
  return Math.max(0, (new Date(to).getTime() - new Date(from).getTime()) / DAY_MS);
}

export function computeRetrievability(card, now = new Date()) {
  const stability = Math.max(Number(card.stability) || 0, 0);
  if (!stability) return 0;

  const elapsedDays = daysElapsed(card.lastReviewedAt || card.due || now, now);
  return clamp((1 + elapsedDays / (9 * stability)) ** -1, 0, 1);
}

function initialDifficulty(grade, weights) {
  return clamp(weights[4] - Math.exp((grade - 1) * weights[5]) + 1, 1, 10);
}

function initialStability(grade, weights) {
  return Math.max(weights[grade - 1], TEN_MINUTES_DAYS);
}

export function nextIntervalDays(stability, requestedRetention = DEFAULT_REQUESTED_RETENTION) {
  const retention = clamp(Number(requestedRetention) || DEFAULT_REQUESTED_RETENTION, 0.7, 0.98);
  return Math.max(TEN_MINUTES_DAYS, stability * 9 * (1 / retention - 1));
}

export function computeNextState(card, grade, options = {}) {
  const parsedGrade = Number(grade);
  if (![1, 2, 3, 4].includes(parsedGrade)) {
    throw new RangeError("FSRS grade must be one of 1, 2, 3, or 4.");
  }

  const weights = options.weights || FSRS_DEFAULT_WEIGHTS;
  const now = options.now ? new Date(options.now) : new Date();
  const requestedRetention = options.requestedRetention || DEFAULT_REQUESTED_RETENTION;
  const reps = Number(card.reps) || 0;
  const previousStability = Math.max(Number(card.stability) || 0, 0);
  const previousDifficulty = clamp(Number(card.difficulty) || 5, 1, 10);
  const retrievability = reps > 0 && previousStability > 0 ? computeRetrievability(card, now) : 0;

  let difficulty = reps === 0 ? initialDifficulty(parsedGrade, weights) : previousDifficulty - weights[6] * (parsedGrade - 3);
  difficulty = clamp(difficulty, 1, 10);

  let stability = reps === 0 ? initialStability(parsedGrade, weights) : previousStability;
  if (reps > 0 && previousStability > 0) {
    stability =
      previousStability *
      (1 +
        Math.exp(weights[8]) *
          (11 - previousDifficulty) *
          previousStability ** -weights[9] *
          (Math.exp((1 - retrievability) * weights[10]) - 1));
  }

  if (parsedGrade === 1) stability = Math.min(stability, Math.max(TEN_MINUTES_DAYS, previousStability ? previousStability * 0.5 : initialStability(1, weights)));
  if (reps > 0 && parsedGrade === 2) stability = Math.max(previousStability * 0.8, stability * 0.7);
  if (reps > 0 && parsedGrade === 4) stability *= 1.3;
  stability = Math.max(stability, TEN_MINUTES_DAYS);

  const intervalDays = parsedGrade === 1 ? TEN_MINUTES_DAYS : nextIntervalDays(stability, requestedRetention);
  const due = new Date(now.getTime() + intervalDays * DAY_MS);

  return {
    stability,
    difficulty,
    retrievability,
    elapsedDays: daysElapsed(card.lastReviewedAt, now),
    intervalDays,
    due,
    reps: reps + 1,
    lapses: (Number(card.lapses) || 0) + (parsedGrade === 1 ? 1 : 0),
    state: parsedGrade === 1 ? (reps > 0 ? "relearning" : "learning") : "review",
    lastReviewedAt: now,
  };
}
