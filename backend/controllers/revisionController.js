import DailyActivity from "../models/DailyActivity.js";
import Problem from "../models/Problem.js";
import Revision from "../models/Revision.js";
import SmartSession from "../models/SmartSession.js";
import UserAnalytics from "../models/UserAnalytics.js";
import { calculateBestStreak, calculateRetention, calculateStreak, generateBehavioralInsights } from "../utils/analyticsEngine.js";
import { addDays, daysBetween, toDateKey } from "../utils/dateKeys.js";
import { buildRevisionQueue, calculateMemoryStrength, calculateNextRevisionDate, calculateSuccessRate } from "../utils/revisionEngine.js";

function parseNumber(value, fallback = 0) {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
}

function clampPercent(value) {
  return Math.max(0, Math.min(Math.round(value) || 0, 100));
}

function getUserFilter(req) {
  const userId = req.user?._id || req.user?.id || null;
  return userId ? { userId } : {};
}

function getActivityFilter(req) {
  const userId = req.user?._id || req.user?.id || null;
  return userId ? { userId } : {};
}

function toQueueItem(problem) {
  return {
    id: String(problem._id),
    title: problem.title,
    platform: problem.platform,
    difficulty: problem.difficulty,
    topicTags: problem.topicTags || problem.tags || [],
    solvedAt: problem.solvedAt,
    lastRevisedAt: problem.lastRevisedAt,
    revisionCount: problem.revisionCount || 0,
    confidenceLevel: problem.confidenceLevel || 1,
    memoryStrength: problem.memoryStrength || 0,
    successRate: problem.successRate || 0,
    totalTimeSpent: problem.totalTimeSpent || problem.timeSpent || 0,
    daysPending: problem.daysSince || 0,
    overdueDays: problem.overdueDays || 0,
    dueAt: problem.dueAt,
    priorityScore: Math.round(problem.priorityScore || problem.urgencyScore || 0),
  };
}

async function updateDailyActivity({ userId = null, successful, timeSpent, solvedCount = 0, revisionCount = 1 }) {
  const dateKey = toDateKey();
  return DailyActivity.findOneAndUpdate(
    userId ? { userId, dateKey } : { dateKey, userId: null },
    {
      $setOnInsert: {
        userId,
        dateKey,
      },
      $inc: {
        solvedCount,
        revisionCount,
        timeSpent,
        successfulRevisions: successful ? 1 : 0,
        failedRevisions: successful ? 0 : 1,
      },
    },
    { new: true, upsert: true },
  );
}

async function rebuildAnalytics() {
  const [revisions, activity] = await Promise.all([
    Revision.find({}).lean(),
    DailyActivity.find({}).sort({ dateKey: 1 }).lean(),
  ]);

  const currentStreak = calculateStreak(activity);
  const bestStreak = calculateBestStreak(activity);
  const lastActive = [...activity].reverse().find((day) => day.solvedCount + day.revisionCount > 0);
  const totalTimeSpent = activity.reduce((sum, day) => sum + (day.timeSpent || 0), 0);
  const successfulRevisions = revisions.filter((revision) => revision.successful).length;
  const failedRevisions = revisions.length - successfulRevisions;

  return UserAnalytics.findOneAndUpdate(
    { key: "global" },
    {
      key: "global",
      totalRevisions: revisions.length,
      successfulRevisions,
      failedRevisions,
      totalTimeSpent,
      currentStreak,
      bestStreak,
      lastActiveDateKey: lastActive?.dateKey || "",
    },
    { new: true, upsert: true },
  );
}

export async function getRevisionQueue(req, res) {
  const problems = await Problem.find({ ...getUserFilter(req), status: { $ne: "Unsolved" } }).lean();
  const queue = buildRevisionQueue(problems).map(toQueueItem);

  return res.json({ queue });
}

export async function getRevisionHeatmap(req, res) {
  const days = Math.max(1, Math.min(parseNumber(req.query.days, 40), 365));
  const today = new Date();
  const start = addDays(today, -(days - 1));
  const startKey = toDateKey(start);
  const activity = await DailyActivity.find({ ...getActivityFilter(req), dateKey: { $gte: startKey } }).lean();
  const activityByDate = new Map(activity.map((day) => [day.dateKey, day]));

  const cells = Array.from({ length: days }, (_, index) => {
    const date = addDays(start, index);
    const dateKey = toDateKey(date);
    const day = activityByDate.get(dateKey);
    const count = day ? (day.solvedCount || 0) + (day.revisionCount || 0) : 0;

    return {
      id: dateKey,
      dateKey,
      count,
      timeSpent: day?.timeSpent || 0,
      intensity: count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4,
    };
  });

  return res.json({ heatmap: cells });
}

