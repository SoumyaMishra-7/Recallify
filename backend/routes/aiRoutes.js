import express from "express";
import { getBurnoutRisk, getRecommendations, getWeakTopics } from "../controllers/aiController.js";
import { optionalAuthenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.use(asyncHandler(optionalAuthenticate));
router.get("/weak-topics", asyncHandler(getWeakTopics));
router.get("/recommendations", asyncHandler(getRecommendations));
router.get("/burnout-risk", asyncHandler(getBurnoutRisk));

export default router;
