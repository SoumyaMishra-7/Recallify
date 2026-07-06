import mongoose from "mongoose";

const dailyActivitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      index: true,
    },
    solvedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    revisionCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    timeSpent: {
      type: Number,
      default: 0,
      min: 0,
    },
    successfulRevisions: {
      type: Number,
      default: 0,
      min: 0,
    },
    failedRevisions: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

dailyActivitySchema.index({ userId: 1, dateKey: 1 }, { unique: true });

const DailyActivity = mongoose.model("DailyActivity", dailyActivitySchema);

export default DailyActivity;
