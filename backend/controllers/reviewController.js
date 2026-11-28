import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import Revision from "../models/Revision.js";
import DailyActivity from "../models/DailyActivity.js";
import Problem from "../models/Problem.js";
import ReviewCard from "../models/ReviewCard.js";
import ReviewLog from "../models/ReviewLog.js";
import User from "../models/User.js";
import { computeNextState, computeRetrievability } from "../fsrs/index.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function parseLimit(value, fallback = 20, max = 100) {
  const parsed = Number(value);
  return Math.max(1, Math.min(Number.isFinite(parsed) ? Math.floor(parsed) : fallback, max));
}

function getUserId(req) {
  return req.user?._id || req.user?.id || null;
}

function getUserFilter(req) {
  const userId = getUserId(req);
  return { userId: new mongoose.Types.ObjectId(String(userId)) };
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
  try { dateKeyInTimezone(new Date(), user?.timezone || "UTC"); return user?.timezone || "UTC"; } catch { return "UTC"; }
}

function publicCard(card, now = new Date()) {
  const problem = Array.isArray(card.problem) ? card.problem[0] : (card.problem || card.problemId);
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
    notes: problem?.notes || "",
    mistakes: problem?.mistakes || [],
    previews: Object.fromEntries([1,2,3,4].map(g => [g, computeNextState(card, g, { now }).intervalDays])),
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
  const tracked = await ReviewCard.distinct("problemId", getUserFilter(req));
  const problems = await Problem.find({ ...getUserFilter(req), status: { $in: ["Solved", "Review"] }, _id: { $nin: tracked } }).lean();
  if (!problems.length) return;

  try { await ReviewCard.bulkWrite(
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
    })), { ordered: false },
  ); } catch (error) { if (error.code !== 11000 && !error.writeErrors?.every(item => item.code === 11000)) throw error; }
}

