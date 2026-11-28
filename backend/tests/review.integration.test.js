import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import User from "../models/User.js";
import Problem from "../models/Problem.js";
import ReviewCard from "../models/ReviewCard.js";
import ReviewLog from "../models/ReviewLog.js";
import Revision from "../models/Revision.js";
import DailyActivity from "../models/DailyActivity.js";
import { getReviewQueue, gradeReviewCard, getReviewStats } from "../controllers/reviewController.js";

function request(handler, user, params = {}, body = {}) {
  const res = { statusCode: 200, data: null, status(code) { this.statusCode = code; return this; }, json(data) { this.data = data; return this; } };
  return handler({ user, params, body, query: {} }, res).then(() => res);
}
test("MongoDB replica set: due queue, grading, idempotency, isolation, persistence", async () => {
  assert.ok(process.env.RECALLIFY_TEST_MONGO_URI, "Provide an isolated test MongoDB replica set URI");
  await mongoose.connect(process.env.RECALLIFY_TEST_MONGO_URI, { dbName: "recallify_ci_" + randomUUID().replaceAll("-", ""), serverSelectionTimeoutMS: 15000 });
  try {
    await Promise.all([User, Problem, ReviewCard, ReviewLog, Revision, DailyActivity].map(model => model.init()));
    const a = await User.create({ name: "Test A", email: "a@example.test", timezone: "Asia/Kolkata" });
    const b = await User.create({ name: "Test B", email: "b@example.test" });
    const past = new Date(Date.now() - 86400000);
    const makeProblem = (user, title, status = "Solved") => Problem.create({ userId: user._id, title, platform: "Test", problemLink: "https://example.test/problem", difficulty: "Medium", status, solvedAt: past, nextRevisionDate: past, notes: "Binary search" });
    const p = await makeProblem(a, "A1");
    await makeProblem(a, "Unsolved", "Unsolved");
    await makeProblem(b, "B1");
    let result = await request(getReviewQueue, a);
    assert.equal(result.data.queue.length, 1);
    const card = result.data.queue[0];
    assert.equal(card.title, "A1");
    assert.equal(card.notes, "Binary search");
    await makeProblem(a, "A2");
    result = await request(getReviewQueue, a);
    assert.equal(result.data.queue.length, 2);
    const payload = { grade: 1, clientLogId: randomUUID(), timeSpentMs: 60000, expectedReps: 0 };
    assert.equal((await request(gradeReviewCard, b, { cardId: card.id }, payload)).statusCode, 404);
    const graded = await request(gradeReviewCard, a, { cardId: card.id }, payload);
    assert.equal(graded.statusCode, 201);
    assert.equal(graded.data.card.reps, 1);
    assert.equal(new Date(graded.data.card.due).getTime() - new Date(graded.data.card.lastReviewedAt).getTime(), 600000);
    const duplicate = await request(gradeReviewCard, a, { cardId: card.id }, payload);
    assert.equal(duplicate.statusCode, 200);
    assert.equal(duplicate.data.idempotent, true);
    assert.equal((await request(gradeReviewCard, a, { cardId: card.id }, { ...payload, clientLogId: randomUUID(), expectedReps: 1 })).statusCode, 409);
    assert.equal(await ReviewLog.countDocuments({ userId: a._id }), 1);
    assert.equal(await Revision.countDocuments({ userId: a._id }), 1);
    assert.equal((await Problem.findById(p._id)).status, "Review");
    assert.equal((await Problem.findById(p._id)).nextRevisionDate.getTime(), new Date(graded.data.card.due).getTime());
    assert.equal((await DailyActivity.findOne({ userId: a._id })).revisionCount, 1);
    result = await request(getReviewQueue, a);
    assert.equal(result.data.queue.length, 1);
    assert.equal(result.data.upcoming[0].id, card.id);
    assert.equal((await request(getReviewStats, a)).data.metrics.totalRevisions, 1);
    await ReviewCard.updateOne({ _id: card.id }, { due: past });
    assert.equal((await request(getReviewQueue, a)).data.queue.length, 2);
    const good = await request(gradeReviewCard, a, { cardId: card.id }, { grade: 3, clientLogId: randomUUID(), expectedReps: 1 });
    assert.equal(good.statusCode, 201);
    assert.equal((await Problem.findById(p._id)).status, "Solved");
    assert.equal((await request(getReviewStats, a)).data.metrics.totalRevisions, 2);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
