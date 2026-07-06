import mongoose from "mongoose";
import DailyActivity from "../models/DailyActivity.js";
import Problem from "../models/Problem.js";
import ReviewCard from "../models/ReviewCard.js";
import ReviewLog from "../models/ReviewLog.js";
import User from "../models/User.js";
import { computeNextState, computeRetrievability } from "../fsrs/index.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function parseLimit(value, fallback = 20, max = 100) {
  const parsed = Number(value);
  return Math.max(1, Math.min(Number.isFinite(parsed) ? parsed : fallback, max));
}

function getUserId(req) {
  return req.user?._id || req.user?.id || null;
}

function getUserFilter(req) {
  const userId = getUserId(req);
  return userId ? { userId } : { userId: null };
}

function dateKeyInTimezone(date = new Date(), timezone = "UTC") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

async function userTimezone(userId) {
  if (!userId) return "UTC";
  const user = await User.findById(userId).select("timezone").lean();
  return user?.timezone || "UTC";
}

function publicCard(card, now = new Date()) {
  const problem = Array.isArray(card.problem) ? card.problem[0] : card.problemId;
  const retrievability = computeRetrievability(card, now);

  return {
    id: String(card._id),
    cardId: String(card._id),
    problemId: String(problem?._id || card.problemId),
    title: problem?.title || "Untitled problem",
    platform: problem?.platform || "",
    sourceUrl: problem?.problemLink || problem?.sourceUrl || "",
    difficultyLabel: problem?.difficulty || "",
    pattern: problem?.topicTags || problem?.tags || [],
    stability: card.stability || 0,
    difficulty: card.difficulty || 5,
    reps: card.reps || 0,
    lapses: card.lapses || 0,
    state: card.state,
    due: card.due,
    dueAt: card.due,
    lastReviewedAt: card.lastReviewedAt,
    retrievability,
    retentionPercent: Math.round(retrievability * 100),
  };
}