export async function getReviewQueue(req, res) {
  await seedCardsFromSolvedProblems(req);
  const limit = parseLimit(req.query.limit);
  const now = new Date();
  const [result] = await ReviewCard.aggregate([
    { $match: { ...getUserFilter(req), due: { $lte: now } } },
    { $lookup: { from: "problems", localField: "problemId", foreignField: "_id", as: "problem" } },
    { $unwind: "$problem" },
    { $match: { "problem.userId": getUserFilter(req).userId, "problem.status": { $in: ["Solved", "Review"] } } },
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
  const upcoming = await ReviewCard.aggregate([
    { $match: { ...getUserFilter(req), due: { $gt: now } } },
    { $lookup: { from: "problems", localField: "problemId", foreignField: "_id", as: "problem" } },
    { $unwind: "$problem" },
    { $match: { "problem.userId": getUserFilter(req).userId, "problem.status": { $in: ["Solved", "Review"] } } },
    { $sort: { due: 1 } }, { $limit: limit },
  ]);
  return res.json({ queue, upcoming: upcoming.map(card => publicCard(card, now)) });
}

class ReviewError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function recordGrade(req, { cardId, grade, clientLogId, timeSpentMs, expectedReps, allowEarly = false }) {
  const filter = getUserFilter(req);
  const timezone = await userTimezone(getUserId(req));
  return mongoose.connection.transaction(async session => {
    const card = await ReviewCard.findOne({ _id: cardId, ...filter }).session(session);
    if (!card) throw new ReviewError(404, "Review card not found.");
    const problem = await Problem.findOne({ _id: card.problemId, ...filter, status: { $in: ["Solved", "Review"] } }).session(session);
    if (!problem) throw new ReviewError(404, "Tracked problem not found.");
    const existing = await ReviewLog.findOne({ ...filter, cardId, clientLogId }).session(session).lean();
    if (existing) {
      if (existing.grade !== grade) throw new ReviewError(409, "This review has a different saved grade.");
      return { card: publicCard({ ...card.toObject(), problemId: problem.toObject() }), log: existing, problem, idempotent: true };
    }
    if (expectedReps !== undefined && expectedReps !== card.reps) throw new ReviewError(409, "Card changed. Refresh the queue.");
    const now = new Date();
    if (!allowEarly && card.due > now) throw new ReviewError(409, "Card is not due yet.");
    const next = computeNextState(card.toObject(), grade, { now });
    const minutes = Math.round(timeSpentMs / 60000);
    const successful = grade !== 1;
    const [log] = await ReviewLog.create([{
      ...filter, cardId: card._id, problemId: problem._id, grade, reviewedAt: now, elapsedDays: next.elapsedDays,
      stabilityBefore: card.stability, stabilityAfter: next.stability, difficultyBefore: card.difficulty,
      difficultyAfter: next.difficulty, retrievability: next.retrievability, timeSpentMs, clientLogId
    }], { session });
    for (const key of ["stability","difficulty","reps","lapses","state","due","lastReviewedAt"]) card[key] = next[key];
    await card.save({ session });
    const [revision] = await Revision.create([{
      ...filter, problemId: problem._id, problem: problem._id, completedAt: now, successful,
      timeSpent: minutes, confidenceLevel: grade, difficulty: problem.difficulty, topicTags: problem.topicTags, platform: problem.platform
    }], { session });
    problem.lastRevisedAt = now;
    problem.nextRevisionDate = next.due;
    problem.nextReviewDate = next.due;
    problem.status = successful ? "Solved" : "Review";
    problem.completionStatus = successful ? "Completed" : "Needs Review";
    problem.solved = successful;
    if (successful) problem.lastSolvedAt = now;
    problem.confidenceLevel = grade;
    problem.confidence = grade;
    problem.memoryStrength = [0,20,55,80,100][grade];
    problem.revisionCount = (problem.revisionCount || 0) + 1;
    problem.attempts = (problem.attempts || 0) + 1;
    problem.timesSolved = (problem.timesSolved || 0) + Number(successful);
    problem.failureCount = (problem.failureCount || 0) + Number(!successful);
    problem.timeSpent = (problem.timeSpent || 0) + minutes;
    problem.totalTimeSpent = (problem.totalTimeSpent || 0) + minutes;
    problem.successRate = Math.round(100 * Math.max(0, problem.revisionCount - problem.failureCount) / problem.revisionCount);
    problem.reviewHistory = [...(problem.reviewHistory || []), { revisionId: revision._id, successful, confidenceLevel: grade, timeSpent: minutes, reviewedAt: now }].slice(-50);
    await problem.save({ session });
    const day = dateKeyInTimezone(now, timezone);
    await DailyActivity.findOneAndUpdate({ ...filter, dateKey: day }, {
      $setOnInsert: { ...filter, dateKey: day },
      $inc: { revisionCount: 1, timeSpent: minutes, successfulRevisions: Number(successful), failedRevisions: Number(!successful) }
    }, { session, upsert: true });
    return { card: publicCard({ ...card.toObject(), problemId: problem.toObject() }), log, problem, idempotent: false };
  });
}

function gradeInput(body = {}) {
  const grade = Number(body.grade), clientLogId = typeof body.clientLogId === "string" ? body.clientLogId.trim() : "";
  const timeSpentMs = Number(body.timeSpentMs ?? 0), expectedReps = body.expectedReps === undefined ? undefined : Number(body.expectedReps);
  if (![1,2,3,4].includes(grade) || !clientLogId || clientLogId.length > 200 || !Number.isFinite(timeSpentMs) || timeSpentMs < 0 || timeSpentMs > DAY_MS || (expectedReps !== undefined && (!Number.isInteger(expectedReps) || expectedReps < 0))) throw new ReviewError(422, "Invalid review payload.");
  return { grade, clientLogId, timeSpentMs, expectedReps };
}
function sendReviewError(error, res) {
  if (error instanceof ReviewError) return res.status(error.status).json({ message: error.message });
  if (error.code === 11000) return res.status(409).json({ message: "Concurrent review. Refresh and retry." });
  throw error;
}
export async function gradeReviewCard(req, res) {
  const { cardId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(cardId)) return res.status(404).json({ message: "Review card not found." });
  try {
    const result = await recordGrade(req, { cardId, ...gradeInput(req.body) });
    return res.status(result.idempotent ? 200 : 201).json(result);
  } catch (error) { return sendReviewError(error, res); }
}
export async function reviseTrackedProblem(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).json({ message: "Problem not found." });
  const problem = await Problem.findOne({ _id: req.params.id, ...getUserFilter(req), status: { $in: ["Solved", "Review"] } });
  if (!problem) return res.status(404).json({ message: "Mark the problem solved first." });
  const card = await ensureReviewCardForProblem(problem, problem.nextRevisionDate || new Date());
  try {
    const result = await recordGrade(req, { cardId: card._id, ...gradeInput({ grade: req.body?.grade ?? 3, clientLogId: req.body?.clientLogId || randomUUID(), timeSpentMs: req.body?.timeSpentMs ?? 0, expectedReps: req.body?.expectedReps ?? card.reps }), allowEarly: true });
    return res.json(result);
  } catch (error) { return sendReviewError(error, res); }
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
  const [dueCount] = await ReviewCard.aggregate([{ $match: { ...getUserFilter(req), due: { $lte: new Date() } } }, { $lookup: { from: "problems", localField: "problemId", foreignField: "_id", as: "problem" } }, { $unwind: "$problem" }, { $match: { "problem.userId": getUserFilter(req).userId, "problem.status": { $in: ["Solved","Review"] } } }, { $count: "count" }]);
  const done = todayActivity?.revisionCount || 0;
  const planned = done + (dueCount?.count || 0);
  const retention = summary?.total ? Math.round((summary.remembered / summary.total) * 100) : 0;

  let streak = 0;
  let cursor = new Date(`${todayKey}T00:00:00.000Z`);
  const activeKeys = new Set(activity.map((day) => day.dateKey));
  if (!activeKeys.has(todayKey)) cursor = new Date(cursor.getTime() - DAY_MS);
  while (activeKeys.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  let bestStreak = 0, run = 0, previous = null;
  for (const key of [...activeKeys].sort()) { const day = Date.parse(key); run = previous !== null && day - previous === DAY_MS ? run + 1 : 1; bestStreak = Math.max(bestStreak, run); previous = day; }
  return res.json({
    metrics: {
      retention,
      totalTimeSpent: Math.round((summary?.totalTimeMs || 0) / 60000),
      completedRevisions: todayActivity?.revisionCount || 0,
      plannedRevisions: planned,
      goalCompletion: planned ? Math.round(100 * done / planned) : 0,
      currentStreak: streak,
      bestStreak,
      totalRevisions: summary?.total || 0,
      activeDays: activity.length,
    },
    insights: [],
  });
}

export async function startTrackingProblem(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).json({ message: "Problem not found." });
  const problem = await Problem.findOne({ _id: req.params.id, ...getUserFilter(req), status: { $in: ["Solved", "Review"] } });
  if (!problem) return res.status(404).json({ message: "Problem not found." });

  const card = await ensureReviewCardForProblem(problem, problem.nextRevisionDate || new Date());
  return res.status(201).json({ card: publicCard({ ...card.toObject(), problemId: problem.toObject() }) });
}
