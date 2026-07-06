import { calculateBestStreak, calculateRetention, calculateStreak, generateBehavioralInsights } from "./analyticsEngine.js";
import { addDays, daysBetween, toDateKey } from "./dateKeys.js";
import { buildRevisionQueue } from "./revisionEngine.js";

function percent(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

function average(values) {
  const valid = values.filter((value) => Number.isFinite(value));
  return valid.length ? valid.reduce((sum, value) => sum + value, 0) / valid.length : 0;
}

function intensity(count) {
  if (!count) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 7) return 3;
  return 4;
}

function buildHeatmap(activity, days = 84) {
  const today = new Date();
  const start = addDays(today, -(days - 1));
  const byDate = new Map(activity.map((day) => [day.dateKey, day]));

  return Array.from({ length: days }, (_, index) => {
    const dateKey = toDateKey(addDays(start, index));
    const day = byDate.get(dateKey);
    const count = day ? (day.solvedCount || 0) + (day.revisionCount || 0) : 0;
    return { id: dateKey, dateKey, count, intensity: intensity(count) };
  });
}

function buildTopicPerformance(problems, revisions) {
  const topics = new Map();

  problems.forEach((problem) => {
    (problem.topicTags || problem.tags || []).forEach((tag) => {
      const current = topics.get(tag) || {
        topic: tag,
        solved: 0,
        revisions: 0,
        successful: 0,
        failed: 0,
        confidenceTotal: 0,
        memoryTotal: 0,
        timeTotal: 0,
      };
      current.solved += problem.status === "Solved" || problem.completionStatus === "Completed" ? 1 : 0;
      current.confidenceTotal += problem.confidenceLevel || 0;
      current.memoryTotal += problem.memoryStrength || 0;
      current.timeTotal += problem.totalTimeSpent || problem.timeSpent || 0;
      topics.set(tag, current);
    });
  });

  revisions.forEach((revision) => {
    (revision.topicTags || []).forEach((tag) => {
      const current = topics.get(tag) || {
        topic: tag,
        solved: 0,
        revisions: 0,
        successful: 0,
        failed: 0,
        confidenceTotal: 0,
        memoryTotal: 0,
        timeTotal: 0,
      };
      current.revisions += 1;
      current.successful += revision.successful ? 1 : 0;
      current.failed += revision.successful ? 0 : 1;
      current.confidenceTotal += revision.confidenceLevel || 0;
      current.timeTotal += revision.timeSpent || 0;
      topics.set(tag, current);
    });
  });

  return [...topics.values()]
    .map((topic) => {
      const confidenceBase = topic.solved + topic.revisions || 1;
      const retention = topic.revisions ? percent((topic.successful / topic.revisions) * 100) : 0;
      const confidence = percent((topic.confidenceTotal / confidenceBase / 5) * 100);
      const memory = topic.solved ? percent(topic.memoryTotal / topic.solved) : confidence;
      const mastery = percent(topic.revisions ? retention * 0.5 + confidence * 0.25 + memory * 0.25 : confidence * 0.6 + memory * 0.4);

      return {
        topic: topic.topic,
        solved: topic.solved,
        revisions: topic.revisions,
        retention,
        confidence,
        memory,
        mastery,
        failureRate: topic.revisions ? percent((topic.failed / topic.revisions) * 100) : 0,
        averageTime: topic.revisions ? Math.round(topic.timeTotal / topic.revisions) : topic.solved ? Math.round(topic.timeTotal / topic.solved) : 0,
      };
    })
    .sort((a, b) => b.mastery - a.mastery);
}

