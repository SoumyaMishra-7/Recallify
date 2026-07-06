import crypto from "node:crypto";

const algorithm = "HS256";

function base64UrlEncode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function base64UrlDecode(value) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
}

function signPayload(data, secret) {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function signJwt(payload, { expiresInSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS) || 900 } = {}) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is required for authentication.");

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode({ alg: algorithm, typ: "JWT" });
  const body = base64UrlEncode({ ...payload, iat: now, exp: now + expiresInSeconds });
  const signature = signPayload(`${header}.${body}`, secret);

  return `${header}.${body}.${signature}`;
}

export function signRefreshToken() {
  return crypto.randomBytes(48).toString("base64url");
}

export function verifyJwt(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is required for authentication.");

  const [header, body, signature] = String(token || "").split(".");
  if (!header || !body || !signature) throw new Error("Invalid token.");

  const expected = signPayload(`${header}.${body}`, secret);
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    throw new Error("Invalid token signature.");
  }

  const decodedHeader = base64UrlDecode(header);
  if (decodedHeader.alg !== algorithm) throw new Error("Unsupported token algorithm.");

  const payload = base64UrlDecode(body);
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) throw new Error("Token expired.");

  return payload;
}