export async function getRevisionAnalytics(req, res) {
  const userFilter = getUserFilter(req);
  const [problems, revisions, activity] = await Promise.all([
    Problem.find(userFilter).lean(),
    Revision.find(userFilter).sort({ completedAt: -1 }).lean(),
    DailyActivity.find(getActivityFilter(req)).sort({ dateKey: 1 }).lean(),
  ]);

  const queue = buildRevisionQueue(problems);
  const completedToday = activity.find((day) => day.dateKey === toDateKey());
  const totalPlanned = queue.length + (completedToday?.revisionCount || 0);
  const goalCompletion = totalPlanned === 0 ? 0 : clampPercent(((completedToday?.revisionCount || 0) / totalPlanned) * 100);
  const insights = generateBehavioralInsights({ revisions, problems, activity });
  const totalTimeSpent = activity.reduce((sum, day) => sum + (day.timeSpent || 0), 0);

  return res.json({
    metrics: {
      retention: calculateRetention(revisions),
      totalTimeSpent,
      completedRevisions: completedToday?.revisionCount || 0,
      plannedRevisions: totalPlanned,
      goalCompletion,
      currentStreak: calculateStreak(activity),
      bestStreak: calculateBestStreak(activity),
      totalRevisions: revisions.length,
      activeDays: activity.filter((day) => day.solvedCount + day.revisionCount > 0).length,
    },
    insights,
  });
}

export async function getRevisionRetention(req, res) {
  const revisions = await Revision.find(getUserFilter(req)).lean();
  return res.json({
    retention: calculateRetention(revisions),
    totalRevisions: revisions.length,
    successfulRevisions: revisions.filter((revision) => revision.successful).length,
  });
}

export async function completeRevision(req, res) {
  const { problemId } = req.body;
  const confidenceLevel = Math.max(1, Math.min(parseNumber(req.body.confidenceLevel, 3), 5));
  const timeSpent = Math.max(0, parseNumber(req.body.timeSpent, 0));
  const successful = req.body.successful !== false;

  if (!problemId) {
    return res.status(422).json({ message: "Validation failed.", errors: { problemId: "Problem is required." } });
  }

  const problem = await Problem.findById(problemId);
  if (!problem) return res.status(404).json({ message: "Problem not found." });

  const revision = await Revision.create({
    userId: problem.userId || null,
    problemId: problem._id,
    problem: problem._id,
    successful,
    timeSpent,
    confidenceLevel,
    difficulty: problem.difficulty,
    topicTags: problem.topicTags,
    platform: problem.platform,
  });

  problem.revisionCount += 1;
  problem.timesSolved += successful ? 1 : 0;
  problem.failureCount += successful ? 0 : 1;
  problem.lastRevisedAt = revision.completedAt;
  problem.timeSpent += timeSpent;
  problem.totalTimeSpent = (problem.totalTimeSpent || 0) + timeSpent;
  problem.confidenceLevel = confidenceLevel;
  problem.memoryStrength = calculateMemoryStrength(problem, { successful, confidenceLevel });
  problem.nextRevisionDate = calculateNextRevisionDate({
    successful,
    revisionCount: problem.revisionCount,
    from: revision.completedAt,
  });
  problem.nextReviewDate = problem.nextRevisionDate;
  problem.confidence = confidenceLevel;
  problem.solved = successful;
  problem.lastSolvedAt = successful ? revision.completedAt : problem.lastSolvedAt;
  problem.attempts = (problem.attempts || 0) + 1;
  problem.reviewHistory = [
    ...(problem.reviewHistory || []),
    {
      revisionId: revision._id,
      successful,
      confidenceLevel,
      timeSpent,
      reviewedAt: revision.completedAt,
    },
  ].slice(-50);
  problem.completionStatus = successful ? "Completed" : "Needs Review";
  problem.status = successful ? "Solved" : "Review";

  const [successfulCount, totalCount] = await Promise.all([
    Revision.countDocuments({ problem: problem._id, successful: true }),
    Revision.countDocuments({ problem: problem._id }),
  ]);
  problem.successRate = calculateSuccessRate(successfulCount, totalCount);

  await problem.save();

  await updateDailyActivity({ userId: problem.userId || req.user?._id || req.user?.id || null, successful, timeSpent });
  const analytics = await rebuildAnalytics();

  return res.status(201).json({ revision, problem, analytics });
}

export async function startRevisionSession(req, res) {
  const userFilter = getUserFilter(req);
  const problems = await Problem.find({ ...userFilter, status: { $ne: "Unsolved" } }).lean();
  const queue = buildRevisionQueue(problems).slice(0, 10);
  const session = await SmartSession.create({
    userId: req.user?._id || req.user?.id || null,
    plannedProblems: queue.map((problem) => problem._id),
  });

  return res.status(201).json({ session, queue: queue.map(toQueueItem) });
}
