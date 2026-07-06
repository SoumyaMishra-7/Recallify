import mongoose from "mongoose";

export const DIFFICULTIES = ["Easy", "Medium", "Hard"];
export const STATUSES = ["Unsolved", "In Progress", "Solved", "Review"];
export const COMPLETION_STATUSES = ["Pending", "Completed", "Needs Review"];

const problemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
      index: true,
    },
    platform: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    problemLink: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    difficulty: {
      type: String,
      required: true,
      enum: DIFFICULTIES,
      index: true,
    },
    topicTags: {
      type: [String],
      default: [],
      index: true,
      set: (tags) =>
        Array.isArray(tags)
          ? [...new Set(tags.map((tag) => String(tag).trim()).filter(Boolean))].slice(0, 20)
          : [],
    },
    tags: {
      type: [String],
      default: undefined,
    },
    solved: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastSolvedAt: {
      type: Date,
      default: null,
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: STATUSES,
      default: "Solved",
      index: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 4000,
    },
    solvedAt: {
      type: Date,
      required: true,
      index: true,
    },
    revisionCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastRevisedAt: {
      type: Date,
      default: null,
      index: true,
    },
    nextRevisionDate: {
      type: Date,
      default: null,
      index: true,
    },
    nextReviewDate: {
      type: Date,
      default: null,
      index: true,
    },
    timesSolved: {
      type: Number,
      default: 1,
      min: 0,
    },
    completionStatus: {
      type: String,
      enum: COMPLETION_STATUSES,
      default: "Completed",
      index: true,
    },
    timeSpent: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalTimeSpent: {
      type: Number,
      default: 0,
      min: 0,
    },
    confidenceLevel: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
      index: true,
    },
    confidence: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
      index: true,
    },
    reviewHistory: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    mistakes: {
      type: [String],
      default: [],
    },
    attempts: {
      type: Number,
      default: 1,
      min: 0,
    },
    completionTime: {
      type: Number,
      default: 0,
      min: 0,
    },
    memoryStrength: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
      index: true,
    },
    successRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    failureCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isImportant: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

problemSchema.index({ title: "text", platform: "text", topicTags: "text" });
problemSchema.index({ createdAt: -1 });
problemSchema.index({ userId: 1, nextRevisionDate: 1 });
problemSchema.index({ userId: 1, isImportant: -1, solvedAt: -1, createdAt: -1 });
problemSchema.index({ userId: 1, difficulty: 1 });
problemSchema.index({ userId: 1, memoryStrength: 1 });

const Problem = mongoose.model("Problem", problemSchema);

export default Problem;