function buildPlatformStats(problems, revisions) {
  const platforms = new Map();

  problems.forEach((problem) => {
    const platform = problem.platform || "Other";
    const current = platforms.get(platform) || { platform, solved: 0, revised: 0, successful: 0, totalTime: 0 };
    current.solved += problem.status === "Solved" || problem.completionStatus === "Completed" ? 1 : 0;
    current.totalTime += problem.totalTimeSpent || problem.timeSpent || 0;
    platforms.set(platform, current);
  });

  revisions.forEach((revision) => {
    const platform = revision.platform || "Other";
    const current = platforms.get(platform) || { platform, solved: 0, revised: 0, successful: 0, totalTime: 0 };
    current.revised += 1;
    current.successful += revision.successful ? 1 : 0;
    current.totalTime += revision.timeSpent || 0;
    platforms.set(platform, current);
  });

  const totalSolved = [...platforms.values()].reduce((sum, item) => sum + item.solved, 0);
  return [...platforms.values()]
    .map((item) => ({
      ...item,
      share: totalSolved ? percent((item.solved / totalSolved) * 100) : 0,
      accuracy: item.revised ? percent((item.successful / item.revised) * 100) : 0,
    }))
    .sort((a, b) => b.solved - a.solved);
}

function buildDailyProgress(activity, days = 14) {
  const today = new Date();
  const start = addDays(today, -(days - 1));
  const byDate = new Map(activity.map((day) => [day.dateKey, day]));

  return Array.from({ length: days }, (_, index) => {
    const dateKey = toDateKey(addDays(start, index));
    const day = byDate.get(dateKey);
    const revisions = day?.revisionCount || 0;
    const successful = day?.successfulRevisions || 0;
    const failed = day?.failedRevisions || 0;
    return {
      dateKey,
      solved: day?.solvedCount || 0,
      revised: revisions,
      accuracy: revisions ? percent((successful / (successful + failed || revisions)) * 100) : 0,
      timeSpent: day?.timeSpent || 0,
    };
  });
}

function buildConfidenceTrend(revisions, days = 14) {
  const today = new Date();
  const start = addDays(today, -(days - 1));

  return Array.from({ length: days }, (_, index) => {
    const dateKey = toDateKey(addDays(start, index));
    const dayRevisions = revisions.filter((revision) => toDateKey(revision.createdAt || revision.completedAt) === dateKey);
    return {
      dateKey,
      confidence: dayRevisions.length ? Math.round(average(dayRevisions.map((revision) => revision.confidenceLevel || 0)) * 20) : 0,
      retention: calculateRetention(dayRevisions),
    };
  });
}

function queueItem(problem) {
  return {
    id: String(problem._id),
    title: problem.title,
    platform: problem.platform,
    difficulty: problem.difficulty,
    tags: problem.topicTags || problem.tags || [],
    confidenceLevel: problem.confidenceLevel || 1,
    memoryStrength: problem.memoryStrength || 0,
    revisionCount: problem.revisionCount || 0,
    solvedAt: problem.solvedAt,
    lastRevisedAt: problem.lastRevisedAt,
    nextRevisionDate: problem.nextRevisionDate,
    overdueDays: problem.overdueDays || 0,
    daysPending: problem.daysSince || 0,
    priorityScore: Math.round(problem.priorityScore || 0),
    status: problem.overdueDays > 0 ? "Overdue" : (problem.confidenceLevel || 1) <= 2 ? "Weak" : "Due",
  };
}