export async function ensureReviewCardForProblem(problem, due = new Date()) {
  return ReviewCard.findOneAndUpdate(
    { userId: problem.userId || null, problemId: problem._id },
    {
      $setOnInsert: {
        userId: problem.userId || null,
        problemId: problem._id,
        due,
        state: "new",
        stability: 0,
        difficulty: 5,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
}

async function seedCardsFromSolvedProblems(req) {
  const existingCount = await ReviewCard.countDocuments(getUserFilter(req));
  if (existingCount > 0) return;

  const problems = await Problem.find({ ...getUserFilter(req), status: { $ne: "Unsolved" } }).lean();
  if (!problems.length) return;

  await ReviewCard.bulkWrite(
    problems.map((problem) => ({
      updateOne: {
        filter: { userId: problem.userId || null, problemId: problem._id },
        update: {
          $setOnInsert: {
            userId: problem.userId || null,
            problemId: problem._id,
            due: problem.nextRevisionDate || problem.nextReviewDate || problem.solvedAt || new Date(),
            state: "new",
            stability: 0,
            difficulty: 5,
          },
        },
        upsert: true,
      },
    })),
  );
}

export async function getReviewQueue(req, res) {
  await seedCardsFromSolvedProblems(req);
  const limit = parseLimit(req.query.limit);
  const now = new Date();
  const [result] = await ReviewCard.aggregate([
    { $match: { ...getUserFilter(req), due: { $lte: now } } },
    { $lookup: { from: "problems", localField: "problemId", foreignField: "_id", as: "problem" } },
    { $unwind: "$problem" },
    {
      $addFields: {
        elapsedDays: {
          $cond: [
            "$lastReviewedAt",
            { $divide: [{ $subtract: [now, "$lastReviewedAt"] }, DAY_MS] },
            0,
          ],
        },
      },
    },
    {
      $addFields: {
        retrievabilitySort: {
          $cond: [
            { $gt: ["$stability", 0] },
            { $pow: [{ $add: [1, { $divide: ["$elapsedDays", { $multiply: [9, "$stability"] }] }] }, -1] },
            0,
          ],
        },
      },
    },
    { $sort: { due: 1, retrievabilitySort: 1 } },
    { $limit: limit },
    { $group: { _id: null, cards: { $push: "$$ROOT" } } },
  ]);

  const queue = (result?.cards || []).map((card) => publicCard(card, now));
  return res.json({ queue });
}

export async function gradeReviewCard(req, res) {
  const userId = getUserId(req);
  const { cardId } = req.params;
  const grade = Number(req.body.grade);
  const clientLogId = String(req.body.clientLogId || "").trim();
  const timeSpentMs = Math.max(0, Number(req.body.timeSpentMs) || 0);

  if (!mongoose.Types.ObjectId.isValid(cardId)) return res.status(404).json({ message: "Review card not found." });
  if (![1, 2, 3, 4].includes(grade)) return res.status(422).json({ message: "Grade must be 1, 2, 3, or 4." });
  if (!clientLogId) return res.status(422).json({ message: "clientLogId is required." });

  const existingLog = await ReviewLog.findOne({ clientLogId }).lean();
  if (existingLog) {
    const card = await ReviewCard.findById(existingLog.cardId).populate("problemId").lean();
    return res.json({ card: publicCard(card), log: existingLog, idempotent: true });
  }

  const card = await ReviewCard.findOne({ _id: cardId, ...getUserFilter(req) });
  if (!card) return res.status(404).json({ message: "Review card not found." });

  const before = card.toObject();
  const next = computeNextState(before, grade);

  const log = await ReviewLog.create({
    userId: userId || null,
    cardId: card._id,
    problemId: card.problemId,
    grade,
    reviewedAt: next.lastReviewedAt,
    elapsedDays: next.elapsedDays,
    stabilityBefore: before.stability || 0,
    stabilityAfter: next.stability,
    difficultyBefore: before.difficulty || 5,
    difficultyAfter: next.difficulty,
    retrievability: next.retrievability,
    timeSpentMs,
    clientLogId,
  });

  card.stability = next.stability;
  card.difficulty = next.difficulty;
  card.reps = next.reps;
  card.lapses = next.lapses;
  card.state = next.state;
  card.due = next.due;
  card.lastReviewedAt = next.lastReviewedAt;
  await card.save();

  const timezone = await userTimezone(userId);
  await DailyActivity.findOneAndUpdate(
    { userId: userId || null, dateKey: dateKeyInTimezone(next.lastReviewedAt, timezone) },
    {
      $setOnInsert: { userId: userId || null, dateKey: dateKeyInTimezone(next.lastReviewedAt, timezone) },
      $inc: {
        revisionCount: 1,
        timeSpent: Math.round(timeSpentMs / 60000),
        successfulRevisions: grade > 1 ? 1 : 0,
        failedRevisions: grade === 1 ? 1 : 0,
      },
    },
    { upsert: true },
  );

  await Problem.findByIdAndUpdate(card.problemId, {
    $set: {
      lastRevisedAt: next.lastReviewedAt,
      nextRevisionDate: next.due,
      nextReviewDate: next.due,
      status: grade === 1 ? "Review" : "Solved",
      completionStatus: grade === 1 ? "Needs Review" : "Completed",
      memoryStrength: Math.round(computeRetrievability(card.toObject(), next.lastReviewedAt) * 100),
      confidenceLevel: grade,
      confidence: grade,
    },
    $inc: {
      revisionCount: 1,
      totalTimeSpent: Math.round(timeSpentMs / 60000),
      timeSpent: Math.round(timeSpentMs / 60000),
      failureCount: grade === 1 ? 1 : 0,
      timesSolved: grade > 1 ? 1 : 0,
    },
  });

  const populated = await ReviewCard.findById(card._id).populate("problemId").lean();
  return res.status(201).json({ card: publicCard(populated), log });
}

export async function getReviewHeatmap(req, res) {
  const days = Math.max(1, Math.min(Number(req.query.days) || 90, 365));
  const start = new Date(Date.now() - (days - 1) * DAY_MS);
  const userId = getUserId(req);
  const userObjectId = userId ? new mongoose.Types.ObjectId(String(userId)) : null;

  const rows = await ReviewLog.aggregate([
    { $match: { reviewedAt: { $gte: start } } },
    { $lookup: { from: "reviewcards", localField: "cardId", foreignField: "_id", as: "card" } },
    { $unwind: "$card" },
    { $match: { "card.userId": userObjectId } },
    {
      $group: {
        _id: { $dateTrunc: { date: "$reviewedAt", unit: "day" } },
        avgStability: { $avg: "$stabilityAfter" },
        avgRetrievability: { $avg: "$retrievability" },
        lapses: { $sum: { $cond: [{ $eq: ["$grade", 1] }, 1, 0] } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return res.json({
    heatmap: rows.map((row) => ({
      id: row._id.toISOString().slice(0, 10),
      dateKey: row._id.toISOString().slice(0, 10),
      avgStability: row.avgStability || 0,
      retrievability: row.avgRetrievability || 0,
      lapses: row.lapses || 0,
      count: row.count || 0,
      intensity: Math.min(4, Math.ceil((row.avgRetrievability || 0) * 4)),
    })),
  });
}

export async function getReviewStats(req, res) {
  const userId = getUserId(req);
  const timezone = await userTimezone(userId);
  const todayKey = dateKeyInTimezone(new Date(), timezone);
  const [summary] = await ReviewLog.aggregate([
    { $match: { userId: userId ? new mongoose.Types.ObjectId(String(userId)) : null } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        remembered: { $sum: { $cond: [{ $gt: ["$grade", 1] }, 1, 0] } },
        totalTimeMs: { $sum: "$timeSpentMs" },
      },
    },
  ]);
  const activity = await DailyActivity.find({ userId: userId || null, revisionCount: { $gt: 0 } }).sort({ dateKey: -1 }).lean();
  const todayActivity = activity.find((day) => day.dateKey === todayKey);
  const retention = summary?.total ? Math.round((summary.remembered / summary.total) * 100) : 0;

  let streak = 0;
  let cursor = new Date(`${todayKey}T00:00:00.000Z`);
  const activeKeys = new Set(activity.map((day) => day.dateKey));
  while (activeKeys.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  return res.json({
    metrics: {
      retention,
      totalTimeSpent: Math.round((summary?.totalTimeMs || 0) / 60000),
      completedRevisions: todayActivity?.revisionCount || 0,
      plannedRevisions: (todayActivity?.revisionCount || 0) + (await ReviewCard.countDocuments({ ...getUserFilter(req), due: { $lte: new Date() } })),
      goalCompletion: todayActivity?.revisionCount ? 100 : 0,
      currentStreak: streak,
      bestStreak: streak,
      totalRevisions: summary?.total || 0,
      activeDays: activity.length,
    },
    insights: [],
  });
}

export async function startTrackingProblem(req, res) {
  const problem = await Problem.findOne({ _id: req.params.id, ...getUserFilter(req) });
  if (!problem) return res.status(404).json({ message: "Problem not found." });

  const card = await ensureReviewCardForProblem(problem, new Date());
  return res.status(201).json({ card: publicCard({ ...card.toObject(), problemId: problem.toObject() }) });
}
