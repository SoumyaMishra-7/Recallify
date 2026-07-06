import DailyActivity from "../models/DailyActivity.js";
import Problem from "../models/Problem.js";
import Revision from "../models/Revision.js";
import { buildGlobalAnalytics } from "../utils/globalAnalyticsEngine.js";

function getUserFilter(req) {
  const userId = req.user?._id || req.user?.id || null;
  return userId ? { userId } : {};
}

export async function getGlobalAnalytics(req, res) {
  const filter = getUserFilter(req);

  const [problems, revisions, activity] = await Promise.all([
    Problem.find(filter).sort({ solvedAt: -1, createdAt: -1 }).lean(),
    Revision.find(filter).sort({ createdAt: -1, completedAt: -1 }).lean(),
    DailyActivity.find(filter).sort({ dateKey: 1 }).lean(),
  ]);

  return res.json(buildGlobalAnalytics({ user: req.user || null, problems, revisions, activity }));
}
