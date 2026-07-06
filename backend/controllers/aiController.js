import Problem from "../models/Problem.js";
import Revision from "../models/Revision.js";
import { buildRevisionQueue } from "../utils/revisionEngine.js";

function getUserFilter(req) {
  const userId = req.user?._id || req.user?.id || null;
  return userId ? { userId } : {};
}

export async function getWeakTopics(req, res) {
  const revisions = await Revision.find(getUserFilter(req)).lean();
  const topicStats = new Map();

  revisions.forEach((revision) => {
    (revision.topicTags || []).forEach((tag) => {
      const current = topicStats.get(tag) || { tag, total: 0, failed: 0, confidenceTotal: 0 };
      current.total += 1;
      current.failed += revision.successful ? 0 : 1;
      current.confidenceTotal += revision.confidenceLevel || 1;
      topicStats.set(tag, current);
    });
  });

  const topics = [...topicStats.values()]
    .map((topic) => ({
      tag: topic.tag,
      attempts: topic.total,
      failureRate: Math.round((topic.failed / topic.total) * 100),
      averageConfidence: Math.round((topic.confidenceTotal / topic.total) * 10) / 10,
    }))
    .sort((a, b) => b.failureRate - a.failureRate || a.averageConfidence - b.averageConfidence)
    .slice(0, 8);

  return res.json({ topics });
}

export async function getRecommendations(req, res) {
  const problems = await Problem.find({ ...getUserFilter(req), status: { $ne: "Unsolved" } }).lean();
  const queue = buildRevisionQueue(problems).slice(0, 5);

  const recommendations = queue.map((problem) => ({
    problemId: String(problem._id),
    title: problem.title,
    reason: problem.memoryStrength < 40 ? "Weak memory strength" : problem.overdueDays > 0 ? "Overdue revision" : "High priority review",
    priorityScore: Math.round(problem.priorityScore || 0),
  }));

  return res.json({ recommendations });
}

export async function getBurnoutRisk(req, res) {
  const revisions = await Revision.find(getUserFilter(req)).sort({ createdAt: -1 }).limit(20).lean();
  const totalTime = revisions.reduce((sum, revision) => sum + (revision.timeSpent || 0), 0);
  const failed = revisions.filter((revision) => !revision.successful).length;
  const averageTime = revisions.length ? totalTime / revisions.length : 0;
  const failureRate = revisions.length ? failed / revisions.length : 0;
  const riskScore = Math.max(0, Math.min(Math.round(averageTime * 1.2 + failureRate * 50), 100));

  return res.json({
    riskScore,
    level: riskScore >= 70 ? "high" : riskScore >= 40 ? "medium" : "low",
    signals: {
      recentRevisionCount: revisions.length,
      averageTimeSpent: Math.round(averageTime),
      failureRate: Math.round(failureRate * 100),
    },
  });
}
