import mongoose from "mongoose";

const revisionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Problem",
      index: true,
    },
    problem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Problem",
      required: true,
      index: true,
    },
    completedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    successful: {
      type: Boolean,
      default: true,
      index: true,
    },
    timeSpent: {
      type: Number,
      default: 0,
      min: 0,
    },
    confidenceLevel: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      index: true,
    },
    difficulty: {
      type: String,
      required: true,
      index: true,
    },
    topicTags: {
      type: [String],
      default: [],
      index: true,
    },
    platform: {
      type: String,
      default: "",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

revisionSchema.index({ completedAt: -1 });
revisionSchema.index({ userId: 1, createdAt: -1 });
revisionSchema.index({ userId: 1, problemId: 1 });

const Revision = mongoose.model("Revision", revisionSchema);

export default Revision;
