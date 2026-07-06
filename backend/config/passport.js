import passport from "passport";
import { Strategy as GitHubStrategy } from "passport-github2";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/User.js";
import { findOrCreateOAuthUser } from "../controllers/authController.js";

function apiOrigin() {
  return process.env.API_ORIGIN || `http://localhost:${process.env.PORT || 5000}`;
}

function callbackUrl(provider) {
  return `${apiOrigin()}/api/auth/${provider}/callback`;
}

function doneWithUser(done, result) {
  return done(null, result.user, { isNewUser: result.isNewUser });
}

passport.serializeUser((user, done) => {
  done(null, String(user._id));
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user || false);
  } catch (error) {
    done(error);
  }
});

export function configurePassport() {
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || callbackUrl("google"),
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!profile.id || !email) {
            return done(new Error("Google did not return a usable email profile."));
          }

          const result = await findOrCreateOAuthUser("google", {
            providerId: String(profile.id),
            email: String(email).toLowerCase(),
            name: profile.displayName || email.split("@")[0],
            username: "",
            avatar: profile.photos?.[0]?.value || "",
          });

          return doneWithUser(done, result);
        } catch (error) {
          return done(error);
        }
      },
      ),
    );
  }

  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    passport.use(
      new GitHubStrategy(
      {
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: process.env.GITHUB_CALLBACK_URL || callbackUrl("github"),
        scope: ["read:user", "user:email"],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const primaryEmail =
            profile.emails?.find((item) => item.primary && item.verified)?.value ||
            profile.emails?.find((item) => item.verified)?.value ||
            profile.emails?.[0]?.value;

          if (!profile.id || !primaryEmail) {
            return done(new Error("GitHub did not return a usable email profile."));
          }

          const result = await findOrCreateOAuthUser("github", {
            providerId: String(profile.id),
            email: String(primaryEmail).toLowerCase(),
            name: profile.displayName || profile.username || primaryEmail.split("@")[0],
            username: profile.username || "",
            avatar: profile.photos?.[0]?.value || profile._json?.avatar_url || "",
          });

          return doneWithUser(done, result);
        } catch (error) {
          return done(error);
        }
      },
      ),
    );
  }

  return passport;
}

export default passport;
