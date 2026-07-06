import mongoose from "mongoose";

const analyticsSnapshotSchema = new mongoose.Schema(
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
    metrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    charts: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    reviewSignals: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    aiInsights: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

analyticsSnapshotSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

const AnalyticsSnapshot = mongoose.model("AnalyticsSnapshot", analyticsSnapshotSchema);

export default AnalyticsSnapshot;
