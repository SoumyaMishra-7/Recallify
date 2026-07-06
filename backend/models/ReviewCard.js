import mongoose from "mongoose";

const reviewCardSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true, index: true },
    stability: { type: Number, default: 0, min: 0 },
    difficulty: { type: Number, default: 5, min: 1, max: 10 },
    reps: { type: Number, default: 0, min: 0 },
    lapses: { type: Number, default: 0, min: 0 },
    state: { type: String, enum: ["new", "learning", "review", "relearning"], default: "new", index: true },
    due: { type: Date, default: Date.now, index: true },
    lastReviewedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

reviewCardSchema.index({ userId: 1, due: 1 });
reviewCardSchema.index({ userId: 1, problemId: 1 }, { unique: true });

const ReviewCard = mongoose.model("ReviewCard", reviewCardSchema);

export default ReviewCard;
