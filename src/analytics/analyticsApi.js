import { apiRequest } from "../auth/authApi";

const API_BASE = "/api";

async function request(path, options = {}) {
  return apiRequest(`${API_BASE}${path}`, options);
}

export function getGlobalAnalytics(signal) {
  return request("/analytics/global", { signal });
}

export function emitAnalyticsChanged() {
  window.dispatchEvent(new CustomEvent("analytics:changed"));
}
