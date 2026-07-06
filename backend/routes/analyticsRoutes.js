import express from "express";
import { getGlobalAnalytics } from "../controllers/analyticsController.js";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.use(asyncHandler(authenticate));
router.get("/global", asyncHandler(getGlobalAnalytics));

export default router;
