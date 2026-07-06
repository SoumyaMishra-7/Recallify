import { COMPLETION_STATUSES, DIFFICULTIES, STATUSES } from "../models/Problem.js";

function isValidDate(value) {
  if (!value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
}

function normalizeTags(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((tag) => String(tag).trim()).filter(Boolean))].slice(0, 20);
}

export function normalizeProblemPayload(payload, { partial = false } = {}) {
  const errors = {};
  const normalized = {};

  const required = (field, label) => {
    if (!partial && !String(payload[field] ?? "").trim()) {
      errors[field] = `${label} is required.`;
    }
  };

  required("title", "Problem title");
  required("platform", "Platform");
  required("problemLink", "Problem link");
  required("difficulty", "Difficulty");
  required("status", "Status");

  if ("title" in payload) normalized.title = String(payload.title ?? "").trim();
  if ("platform" in payload) normalized.platform = String(payload.platform ?? "").trim();
  if ("problemLink" in payload) normalized.problemLink = String(payload.problemLink ?? "").trim();
  if ("difficulty" in payload) normalized.difficulty = String(payload.difficulty ?? "").trim();
  if ("status" in payload) normalized.status = String(payload.status ?? "").trim();
  if ("notes" in payload) normalized.notes = String(payload.notes ?? "").trim();
  if ("topicTags" in payload) normalized.topicTags = normalizeTags(payload.topicTags);
  if ("isImportant" in payload) normalized.isImportant = Boolean(payload.isImportant);
  if ("timesSolved" in payload) normalized.timesSolved = Math.max(0, Number(payload.timesSolved) || 0);
  if ("timeSpent" in payload) normalized.timeSpent = Math.max(0, Number(payload.timeSpent) || 0);
  if ("confidenceLevel" in payload) normalized.confidenceLevel = Math.max(1, Math.min(Number(payload.confidenceLevel) || 3, 5));
  if ("completionStatus" in payload) normalized.completionStatus = String(payload.completionStatus || "").trim();
  if ("failureCount" in payload) normalized.failureCount = Math.max(0, Number(payload.failureCount) || 0);

  if ("solvedAt" in payload) {
    if (!isValidDate(payload.solvedAt)) {
      errors.solvedAt = "Date solved is required.";
    } else {
      normalized.solvedAt = new Date(payload.solvedAt);
    }
  } else if (!partial) {
    errors.solvedAt = "Date solved is required.";
  }

  if (normalized.problemLink) {
    try {
      const url = new URL(normalized.problemLink);
      if (!["http:", "https:"].includes(url.protocol)) {
        errors.problemLink = "Problem link must be a valid http(s) URL.";
      }
    } catch {
      errors.problemLink = "Problem link must be a valid URL.";
    }
  }

  if (normalized.difficulty && !DIFFICULTIES.includes(normalized.difficulty)) {
    errors.difficulty = "Choose Easy, Medium, or Hard.";
  }

  if (normalized.status && !STATUSES.includes(normalized.status)) {
    errors.status = "Choose a valid status.";
  }

  if (normalized.completionStatus && !COMPLETION_STATUSES.includes(normalized.completionStatus)) {
    errors.completionStatus = "Choose a valid completion status.";
  }

  return {
    errors,
    hasErrors: Object.keys(errors).length > 0,
    value: normalized,
  };
}
