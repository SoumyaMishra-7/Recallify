import express from "express";
import { getProgressDashboard } from "../controllers/progressController.js";
import { optionalAuthenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.use(asyncHandler(optionalAuthenticate));
router.get("/dashboard", asyncHandler(getProgressDashboard));

export default router;
