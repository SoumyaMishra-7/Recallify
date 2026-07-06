import { apiRequest } from "../auth/authApi";

const API_BASE = "/api/revision";

function emitAnalyticsChanged() {
  window.dispatchEvent(new CustomEvent("analytics:changed"));
}

async function request(path, options = {}) {
  return apiRequest(`${API_BASE}${path}`, options);
}

export function getRevisionQueue(signal) {
  return request("/queue", { signal });
}

export function getRevisionHeatmap(signal) {
  return request("/heatmap", { signal });
}

export function getRevisionAnalytics(signal) {
  return request("/analytics", { signal });
}

export function completeRevision(payload) {
  return request("/complete", {
    method: "POST",
    body: JSON.stringify(payload),
  }).then((data) => {
    emitAnalyticsChanged();
    return data;
  });
}

export function startRevisionSession() {
  return request("/start", { method: "POST" }).then((data) => {
    emitAnalyticsChanged();
    return data;
  });
}
