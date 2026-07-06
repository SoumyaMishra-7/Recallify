import express from "express";
import passport from "passport";
import { getMe, login, logout, oauthSuccess, refresh, register, signup } from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

function requireOAuthConfig(provider) {
  return (req, res, next) => {
    const upper = provider.toUpperCase();
    if (!process.env[`${upper}_CLIENT_ID`] || !process.env[`${upper}_CLIENT_SECRET`]) {
      return res.status(503).json({
        message: `${provider} OAuth is not configured. Add ${upper}_CLIENT_ID and ${upper}_CLIENT_SECRET.`,
      });
    }

    return next();
  };
}

function clientCallbackUrl(error) {
  const url = new URL("/auth/callback", process.env.CLIENT_ORIGIN || "http://localhost:5173");
  if (error) url.searchParams.set("error", error);
  return url.toString();
}

function authenticateOAuthCallback(provider) {
  return (req, res, next) => {
    passport.authenticate(provider, { session: true }, (error, user, info) => {
      if (error || !user) {
        if (error) console.error(`${provider} OAuth failed:`, error.message);
        return res.redirect(clientCallbackUrl("oauth_failed"));
      }

      return req.logIn(user, { session: true }, (loginError) => {
        if (loginError) return next(loginError);
        req.authInfo = info || {};
        return next();
      });
    })(req, res, next);
  };
}

router.post("/register", asyncHandler(register));
router.post("/signup", asyncHandler(signup));
router.post("/login", asyncHandler(login));
router.get("/me", authenticate, asyncHandler(getMe));
router.get(
  "/google",
  requireOAuthConfig("google"),
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: true,
    prompt: "select_account",
  }),
);
router.get(
  "/google/callback",
  requireOAuthConfig("google"),
  authenticateOAuthCallback("google"),
  asyncHandler(oauthSuccess),
);
router.get(
  "/github",
  requireOAuthConfig("github"),
  passport.authenticate("github", {
    scope: ["read:user", "user:email"],
    session: true,
  }),
);
router.get(
  "/github/callback",
  requireOAuthConfig("github"),
  authenticateOAuthCallback("github"),
  asyncHandler(oauthSuccess),
);
router.post("/refresh", asyncHandler(refresh));
router.post("/logout", asyncHandler(logout));

export default router;