function buildReviewSignals({ problems, revisions, topicPerformance, reviewQueue, platformStats, metrics }) {
  const signals = [];
  const weakest = [...topicPerformance].sort((a, b) => a.mastery - b.mastery || b.failureRate - a.failureRate)[0];
  const strongest = topicPerformance[0];
  const overdue = reviewQueue.find((item) => item.overdueDays > 0);
  const slowTopic = [...topicPerformance].filter((topic) => topic.averageTime > 0).sort((a, b) => b.averageTime - a.averageTime)[0];
  const lowMemory = [...problems].filter((problem) => (problem.memoryStrength || 0) < 35).sort((a, b) => (a.memoryStrength || 0) - (b.memoryStrength || 0))[0];
  const recent = revisions.slice(0, 10);
  const recentRetention = calculateRetention(recent);

  if (overdue) {
    signals.push({
      id: `overdue-${overdue.id}`,
      type: "risk",
      title: "Overdue Review",
      subtitle: "Confidence decay detected",
      message: `${overdue.title} is overdue by ${overdue.overdueDays} day${overdue.overdueDays === 1 ? "" : "s"} with confidence ${overdue.confidenceLevel}/5.`,
      severity: "high",
    });
  }

  if (weakest) {
    signals.push({
      id: `weak-${weakest.topic}`,
      type: "focus",
      title: "Focus Topic",
      subtitle: "Lowest mastery score",
      message: `${weakest.topic} is your weakest active concept at ${weakest.mastery}% mastery and ${weakest.retention}% retention.`,
      severity: weakest.mastery < 45 ? "high" : "medium",
    });
  }

  if (slowTopic && metrics.averageSolveTime > 0 && slowTopic.averageTime > metrics.averageSolveTime * 1.5) {
    signals.push({
      id: `slow-${slowTopic.topic}`,
      type: "efficiency",
      title: "Slow Pattern",
      subtitle: "Time anomaly found",
      message: `${slowTopic.topic} takes ${Math.round(slowTopic.averageTime / Math.max(metrics.averageSolveTime, 1) * 10) / 10}x longer than your average revision.`,
      severity: "medium",
    });
  }

  if (strongest && strongest.revisions >= 2) {
    signals.push({
      id: `strong-${strongest.topic}`,
      type: "improved",
      title: "Strongest Topic",
      subtitle: "Stable recall detected",
      message: `${strongest.topic} is currently strongest with ${strongest.mastery}% mastery across ${strongest.revisions} revision${strongest.revisions === 1 ? "" : "s"}.`,
      severity: "low",
    });
  }

  if (lowMemory) {
    signals.push({
      id: `memory-${lowMemory._id}`,
      type: "risk",
      title: "Weak Memory",
      subtitle: "Low retention score",
      message: `${lowMemory.title} has memory strength ${lowMemory.memoryStrength || 0}/100 and should stay near the top of your next session.`,
      severity: "medium",
    });
  }

  if (revisions.length >= 10 && recentRetention + 15 < metrics.retention) {
    signals.push({
      id: "retention-drop",
      type: "risk",
      title: "Retention Drop",
      subtitle: "Recent accuracy below baseline",
      message: `Your recent retention is ${recentRetention}%, below your overall ${metrics.retention}%. Shorter review sessions may help.`,
      severity: "high",
    });
  }

  const topPlatform = platformStats[0];
  if (topPlatform) {
    signals.push({
      id: `platform-${topPlatform.platform}`,
      type: "platform",
      title: "Platform Mix",
      subtitle: "Most used source",
      message: `${topPlatform.platform} contributes ${topPlatform.share}% of solved problems with ${topPlatform.accuracy}% revision accuracy.`,
      severity: "low",
    });
  }

  return signals.slice(0, 6);
}

