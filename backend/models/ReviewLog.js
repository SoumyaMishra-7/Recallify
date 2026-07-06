import mongoose from "mongoose";

const reviewLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    cardId: { type: mongoose.Schema.Types.ObjectId, ref: "ReviewCard", required: true, index: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true, index: true },
    grade: { type: Number, enum: [1, 2, 3, 4], required: true },
    reviewedAt: { type: Date, default: Date.now, index: true },
    elapsedDays: { type: Number, default: 0, min: 0 },
    stabilityBefore: { type: Number, default: 0, min: 0 },
    stabilityAfter: { type: Number, default: 0, min: 0 },
    difficultyBefore: { type: Number, default: 5, min: 1, max: 10 },
    difficultyAfter: { type: Number, default: 5, min: 1, max: 10 },
    retrievability: { type: Number, default: 0, min: 0, max: 1 },
    timeSpentMs: { type: Number, default: 0, min: 0 },
    clientLogId: { type: String, required: true, unique: true, trim: true },
  },
  { timestamps: true, versionKey: false },
);

reviewLogSchema.index({ userId: 1, reviewedAt: -1 });

const ReviewLog = mongoose.model("ReviewLog", reviewLogSchema);

export default ReviewLog;
