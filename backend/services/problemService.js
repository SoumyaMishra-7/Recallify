import mongoose from "mongoose";
import DailyActivity from "../models/DailyActivity.js";
import Problem from "../models/Problem.js";
import Revision from "../models/Revision.js";
import { addDays, toDateKey } from "../utils/dateKeys.js";
import { normalizeProblemPayload } from "../utils/problemValidation.js";
import { calculateMemoryStrength, calculateNextRevisionDate, calculateSuccessRate } from "../utils/revisionEngine.js";

export const PROBLEM_NOT_FOUND_MESSAGE = "Problem not found.";
export const VALIDATION_FAILED_MESSAGE = "Validation failed.";

const ALL_FILTER_VALUE = "All";
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;
const SMART_SESSION_LIMIT = 10;
const MS_PER_DAY = 86_400_000;
const SCORE_BY_DIFFICULTY = {
  Hard: 35,
  Medium: 20,
  Easy: 10,
};
const SCORE_BY_STATUS = {
  Unsolved: 30,
  "In Progress": 20,
  Review: 25,
  Solved: 0,
};

export function buildUserFilter(userId) {
  return userId ? { userId } : {};
}

export function isValidProblemId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePositiveInt(value, fallback, max) {
  const parsed = Number(value);
  const safeValue = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
  return Math.min(safeValue, max);
}

export function parsePagination(query) {
  const limit = parsePositiveInt(query.limit, DEFAULT_LIMIT, MAX_LIMIT);
  const page = parsePositiveInt(query.page, DEFAULT_PAGE, Number.MAX_SAFE_INTEGER);

  return {
    limit,
    page,
    skip: (page - 1) * limit,
  };
}

export function parseProblemFilters(query) {
  const filter = {};
  const search = String(query.search || "").trim();

  if (search) {
    const pattern = new RegExp(escapeRegExp(search), "i");
    filter.$or = [{ title: pattern }, { platform: pattern }, { topicTags: pattern }];
  }

  if (query.difficulty && query.difficulty !== ALL_FILTER_VALUE) filter.difficulty = query.difficulty;
  if (query.platform && query.platform !== ALL_FILTER_VALUE) filter.platform = query.platform;
  if (query.topic && query.topic !== ALL_FILTER_VALUE) filter.topicTags = query.topic;
  if (query.status && query.status !== ALL_FILTER_VALUE) filter.status = query.status;

  return filter;
}

function applyCreateDefaults(problemPayload, userId) {
  const nextRevisionDate = addDays(problemPayload.solvedAt, 1);
  const solved = problemPayload.status === "Solved" || problemPayload.completionStatus === "Completed";

  return {
    ...problemPayload,
    tags: problemPayload.topicTags || [],
    totalTimeSpent: problemPayload.timeSpent || 0,
    nextRevisionDate,
    nextReviewDate: nextRevisionDate,
    solved,
    lastSolvedAt: solved ? problemPayload.solvedAt : null,
    confidence: problemPayload.confidenceLevel || 1,
    completionTime: problemPayload.timeSpent || 0,
    userId: userId || null,
  };
}

function formatFacets(facets) {
  const facet = facets[0] || {};

  return {
    topics: facet.topics?.map((item) => item._id).filter(Boolean) || [],
    platforms: facet.platforms?.map((item) => item._id).filter(Boolean) || [],
  };
}

export async function createProblemForUser(payload, userId) {
  const parsed = normalizeProblemPayload(payload);
  if (parsed.hasErrors) return { errors: parsed.errors };

  const problem = await Problem.create(applyCreateDefaults(parsed.value, userId));
  return { problem };
}

