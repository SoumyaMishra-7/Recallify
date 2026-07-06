import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    username: {
      type: String,
      trim: true,
      maxlength: 80,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    googleId: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    githubId: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    password: {
      type: String,
      select: false,
    },
    authProviders: {
      type: [
        {
          provider: {
            type: String,
            enum: ["local", "google", "github"],
            required: true,
          },
          providerId: {
            type: String,
            required: true,
            trim: true,
          },
          email: {
            type: String,
            lowercase: true,
            trim: true,
          },
          linkedAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },
    avatar: {
      type: String,
      default: "",
      trim: true,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      index: true,
    },
    timezone: {
      type: String,
      default: "UTC",
      trim: true,
      maxlength: 80,
    },
    stats: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    dsaProgress: {
      solvedProblems: {
        type: [mongoose.Schema.Types.Mixed],
        default: [],
      },
      metrics: {
        totalSolved: {
          type: Number,
          default: 0,
          min: 0,
        },
        reviewQueueCount: {
          type: Number,
          default: 0,
          min: 0,
        },
      },
    },
    revisionStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    easySolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    mediumSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    hardSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentLevel: {
      type: String,
      default: "Rookie",
      trim: true,
    },
    streak: {
      current: {
        type: Number,
        default: 0,
        min: 0,
      },
      best: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
    totalSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRevised: {
      type: Number,
      default: 0,
      min: 0,
    },
    accuracy: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    platformStats: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

userSchema.statics.hashPassword = function hashPassword(password) {
  return bcrypt.hashSync(String(password), 12);
};

userSchema.methods.verifyPassword = function verifyPassword(password) {
  return bcrypt.compareSync(String(password), String(this.password || ""));
};

userSchema.index({ "authProviders.provider": 1, "authProviders.providerId": 1 });

const User = mongoose.model("User", userSchema);

export default User;
