import DailyActivity from "../models/DailyActivity.js";
import Problem from "../models/Problem.js";
import Revision from "../models/Revision.js";
import { calculateBestStreak, calculateRetention, calculateStreak, generateBehavioralInsights } from "../utils/analyticsEngine.js";
import { addDays, toDateKey } from "../utils/dateKeys.js";
import { buildRevisionQueue } from "../utils/revisionEngine.js";

function percent(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function trendText(value) {
  return value > 0 ? `+${value}%` : "+0%";
}

function getUserFilter(req) {
  const userId = req.user?._id || req.user?.id || null;
  return userId ? { userId } : {};
}

function buildHeatmap(activity, days = 84) {
  const today = new Date();
  const start = addDays(today, -(days - 1));
  const activityByDate = new Map(activity.map((day) => [day.dateKey, day]));

  return Array.from({ length: days }, (_, index) => {
    const dateKey = toDateKey(addDays(start, index));
    const day = activityByDate.get(dateKey);
    const count = day ? (day.solvedCount || 0) + (day.revisionCount || 0) : 0;

    return {
      id: dateKey,
      dateKey,
      count,
      intensity: count === 0 ? 0 : Math.min(4, Math.ceil(count / 2)),
    };
  });
}

function buildTopicMastery(problems, revisions) {
  const topics = new Map();

  problems.forEach((problem) => {
    (problem.topicTags || []).forEach((tag) => {
      const current = topics.get(tag) || { topic: tag, totalConfidence: 0, count: 0, successes: 0, revisions: 0, timeSpent: 0 };
      current.totalConfidence += problem.confidenceLevel || 0;
      current.count += 1;
      current.timeSpent += problem.timeSpent || 0;
      topics.set(tag, current);
    });
  });

  revisions.forEach((revision) => {
    (revision.topicTags || []).forEach((tag) => {
      const current = topics.get(tag) || { topic: tag, totalConfidence: 0, count: 0, successes: 0, revisions: 0, timeSpent: 0 };
      current.revisions += 1;
      current.successes += revision.successful ? 1 : 0;
      current.timeSpent += revision.timeSpent || 0;
      topics.set(tag, current);
    });
  });

  return [...topics.values()]
    .map((topic) => {
      const confidenceScore = topic.count ? (topic.totalConfidence / topic.count / 5) * 100 : 0;
      const successScore = topic.revisions ? (topic.successes / topic.revisions) * 100 : confidenceScore;
      return {
        topic: topic.topic,
        value: percent((confidenceScore + successScore) / 2),
        revisions: topic.revisions,
        avgTime: topic.revisions ? Math.round(topic.timeSpent / topic.revisions) : 0,
      };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
}

export async function getProgressDashboard(req, res) {
  const filter = getUserFilter(req);
  const [problems, revisions, activity] = await Promise.all([
    Problem.find(filter).lean(),
    Revision.find(filter).sort({ completedAt: -1 }).lean(),
    DailyActivity.find(filter).sort({ dateKey: 1 }).lean(),
  ]);

  const solvedProblems = problems.filter((problem) => problem.status === "Solved" || problem.completionStatus === "Completed").length;
  const retention = calculateRetention(revisions);
  const currentStreak = calculateStreak(activity);
  const bestStreak = calculateBestStreak(activity);
  const successfulRevisions = revisions.filter((revision) => revision.successful).length;
  const revisionScore = percent(successfulRevisions * 5);
  const topicMastery = buildTopicMastery(problems, revisions);
  const avgMastery = topicMastery.length ? topicMastery.reduce((sum, topic) => sum + topic.value, 0) / topicMastery.length : 0;
  const topicCoverageScore = problems.length ? percent((topicMastery.length / Math.min(6, Math.max(1, problems.length))) * 100) : 0;
  const interviewReadiness = problems.length || revisions.length ? percent(solvedProblems * 2 + retention * 0.35 + avgMastery * 0.25 + topicCoverageScore * 0.15 + Math.min(currentStreak * 2, 20)) : 0;
  const queue = buildRevisionQueue(problems).slice(0, 4);
  const heatmap = buildHeatmap(activity);
  const monthlyTotal = heatmap.slice(-30).reduce((sum, cell) => sum + cell.count, 0);
  const insights = generateBehavioralInsights({ revisions, problems, activity });
  const strongestTopic = topicMastery[0]?.topic || "No data";
  const weakestTopic = topicMastery.length ? [...topicMastery].sort((a, b) => a.value - b.value)[0].topic : "No data";

  return res.json({
    metrics: [
      { title: "Problems Solved", value: String(solvedProblems), trend: trendText(solvedProblems ? Math.min(100, solvedProblems) : 0), key: "problemsSolved" },
      { title: "Current Streak", value: String(currentStreak), trend: trendText(bestStreak ? percent((currentStreak / bestStreak) * 100) : 0), key: "currentStreak" },
      { title: "Interview Readiness", value: `${interviewReadiness}%`, trend: trendText(interviewReadiness), key: "interviewReadiness" },
      { title: "Revision Score", value: `${revisionScore}%`, trend: trendText(revisionScore), key: "revisionScore" },
    ],
    heatmap,
    monthlyTotal,
    readiness: {
      value: interviewReadiness,
      strongestTopic,
      weakestTopic,
      nextAction: queue[0] ? `Revise ${queue[0].topicTags?.[0] || queue[0].title}` : "Complete revisions to unlock next action",
    },
    topicMastery,
    summary: {
      avgAccuracy: retention,
      avgSolvingTime: revisions.length ? Math.round(revisions.reduce((sum, revision) => sum + (revision.timeSpent || 0), 0) / revisions.length) : 0,
      retentionScore: retention,
      confidence: topicMastery.length && avgMastery >= 75 ? "High" : topicMastery.length && avgMastery >= 45 ? "Medium" : "No data",
    },
    queue: queue.map((problem) => ({
      id: problem._id,
      title: problem.title,
      confidence: `${percent(((problem.confidenceLevel || 0) / 5) * 100)}%`,
      status: problem.overdueDays > 0 ? "Due" : problem.confidenceLevel <= 2 ? "Weak" : "Review",
    })),
    insights,
  });
}
