import assert from "node:assert/strict";
import test from "node:test";
import { computeNextState, computeRetrievability, FSRS_DEFAULT_WEIGHTS, nextIntervalDays } from "./index.js";

test("ships the published 17 FSRS default weights used by the scheduler", () => {
  assert.equal(FSRS_DEFAULT_WEIGHTS.length, 17);
  assert.deepEqual(FSRS_DEFAULT_WEIGHTS.slice(0, 4), [0.4072, 1.1829, 3.1262, 15.4722]);
  assert.equal(FSRS_DEFAULT_WEIGHTS[8], 1.616);
  assert.equal(FSRS_DEFAULT_WEIGHTS[10], 1.0824);
});

test("computes retrievability with the FSRS forgetting curve", () => {
  const r = computeRetrievability({
    stability: 10,
    lastReviewedAt: "2026-01-01T00:00:00.000Z",
  }, "2026-01-10T00:00:00.000Z");

  assert.equal(Number(r.toFixed(6)), 0.909091);
});

test("computes first-review state from reference defaults", () => {
  const next = computeNextState({ stability: 0, difficulty: 5, reps: 0, lapses: 0 }, 3, {
    now: "2026-01-01T00:00:00.000Z",
  });

  assert.equal(Number(next.stability.toFixed(4)), 3.1262);
  assert.equal(Number(next.difficulty.toFixed(4)), 5.3146);
  assert.equal(next.state, "review");
  assert.equal(next.reps, 1);
  assert.equal(next.due.toISOString(), "2026-01-04T03:01:43.680Z");
});

test("updates mature review state with the requested formula and retention interval", () => {
  const next = computeNextState({
    stability: 10,
    difficulty: 5,
    reps: 4,
    lapses: 0,
    lastReviewedAt: "2026-01-01T00:00:00.000Z",
  }, 4, {
    now: "2026-01-10T00:00:00.000Z",
  });

  assert.equal(Number(next.retrievability.toFixed(6)), 0.909091);
  assert.equal(Number(next.difficulty.toFixed(4)), 3.9349);
  assert.ok(next.stability > 10);
  assert.equal(Number(next.intervalDays.toFixed(4)), Number(nextIntervalDays(next.stability).toFixed(4)));
});

test("ratings separate mature intervals and failed recall returns in ten minutes", () => {
  const card = { stability: 10, difficulty: 5, reps: 4, lastReviewedAt: "2026-01-01T00:00:00Z" };
  const options = { now: "2026-01-10T00:00:00Z" };
  const [again, hard, good, easy] = [1,2,3,4].map(grade => computeNextState(card, grade, options));
  assert.equal(again.due.getTime() - Date.parse(options.now), 600000);
  assert.ok(again.stability < card.stability);
  assert.ok(hard.intervalDays < good.intervalDays && good.intervalDays < easy.intervalDays);
});
