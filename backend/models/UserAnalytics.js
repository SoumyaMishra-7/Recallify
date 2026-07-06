import mongoose from "mongoose";

const userAnalyticsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "global",
      unique: true,
      index: true,
    },
    totalRevisions: {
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
    totalTimeSpent: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    bestStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastActiveDateKey: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const UserAnalytics = mongoose.model("UserAnalytics", userAnalyticsSchema);

export default UserAnalytics;
