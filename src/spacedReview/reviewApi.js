import { apiRequest } from "../auth/authApi";

const API_BASE = "/api/revision";

function emitAnalyticsChanged() {
  window.dispatchEvent(new CustomEvent("analytics:changed"));
}

function request(path, options = {}) {
  return apiRequest(`${API_BASE}${path}`, options);
}

export function getReviewQueue(signal, limit = 50) {
  return request(`/queue?limit=${limit}`, { signal });
}

export function getReviewHeatmap(signal, days = 90) {
  return request(`/heatmap?days=${days}`, { signal });
}

export function getReviewStats(signal) {
  return request("/stats", { signal });
}

export function gradeReviewCard(cardId, payload) {
  return request(`/${cardId}/grade`, {
    method: "POST",
    body: JSON.stringify(payload),
  }).then((data) => {
    emitAnalyticsChanged();
    return data;
  });
}
