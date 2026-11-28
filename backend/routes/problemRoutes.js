import express from "express";
import {
  createProblem,
  deleteProblem,
  getProblemById,
  getProblems,
  getSmartSession,
  updateProblem,
} from "../controllers/problemController.js";
import { startTrackingProblem, reviseTrackedProblem } from "../controllers/reviewController.js";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.use(asyncHandler(authenticate));
router.route("/").post(asyncHandler(createProblem)).get(asyncHandler(getProblems));
router.get("/smart-session", asyncHandler(getSmartSession));
router.route("/:id").get(asyncHandler(getProblemById)).put(asyncHandler(updateProblem)).delete(asyncHandler(deleteProblem));
router.post("/:id/start-tracking", asyncHandler(startTrackingProblem));
router.patch("/:id/revise", asyncHandler(reviseTrackedProblem));

export default router;
