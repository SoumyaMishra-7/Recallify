import { apiRequest } from "../../auth/authApi";

const API_BASE = "/api/problems";

function emitAnalyticsChanged() {
  window.dispatchEvent(new CustomEvent("analytics:changed"));
}

async function request(path = "", options = {}) {
  return apiRequest(`${API_BASE}${path}`, options);
}

export function getProblems(params = {}, signal) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value && value !== "All") searchParams.set(key, value);
  });

  const query = searchParams.toString();
  return request(query ? `?${query}` : "", { signal });
}

export function createProblem(payload) {
  return request("", {
    method: "POST",
    body: JSON.stringify(payload),
  }).then((data) => {
    emitAnalyticsChanged();
    return data;
  });
}

export function updateProblem(id, payload) {
  return request(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  }).then((data) => {
    emitAnalyticsChanged();
    return data;
  });
}

export function deleteProblem(id) {
  return request(`/${id}`, { method: "DELETE" }).then((data) => {
    emitAnalyticsChanged();
    return data;
  });
}

export function reviseProblem(id) {
  return request(`/${id}/revise`, { method: "PATCH" }).then((data) => {
    emitAnalyticsChanged();
    return data;
  });
}

export function getSmartSession() {
  return request("/smart-session");
}
