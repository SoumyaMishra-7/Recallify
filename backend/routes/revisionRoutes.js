import express from "express";
import { gradeReviewCard, getReviewHeatmap, getReviewQueue, getReviewStats } from "../controllers/reviewController.js";
import { optionalAuthenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.use(asyncHandler(optionalAuthenticate));
router.get("/queue", asyncHandler(getReviewQueue));
router.get("/heatmap", asyncHandler(getReviewHeatmap));
router.get("/stats", asyncHandler(getReviewStats));
router.get("/analytics", asyncHandler(getReviewStats));
router.post("/:cardId/grade", asyncHandler(gradeReviewCard));

export default router;
