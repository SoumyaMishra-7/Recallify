import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import express from "express";
import session from "express-session";
import mongoSanitize from "express-mongo-sanitize";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import xssClean from "xss-clean";
import { connectDB } from "./config/db.js";
import passport, { configurePassport } from "./config/passport.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import aiRoutes from "./routes/aiRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import authRouter from "./routes/auth.js";
import problemRoutes from "./routes/problemRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import revisionRoutes from "./routes/revisionRoutes.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(rootDir, ".env") });
dotenv.config({ path: path.join(rootDir, ".env.local"), override: true });

const port = process.env.PORT || 5000;
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
configurePassport();

function sanitizeRequest(req, res, next) {
  ["body", "params", "headers"].forEach((key) => {
    if (req[key]) {
      mongoSanitize.sanitize(req[key]);
    }
  });

  if (req.query) {
    const sanitizedQuery = mongoSanitize.sanitize({ ...req.query });
    Object.defineProperty(req, "query", {
      value: sanitizedQuery,
      configurable: true,
      enumerable: true,
      writable: true,
    });
  }

  next();
}

app.use(helmet());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: Number(process.env.RATE_LIMIT_MAX) || 250 }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || (process.env.NODE_ENV === "production" ? false : true), credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(
  session({
    name: "recallify_oauth",
    secret: process.env.SESSION_SECRET || process.env.JWT_SECRET || "replace-this-session-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 10 * 60 * 1000,
    },
  }),
);
app.use(passport.initialize());
app.use(passport.session());
app.use(sanitizeRequest);
app.use(xssClean());

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/ai", aiRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/problems", problemRoutes);
app.use("/api/revision", revisionRoutes);
app.use("/api/progress", progressRoutes);

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(rootDir, "dist")));
  app.get("/{*splat}", (req, res) => res.sendFile(path.join(rootDir, "dist", "index.html")));
}

app.use(notFound);
app.use(errorHandler);

connectDB()
  .then(() => {
    app.listen(port, () => console.log(`API server listening on ${port}`));
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
