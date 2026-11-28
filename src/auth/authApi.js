const AUTH_BASE = "/api/auth";
const OAUTH_BASE = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:5000" : window.location.origin);
const ACCESS_TOKEN_KEY = "recallify_access_token";
const USER_KEY = "recallify_user";

let accessToken = window.localStorage.getItem(ACCESS_TOKEN_KEY) || "";
let currentUser = JSON.parse(window.localStorage.getItem(USER_KEY) || "null");

function emitAuthChanged() {
  window.dispatchEvent(new CustomEvent("auth:changed", { detail: { user: currentUser, isAuthenticated: Boolean(accessToken) } }));
}

export function getAccessToken() {
  return accessToken;
}

export function getStoredUser() {
  return currentUser;
}

export function setSession({ accessToken: nextAccessToken, user }) {
  accessToken = nextAccessToken || "";
  currentUser = user || null;

  if (accessToken) window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  else window.localStorage.removeItem(ACCESS_TOKEN_KEY);

  if (currentUser) window.localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
  else window.localStorage.removeItem(USER_KEY);

  emitAuthChanged();
}

export function clearSession() {
  setSession({ accessToken: "", user: null });
}

async function parseResponse(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || fallbackMessage);
    error.status = response.status;
    error.errors = data.errors || {};
    throw error;
  }
  return data;
}

export async function authRequest(path, options = {}) {
  const response = await fetch(`${AUTH_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  return parseResponse(response, "Authentication request failed.");
}

export async function loginWithEmail(email, password) {
  const data = await authRequest("/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setSession(data);
  return data;
}

export async function registerWithEmail({ name, username, email, password }) {
  const data = await authRequest("/register", {
    method: "POST",
    body: JSON.stringify({ name, username, email, password }),
  });
  setSession(data);
  return data;
}

export function startOAuth(provider) {
  window.location.href = `${OAUTH_BASE}/api/auth/${provider}`;
}

export async function refreshSession() {
  const data = await authRequest("/refresh", { method: "POST" });
  setSession(data);
  return data;
}

export async function loadCurrentUser() {
  if (!accessToken) return null;

  const response = await fetch(`${AUTH_BASE}/me`, {
    credentials: "include",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (response.status === 401) {
    const refreshed = await refreshSession();
    return refreshed.user;
  }

  const data = await parseResponse(response, "Unable to load current user.");
  currentUser = data.user || null;
  if (currentUser) window.localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
  emitAuthChanged();
  return currentUser;
}

export async function logout() {
  await fetch(`${AUTH_BASE}/logout`, {
    method: "POST",
    credentials: "include",
  }).catch(() => {});
  clearSession();
}

export async function apiRequest(path, options = {}) {
  const makeRequest = () =>
    fetch(path, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });

  let response = await makeRequest();

  if (response.status === 401) {
    try {
      await refreshSession();
      response = await makeRequest();
    } catch (error) {
      clearSession();
      throw error;
    }
  }

  if (response.status === 204) return null;
  return parseResponse(response, "Request failed.");
}
