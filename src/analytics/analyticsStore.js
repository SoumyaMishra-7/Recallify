import { create } from "zustand";
import { persist } from "zustand/middleware";

const emptyAnalytics = {
  user: null,
  solvedProblems: [],
  reviewQueue: [],
  revisionHistory: [],
  confidenceScores: [],
  topicPerformance: [],
  streakData: { current: 0, best: 0 },
  sessionLogs: [],
  spacedRepetition: { dueToday: 0, overdue: 0, load: 0, forgettingProbability: 0 },
  activityHeatmap: [],
  platformStats: [],
  weakTopics: [],
  reviewSignals: [],
  aiInsights: [],
  dailyProgress: [],
  charts: {
    confidenceTrend: [],
    topicMastery: [],
    weeklyConsistency: [],
    revisionVelocity: [],
    weakTopicProgression: [],
    spacedRepetitionLoad: [],
  },
  metrics: {
    solvedCount: 0,
    dueToday: 0,
    currentStreak: 0,
    bestStreak: 0,
    retention: 0,
    accuracy: 0,
    weakTopicCount: 0,
    totalRevisions: 0,
    completedRevisions: 0,
    plannedRevisions: 0,
    goalCompletion: 0,
    totalTimeSpent: 0,
    activeDays: 0,
    rolling7DayAccuracy: 0,
    reviewCompletionRate: 0,
    overdueRatio: 0,
    productivityScore: 0,
    momentumScore: 0,
    forgettingProbability: 0,
    averageSolveTime: 0,
    strongestTopic: "",
    weakestTopic: "",
  },
  generatedAt: "",
};

export const useAnalyticsStore = create(
  persist(
    (set) => ({
      ...emptyAnalytics,
      loading: true,
      error: "",
      hydrated: false,
      setAnalytics: (payload) => set({ ...emptyAnalytics, ...payload, loading: false, error: "", hydrated: true }),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error, loading: false, hydrated: true }),
      resetAnalytics: () => set({ ...emptyAnalytics, loading: false, error: "", hydrated: true }),
    }),
    {
      name: "snapster-analytics",
      partialize: (state) => ({
        user: state.user,
        solvedProblems: state.solvedProblems,
        reviewQueue: state.reviewQueue,
        revisionHistory: state.revisionHistory,
        confidenceScores: state.confidenceScores,
        topicPerformance: state.topicPerformance,
        streakData: state.streakData,
        sessionLogs: state.sessionLogs,
        spacedRepetition: state.spacedRepetition,
        activityHeatmap: state.activityHeatmap,
        platformStats: state.platformStats,
        weakTopics: state.weakTopics,
        reviewSignals: state.reviewSignals,
        aiInsights: state.aiInsights,
        dailyProgress: state.dailyProgress,
        charts: state.charts,
        metrics: state.metrics,
        generatedAt: state.generatedAt,
      }),
    },
  ),
);

export const selectDashboardCards = (state) => [
  {
    label: "Solved",
    value: String(state.metrics.solvedCount),
    note: state.metrics.solvedCount ? `${state.metrics.totalRevisions} real revisions` : "No solved problems yet",
    key: "solved",
  },
  {
    label: "Due Today",
    value: String(state.metrics.dueToday),
    note: `${state.spacedRepetition.overdue} overdue`,
    key: "dueToday",
  },
  {
    label: "Streak",
    value: `${state.metrics.currentStreak}d`,
    note: `best ${state.metrics.bestStreak}d`,
    key: "streak",
  },
  {
    label: "Accuracy",
    value: `${state.metrics.accuracy}%`,
    note: `7-day ${state.metrics.rolling7DayAccuracy}%`,
    key: "accuracy",
  },
  {
    label: "Weak Tags",
    value: String(state.metrics.weakTopicCount),
    note: state.metrics.weakestTopic || "No weak topic yet",
    key: "weakTags",
  },
  {
    label: "Momentum",
    value: `${state.metrics.momentumScore}%`,
    note: `${state.metrics.productivityScore}% productivity`,
    key: "momentum",
  },
];

export const selectRevisionRows = (state) => state.reviewQueue;
export const selectReviewSignals = (state) => state.reviewSignals;
export const selectPlatformStats = (state) => state.platformStats;
export const selectCharts = (state) => state.charts;
export const selectMetrics = (state) => state.metrics;