export async function listProblemsForUser(query, userId) {
  const { limit, page, skip } = parsePagination(query);
  const filter = { ...buildUserFilter(userId), ...parseProblemFilters(query) };

  const [problems, total, facets] = await Promise.all([
    Problem.find(filter).sort({ isImportant: -1, solvedAt: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Problem.countDocuments(filter),
    Problem.aggregate([
      { $match: buildUserFilter(userId) },
      {
        $facet: {
          topics: [{ $unwind: "$topicTags" }, { $group: { _id: "$topicTags" } }, { $sort: { _id: 1 } }],
          platforms: [{ $group: { _id: "$platform" } }, { $sort: { _id: 1 } }],
        },
      },
    ]),
  ]);

  return {
    problems,
    total,
    page,
    pages: Math.ceil(total / limit),
    filters: formatFacets(facets),
  };
}

export function findProblemByIdForUser(id, userId) {
  return Problem.findOne({ _id: id, ...buildUserFilter(userId) }).lean();
}

export async function updateProblemForUser(id, payload, userId) {
  const parsed = normalizeProblemPayload(payload, { partial: true });
  if (parsed.hasErrors) return { errors: parsed.errors };

  const problem = await Problem.findOneAndUpdate({ _id: id, ...buildUserFilter(userId) }, parsed.value, {
    new: true,
    runValidators: true,
  });

  return { problem };
}

export function deleteProblemForUser(id, userId) {
  return Problem.findOneAndDelete({ _id: id, ...buildUserFilter(userId) });
}

function parseRevisionInput(body, fallbackConfidenceLevel) {
  return {
    confidenceLevel: Math.max(1, Math.min(Number(body.confidenceLevel) || fallbackConfidenceLevel || 3, 5)),
    timeSpent: Math.max(0, Number(body.timeSpent) || 0),
  };
}

function buildRevisionDocument(problem, { confidenceLevel, timeSpent }) {
  return {
    userId: problem.userId || null,
    problemId: problem._id,
    problem: problem._id,
    successful: true,
    timeSpent,
    confidenceLevel,
    difficulty: problem.difficulty,
    topicTags: problem.topicTags,
    platform: problem.platform,
  };
}

function applySuccessfulRevision(problem, { confidenceLevel, timeSpent, revisedAt }) {
  problem.revisionCount += 1;
  problem.timesSolved += 1;
  problem.lastRevisedAt = revisedAt;
  problem.status = "Solved";
  problem.completionStatus = "Completed";
  problem.confidenceLevel = confidenceLevel;
  problem.confidence = confidenceLevel;
  problem.timeSpent += timeSpent;
  problem.totalTimeSpent = (problem.totalTimeSpent || 0) + timeSpent;
  problem.memoryStrength = calculateMemoryStrength(problem, { successful: true, confidenceLevel });
  problem.nextRevisionDate = calculateNextRevisionDate({ successful: true, revisionCount: problem.revisionCount, from: revisedAt });
  problem.nextReviewDate = problem.nextRevisionDate;
  problem.solved = true;
  problem.lastSolvedAt = revisedAt;
  problem.attempts = (problem.attempts || 0) + 1;
  problem.successRate = calculateSuccessRate(problem.timesSolved, problem.revisionCount);
}

function incrementDailyRevisionActivity(userId, timeSpent, dateKey) {
  return DailyActivity.findOneAndUpdate(
    userId ? { userId, dateKey } : { userId: null, dateKey },
    {
      $setOnInsert: { userId: userId || null, dateKey },
      $inc: { revisionCount: 1, timeSpent, successfulRevisions: 1 },
    },
    { upsert: true },
  );
}

export async function reviseProblemForUser(id, payload, userId) {
  const problem = await Problem.findOne({ _id: id, ...buildUserFilter(userId) });
  if (!problem) return null;

  const revisionInput = parseRevisionInput(payload, problem.confidenceLevel);
  const revisedAt = new Date();
  const dateKey = toDateKey(revisedAt);

  await Revision.create(buildRevisionDocument(problem, revisionInput));
  applySuccessfulRevision(problem, { ...revisionInput, revisedAt });
  const updatedProblem = await problem.save();
  await incrementDailyRevisionActivity(problem.userId || null, revisionInput.timeSpent, dateKey);

  return updatedProblem;
}

function daysSince(dateValue, now) {
  if (!dateValue) return 0;
  return (now - new Date(dateValue).getTime()) / MS_PER_DAY;
}

function scoreProblemForSession(problem, now) {
  const solvedAge = daysSince(problem.solvedAt, now);
  const revisedAge = problem.lastRevisedAt ? daysSince(problem.lastRevisedAt, now) : solvedAge;
  const difficultyScore = SCORE_BY_DIFFICULTY[problem.difficulty] || SCORE_BY_DIFFICULTY.Easy;
  const statusScore = SCORE_BY_STATUS[problem.status] || 0;
  const staleScore = Math.min(Math.max(revisedAge, solvedAge) * 1.5, 40);
  const importantScore = problem.isImportant ? 15 : 0;
  const revisionPenalty = Math.min(problem.revisionCount || 0, 12);

  return difficultyScore + statusScore + staleScore + importantScore - revisionPenalty;
}

export async function getSmartSessionProblemsForUser(userId, now = Date.now()) {
  const problems = await Problem.find(buildUserFilter(userId)).lean();

  return problems
    .map((problem) => ({ problem, score: scoreProblemForSession(problem, now) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, SMART_SESSION_LIMIT)
    .map((item) => item.problem);
}
