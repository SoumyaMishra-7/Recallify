import { daysBetween, toDateKey } from "./dateKeys.js";

export function calculateRetention(revisions) {
  if (!revisions.length) return 0;
  const successful = revisions.filter((revision) => revision.successful).length;
  return Math.round((successful / revisions.length) * 100);
}

export function calculateStreak(activity) {
  if (!activity.length) return 0;

  const activeDates = new Set(activity.filter((day) => day.solvedCount + day.revisionCount > 0).map((day) => day.dateKey));
  const sorted = [...activeDates].sort();
  const lastActiveDate = sorted.at(-1);
  if (!lastActiveDate || daysBetween(lastActiveDate, new Date()) > 1) return 0;

  let cursor = new Date(lastActiveDate);
  let streak = 0;

  while (activeDates.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return streak;
}

export function calculateBestStreak(activity) {
  if (!activity.length) return 0;
  const sorted = activity
    .filter((day) => day.solvedCount + day.revisionCount > 0)
    .map((day) => day.dateKey)
    .sort();

  let best = 0;
  let current = 0;
  let previous = null;

  sorted.forEach((dateKey) => {
    if (!previous || daysBetween(previous, dateKey) === 1) current += 1;
    else current = 1;
    best = Math.max(best, current);
    previous = dateKey;
  });

  return best;
}

export function generateBehavioralInsights({ revisions, problems, activity }) {
  if (revisions.length < 3) {
    return [];
  }

  const insights = [];
  const topicStats = new Map();
  const difficultyStats = new Map();
  const hourStats = new Map();

  revisions.forEach((revision) => {
    (revision.topicTags || []).forEach((tag) => {
      const stat = topicStats.get(tag) || { tag, total: 0, failed: 0, confidence: 0 };
      stat.total += 1;
      stat.failed += revision.successful ? 0 : 1;
      stat.confidence += revision.confidenceLevel || 0;
      topicStats.set(tag, stat);
    });

    const difficulty = difficultyStats.get(revision.difficulty) || { difficulty: revision.difficulty, total: 0, success: 0 };
    difficulty.total += 1;
    difficulty.success += revision.successful ? 1 : 0;
    difficultyStats.set(revision.difficulty, difficulty);

    const hour = new Date(revision.createdAt || revision.completedAt).getHours();
    const slot = hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "night";
    const hourStat = hourStats.get(slot) || { slot, total: 0, success: 0 };
    hourStat.total += 1;
    hourStat.success += revision.successful ? 1 : 0;
    hourStats.set(slot, hourStat);
  });

  const weakestTopic = [...topicStats.values()]
    .filter((topic) => topic.total > 0)
    .sort((a, b) => b.failed / b.total - a.failed / a.total || a.confidence / a.total - b.confidence / b.total)[0];

  if (weakestTopic) {
    insights.push(`${weakestTopic.tag} is your weakest topic based on revision outcomes and confidence.`);
  }

  const mostRevisedTopic = [...topicStats.values()].sort((a, b) => b.total - a.total)[0];
  if (mostRevisedTopic) {
    insights.push(`${mostRevisedTopic.tag} is your most revised topic with ${mostRevisedTopic.total} revision${mostRevisedTopic.total === 1 ? "" : "s"}.`);
  }

  const staleProblem = problems
    .map((problem) => ({
      ...problem,
      retentionGap: daysBetween(problem.lastRevisedAt || problem.solvedAt || problem.createdAt),
    }))
    .sort((a, b) => b.retentionGap - a.retentionGap)[0];

  if (staleProblem?.retentionGap > 0) {
    insights.push(`${staleProblem.title} has the longest retention gap at ${staleProblem.retentionGap} day${staleProblem.retentionGap === 1 ? "" : "s"}.`);
  }

  const bestDifficulty = [...difficultyStats.values()]
    .filter((difficulty) => difficulty.total > 0)
    .sort((a, b) => b.success / b.total - a.success / a.total)[0];

  if (bestDifficulty) {
    insights.push(`${bestDifficulty.difficulty} is your best performing difficulty by successful revision rate.`);
  }

  const activeDays = activity.filter((day) => day.solvedCount + day.revisionCount > 0).length;
  if (activeDays > 0) {
    insights.push(`You have logged real study activity on ${activeDays} day${activeDays === 1 ? "" : "s"} in the tracked window.`);
  }

  const bestTime = [...hourStats.values()]
    .filter((slot) => slot.total >= 2)
    .sort((a, b) => b.success / b.total - a.success / a.total)[0];
  if (bestTime) {
    insights.push(`Best performance is currently observed during ${bestTime.slot} revision sessions.`);
  }

  if (revisions.length >= 8) {
    const recent = revisions.slice(0, 5);
    const recentRetention = calculateRetention(recent);
    const overallRetention = calculateRetention(revisions);
    if (recentRetention + 15 < overallRetention) {
      insights.push("Recent retention is dropping compared with your overall trend; shorten the next session and prioritize weak memory items.");
    }

    const averageTime = revisions.reduce((sum, revision) => sum + (revision.timeSpent || 0), 0) / revisions.length;
    if (averageTime > 45) {
      insights.push("Long revision sessions are building up; smaller sessions may protect recall efficiency.");
    }
  }

  const lowConfidenceStrongMemory = problems.find((problem) => (problem.memoryStrength || 0) >= 70 && (problem.confidenceLevel || 1) <= 2);
  if (lowConfidenceStrongMemory) {
    insights.push(`${lowConfidenceStrongMemory.title} shows a confidence anomaly: memory strength is improving while confidence remains low.`);
  }

  return insights.slice(0, 6);
}
