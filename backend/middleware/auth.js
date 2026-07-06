import User from "../models/User.js";
import { verifyJwt } from "../utils/jwt.js";

export async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) return res.status(401).json({ message: "Authentication required." });

  try {
    const payload = verifyJwt(token);
    const user = await User.findById(payload.sub).lean();
    if (!user) return res.status(401).json({ message: "Authentication required." });

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

export async function optionalAuthenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return next();

  try {
    const payload = verifyJwt(token);
    const user = await User.findById(payload.sub).lean();
    if (user) req.user = user;
  } catch {
    req.user = null;
  }

  return next();
}
