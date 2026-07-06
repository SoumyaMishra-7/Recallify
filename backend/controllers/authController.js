import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";
import { signJwt, signRefreshToken } from "../utils/jwt.js";
const refreshCookieName = "recallify_refresh";

function refreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge: (Number(process.env.JWT_REFRESH_TTL_DAYS) || 30) * 24 * 60 * 60 * 1000,
  };
}

function getClientOrigin() {
  return process.env.CLIENT_ORIGIN || "http://localhost:5173";
}

function redirectToClient(res, params = {}) {
  const url = new URL("/auth/callback", getClientOrigin());
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  return res.redirect(url.toString());
}

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    role: user.role,
    stats: user.stats || {},
    dsaProgress: user.dsaProgress || {
      solvedProblems: [],
      metrics: { totalSolved: 0, reviewQueueCount: 0 },
    },
    revisionStreak: user.revisionStreak || 0,
    totalSolved: user.totalSolved || 0,
    easySolved: user.easySolved || 0,
    mediumSolved: user.mediumSolved || 0,
    hardSolved: user.hardSolved || 0,
    currentLevel: user.currentLevel || "Rookie",
    streak: user.streak || { current: 0, best: 0 },
    createdAt: user.createdAt,
  };
}

async function createRefreshToken(user, res) {
  const refreshToken = signRefreshToken();
  const expiresAt = new Date(Date.now() + (Number(process.env.JWT_REFRESH_TTL_DAYS) || 30) * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: RefreshToken.hash(refreshToken),
    expiresAt,
  });

  res.cookie(refreshCookieName, refreshToken, refreshCookieOptions());
}

export function issueAuthResponse(user) {
  return {
    user: publicUser(user),
    accessToken: signJwt({ sub: String(user._id), email: user.email, role: user.role || "user" }),
  };
}

export async function findOrCreateOAuthUser(provider, profile) {
  const providerQuery = {
    authProviders: {
      $elemMatch: {
        provider,
        providerId: profile.providerId,
      },
    },
  };

  let user = await User.findOne(providerQuery);
  if (user) {
    if (provider === "google" && !user.googleId) user.googleId = profile.providerId;
    if (provider === "github" && !user.githubId) user.githubId = profile.providerId;
    user.name = user.name || profile.name;
    user.avatar = user.avatar || profile.avatar;
    user.dsaProgress = user.dsaProgress || { solvedProblems: [], metrics: { totalSolved: 0, reviewQueueCount: 0 } };
    await user.save();
    return { user, isNewUser: false };
  }

  user = await User.findOne({ email: profile.email });
  if (user) {
    const alreadyLinked = user.authProviders?.some((item) => item.provider === provider && item.providerId === profile.providerId);
    if (!alreadyLinked) {
      user.authProviders.push({ provider, providerId: profile.providerId, email: profile.email });
    }
    if (provider === "google") user.googleId = user.googleId || profile.providerId;
    if (provider === "github") user.githubId = user.githubId || profile.providerId;
    user.avatar = user.avatar || profile.avatar;
    user.dsaProgress = user.dsaProgress || { solvedProblems: [], metrics: { totalSolved: 0, reviewQueueCount: 0 } };
    await user.save();
    return { user, isNewUser: false };
  }

  const created = await User.create({
    name: profile.name,
    username: profile.username,
    email: profile.email,
    avatar: profile.avatar,
    googleId: provider === "google" ? profile.providerId : undefined,
    githubId: provider === "github" ? profile.providerId : undefined,
    authProviders: [{ provider, providerId: profile.providerId, email: profile.email }],
    dsaProgress: {
      solvedProblems: [],
      metrics: { totalSolved: 0, reviewQueueCount: 0 },
    },
    stats: {},
    revisionStreak: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    totalSolved: 0,
    totalRevised: 0,
    accuracy: 0,
    streak: { current: 0, best: 0 },
    platformStats: {},
  });

  return { user: created, isNewUser: true };
}

export async function register(req, res) {
  const name = String(req.body.name || "").trim();
  const username = String(req.body.username || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!name || !email || password.length < 8 || (username && username.length < 3)) {
    return res.status(422).json({
      message: "Validation failed.",
      errors: {
        name: !name ? "Name is required." : undefined,
        username: username && username.length < 3 ? "Username must be at least 3 characters." : undefined,
        email: !email ? "Email is required." : undefined,
        password: password.length < 8 ? "Password must be at least 8 characters." : undefined,
      },
    });
  }

  const existing = await User.findOne(username ? { $or: [{ email }, { username }] } : { email }).lean();
  if (existing?.email === email) return res.status(409).json({ message: "Email is already registered." });
  if (username && existing?.username === username) return res.status(409).json({ message: "Username is already taken." });

  const user = await User.create({
    name,
    username,
    email,
    password: User.hashPassword(password),
    authProviders: [{ provider: "local", providerId: email, email }],
    dsaProgress: {
      solvedProblems: [],
      metrics: { totalSolved: 0, reviewQueueCount: 0 },
    },
    streak: { current: 0, best: 0 },
  });

  await createRefreshToken(user, res);
  return res.status(201).json(issueAuthResponse(user));
}

export const signup = register;

export async function login(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  const user = await User.findOne({ email }).select("+password");
  if (!user || !user.verifyPassword(password)) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  await createRefreshToken(user, res);
  return res.json(issueAuthResponse(user));
}

export async function getMe(req, res) {
  return res.json({ user: publicUser(req.user) });
}

export async function refresh(req, res) {
  const token = req.cookies?.[refreshCookieName];
  if (!token) return res.status(401).json({ message: "Refresh token is required." });

  const tokenHash = RefreshToken.hash(token);
  const existing = await RefreshToken.findOne({ tokenHash });
  if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
    return res.status(401).json({ message: "Refresh token is invalid or expired." });
  }

  existing.revokedAt = new Date();
  await existing.save();

  const user = await User.findById(existing.userId);
  if (!user) return res.status(401).json({ message: "Authentication required." });

  await createRefreshToken(user, res);
  return res.json(issueAuthResponse(user));
}

export async function logout(req, res) {
  const token = req.cookies?.[refreshCookieName];
  if (token) {
    await RefreshToken.findOneAndUpdate({ tokenHash: RefreshToken.hash(token) }, { revokedAt: new Date() });
  }

  res.clearCookie(refreshCookieName, refreshCookieOptions());
  return res.status(204).send();
}

export async function oauthSuccess(req, res) {
  if (!req.user) return redirectToClient(res, { error: "oauth_failed" });

  await createRefreshToken(req.user, res);
  return redirectToClient(res, {
    oauth: "success",
    isNewUser: req.authInfo?.isNewUser ? "1" : "0",
  });
}
