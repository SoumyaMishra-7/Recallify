import mongoose from "mongoose";

const userProblemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Problem",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["Unsolved", "In Progress", "Solved", "Review"],
      default: "Solved",
      index: true,
    },
    attempts: {
      type: Number,
      default: 1,
      min: 0,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 4000,
    },
    lastSolvedDate: {
      type: Date,
      default: null,
      index: true,
    },
    nextRevisionDate: {
      type: Date,
      default: null,
      index: true,
    },
    easeFactor: {
      type: Number,
      default: 2.5,
      min: 1.3,
    },
    interval: {
      type: Number,
      default: 1,
      min: 1,
    },
    revisionCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    confidenceLevel: {
      type: Number,
      default: 3,
      min: 1,
      max: 5,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

userProblemSchema.index({ userId: 1, problemId: 1 }, { unique: true });

const UserProblem = mongoose.model("UserProblem", userProblemSchema);

export default UserProblem;