export function buildGlobalAnalytics({ user = null, problems = [], revisions = [], activity = [] }) {
  const solvedProblems = problems.filter((problem) => problem.status === "Solved" || problem.completionStatus === "Completed");
  const reviewQueue = buildRevisionQueue(problems).map(queueItem);
  const topicPerformance = buildTopicPerformance(problems, revisions);
  const platformStats = buildPlatformStats(problems, revisions);
  const dailyProgress = buildDailyProgress(activity);
  const confidenceTrend = buildConfidenceTrend(revisions);
  const retention = calculateRetention(revisions);
  const activeDays = activity.filter((day) => (day.solvedCount || 0) + (day.revisionCount || 0) > 0).length;
  const completedRevisions = revisions.length;
  const successfulRevisions = revisions.filter((revision) => revision.successful).length;
  const totalTimeSpent = revisions.reduce((sum, revision) => sum + (revision.timeSpent || 0), 0);
  const currentStreak = calculateStreak(activity);
  const bestStreak = calculateBestStreak(activity);
  const dueToday = reviewQueue.filter((problem) => problem.overdueDays > 0 || new Date(problem.nextRevisionDate || Date.now()) <= new Date()).length;
  const weakTopics = topicPerformance.filter((topic) => topic.mastery < 60 || topic.failureRate >= 35).sort((a, b) => a.mastery - b.mastery);
  const overdueRatio = problems.length ? percent((reviewQueue.filter((item) => item.overdueDays > 0).length / problems.length) * 100) : 0;
  const reviewCompletionRate = dueToday ? percent((dailyProgress.at(-1)?.revised || 0) / dueToday * 100) : 0;
  const averageSolveTime = revisions.length ? Math.round(totalTimeSpent / revisions.length) : 0;
  const momentumScore = percent(currentStreak * 12 + dailyProgress.slice(-7).reduce((sum, day) => sum + day.solved + day.revised, 0) * 4);
  const productivityScore = percent(retention * 0.35 + momentumScore * 0.25 + Math.max(0, 100 - overdueRatio) * 0.25 + Math.min(solvedProblems.length * 3, 100) * 0.15);
  const forgettingProbability = percent(average(reviewQueue.map((item) => 100 - (item.memoryStrength || 0))));
  const strongestTopic = topicPerformance[0]?.topic || "";
  const weakestTopic = weakTopics[0]?.topic || topicPerformance.at(-1)?.topic || "";

  const metrics = {
    solvedCount: solvedProblems.length,
    dueToday,
    currentStreak,
    bestStreak,
    retention,
    accuracy: retention,
    weakTopicCount: weakTopics.length,
    totalRevisions: completedRevisions,
    completedRevisions,
    plannedRevisions: reviewQueue.length + (dailyProgress.at(-1)?.revised || 0),
    goalCompletion: reviewQueue.length + (dailyProgress.at(-1)?.revised || 0) ? percent((dailyProgress.at(-1)?.revised || 0) / (reviewQueue.length + (dailyProgress.at(-1)?.revised || 0)) * 100) : 0,
    totalTimeSpent,
    activeDays,
    rolling7DayAccuracy: percent(average(dailyProgress.slice(-7).filter((day) => day.revised > 0).map((day) => day.accuracy))),
    reviewCompletionRate,
    overdueRatio,
    productivityScore,
    momentumScore,
    forgettingProbability,
    averageSolveTime,
    strongestTopic,
    weakestTopic,
  };

  const reviewSignals = buildReviewSignals({ problems, revisions, topicPerformance, reviewQueue, platformStats, metrics });
  const aiInsights = generateBehavioralInsights({ revisions, problems, activity });

  return {
    user,
    solvedProblems,
    reviewQueue,
    revisionHistory: revisions,
    confidenceScores: problems.map((problem) => ({
      problemId: String(problem._id),
      title: problem.title,
      confidence: problem.confidenceLevel || 1,
      memoryStrength: problem.memoryStrength || 0,
    })),
    topicPerformance,
    streakData: { current: currentStreak, best: bestStreak },
    sessionLogs: revisions.map((revision) => ({
      id: String(revision._id),
      problemId: String(revision.problemId || revision.problem),
      successful: revision.successful,
      confidenceLevel: revision.confidenceLevel,
      timeSpent: revision.timeSpent || 0,
      createdAt: revision.createdAt || revision.completedAt,
    })),
    spacedRepetition: {
      dueToday,
      overdue: reviewQueue.filter((item) => item.overdueDays > 0).length,
      load: reviewQueue.length,
      forgettingProbability,
    },
    activityHeatmap: buildHeatmap(activity),
    platformStats,
    weakTopics,
    reviewSignals,
    aiInsights,
    dailyProgress,
    charts: {
      confidenceTrend,
      topicMastery: topicPerformance.slice(0, 8).map((topic) => ({ topic: topic.topic, mastery: topic.mastery, retention: topic.retention, confidence: topic.confidence })),
      weeklyConsistency: dailyProgress.slice(-7),
      revisionVelocity: dailyProgress.map((day) => ({ dateKey: day.dateKey, revisions: day.revised, solved: day.solved })),
      weakTopicProgression: weakTopics.slice(0, 5).map((topic) => ({ topic: topic.topic, mastery: topic.mastery, failureRate: topic.failureRate })),
      spacedRepetitionLoad: reviewQueue.slice(0, 10).map((item) => ({ title: item.title, urgency: item.priorityScore, memoryStrength: item.memoryStrength })),
    },
    metrics,
    generatedAt: new Date().toISOString(),
  };
}
