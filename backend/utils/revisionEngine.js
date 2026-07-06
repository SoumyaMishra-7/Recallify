import { addDays, daysBetween, toDateKey } from "./dateKeys.js";

export const revisionIntervals = [1, 3, 7, 15, 30];

const difficultyScore = {
  Easy: 8,
  Medium: 16,
  Hard: 26,
};

export function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(Number(value) || 0, max));
}

export function nextIntervalDays(revisionCount) {
  const index = Math.max(0, Math.min((Number(revisionCount) || 1) - 1, revisionIntervals.length - 1));
  return revisionIntervals[index];
}

export function calculateNextRevisionDate({ successful, revisionCount, from = new Date() }) {
  return addDays(from, successful ? nextIntervalDays(revisionCount) : 1);
}

export function calculateMemoryStrength(problem, { successful, confidenceLevel }) {
  const confidence = Math.max(1, Math.min(Number(confidenceLevel) || 1, 5));
  const delta = (successful ? 12 : -15) + confidence * 2;
  return clamp((problem.memoryStrength || 0) + delta);
}

export function calculateSuccessRate(successfulRevisions, totalRevisions) {
  if (!totalRevisions) return 0;
  return Math.round((successfulRevisions / totalRevisions) * 100);
}

export function scoreRevisionUrgency(problem, now = new Date()) {
  const lastTouch = problem.lastRevisedAt || problem.solvedAt || problem.createdAt;
  const daysSince = daysBetween(lastTouch, now);
  const dueDate = problem.nextRevisionDate || addDays(problem.solvedAt || problem.createdAt || now, nextIntervalDays((problem.revisionCount || 0) + 1));
  const daysUntilDue = daysBetween(now, dueDate);
  const overdueDays = new Date(dueDate) <= now ? daysBetween(dueDate, now) : 0;
  const confidence = Math.max(1, Math.min(problem.confidenceLevel || 1, 5));
  const memoryStrength = clamp(problem.memoryStrength || 0);
  const inactivityDays = daysSince;
  const statusScore = problem.status === "Review" || problem.completionStatus === "Needs Review" ? 30 : 0;
  const priorityScore =
    overdueDays * 5 +
    (difficultyScore[problem.difficulty] || difficultyScore.Medium) +
    (5 - confidence) * 4 +
    (100 - memoryStrength) +
    Math.min(inactivityDays, 30) +
    statusScore;

  return {
    daysSince,
    interval: nextIntervalDays((problem.revisionCount || 0) + 1),
    overdueDays,
    daysUntilDue,
    dueAt: toDateKey(dueDate),
    urgencyScore: priorityScore,
    priorityScore,
  };
}

export function buildRevisionQueue(problems, now = new Date()) {
  return problems
    .map((problem) => {
      const urgency = scoreRevisionUrgency(problem, now);
      return {
        ...problem,
        ...urgency,
        isDue: new Date(problem.nextRevisionDate || urgency.dueAt) <= now || problem.status === "Review" || problem.completionStatus === "Needs Review",
      };
    })
    .filter((problem) => problem.isDue)
    .sort((a, b) => b.urgencyScore - a.urgencyScore)
    .slice(0, 50);
}
