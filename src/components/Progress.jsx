import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle, Loader2, Target, TrendingUp, TriangleAlert, Zap } from "lucide-react";

import { Cell, Pie, PieChart, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { apiRequest } from "../auth/authApi";

const metricIcons = {
  problemsSolved: Target,
  currentStreak: Zap,
  interviewReadiness: TrendingUp,
  revisionScore: CheckCircle,
};

const emptyDashboard = {
  metrics: [
    { title: "Problems Solved", value: "0", trend: "+0%", key: "problemsSolved" },
    { title: "Current Streak", value: "0", trend: "+0%", key: "currentStreak" },
    { title: "Interview Readiness", value: "0%", trend: "+0%", key: "interviewReadiness" },
    { title: "Revision Score", value: "0%", trend: "+0%", key: "revisionScore" },
  ],
  heatmap: [],
  monthlyTotal: 0,
  readiness: {
    value: 0,
    strongestTopic: "No data",
    weakestTopic: "No data",
    nextAction: "Complete revisions to unlock next action",
  },
  topicMastery: [],
  summary: {
    avgAccuracy: 0,
    avgSolvingTime: 0,
    retentionScore: 0,
    confidence: "No data",
  },
  queue: [],
  insights: [],
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const cardStyle = "bg-[rgba(17,24,39,0.72)] border border-white/10 backdrop-blur-md rounded-2xl";

function queueStatusColor(status) {
  if (status === "Due") return "bg-emerald-500/20 text-emerald-300";
  if (status === "Weak") return "bg-red-500/20 text-red-300";
  return "bg-yellow-500/20 text-yellow-300";
}

export default function NexusDSADashboard() {
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProgress = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/progress/dashboard", { signal });
      setDashboard({ ...emptyDashboard, ...data });
    } catch (nextError) {
      if (nextError.name !== "AbortError") setError(nextError.message || "Unable to load progress.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadProgress(controller.signal);
    return () => controller.abort();
  }, [loadProgress]);

  useEffect(() => {
    const handleChanged = () => loadProgress();
    window.addEventListener("analytics:changed", handleChanged);
    return () => window.removeEventListener("analytics:changed", handleChanged);
  }, [loadProgress]);

  const gaugeData = useMemo(
    () => [
      { name: "Completed", value: dashboard.readiness.value || 0 },
      { name: "Remaining", value: 100 - (dashboard.readiness.value || 0) },
    ],
    [dashboard.readiness.value],
  );

  const radarData = dashboard.topicMastery.length ? dashboard.topicMastery : [{ topic: "No data", value: 0 }];
  const heatmap = dashboard.heatmap.length ? dashboard.heatmap : Array.from({ length: 84 }, (_, index) => ({ id: `empty-${index}`, intensity: 0 }));

  return (
    <div className="min-h-screen bg-[#0B1120] text-white relative overflow-hidden font-sans">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(173, 150, 219,0.08),transparent_45%)]" />

      <div className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto">
        <motion.div variants={fadeUp} initial="hidden" animate="visible" className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tighter">Progress</h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 text-sm">
              Neural Engine Active
            </div>

            <div className="px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 text-sm">
              Synced
            </div>

            <div className="w-10 h-10 rounded-full bg-white/10 border border-white/10" />
          </div>
        </motion.div>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-100">
            <TriangleAlert size={18} />
            {error}
          </div>
        )}

        <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.1 }} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 mb-6">
          {dashboard.metrics.map((card) => {
            const Icon = metricIcons[card.key] || Target;

            return (
              <motion.div whileHover={{ scale: 1.02 }} key={card.key} className={`${cardStyle} p-6 relative`}>
                <div className="absolute top-4 right-4 p-2 rounded-xl bg-white/5">
                  {loading ? <Loader2 size={18} className="animate-spin text-cyan-300" /> : <Icon size={18} className="text-cyan-300" />}
                </div>

                <p className="text-slate-400 text-sm mb-3">{card.title}</p>

                <div className="flex items-end gap-2">
                  <h2 className="text-4xl font-bold tracking-tighter">{loading ? "0" : card.value}</h2>

                  <span className="text-emerald-400 text-sm mb-1">{loading ? "+0%" : card.trend}</span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
          <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.2 }} whileHover={{ scale: 1.01 }} className={`${cardStyle} p-6 xl:col-span-2`}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold tracking-tight">Learning Heatmap</h2>

              <p className="text-sm text-slate-400">Total monthly: {dashboard.monthlyTotal}</p>
            </div>

            <div className="grid grid-cols-12 sm:grid-cols-14 gap-2">
              {heatmap.map((item) => (
                <div
                  key={item.id}
                  className={`aspect-square rounded-sm ${
                    item.intensity === 0
                      ? "bg-white/5"
                      : item.intensity === 1
                      ? "bg-emerald-900"
                      : item.intensity === 2
                      ? "bg-emerald-700"
                      : item.intensity === 3
                      ? "bg-emerald-500"
                      : "bg-emerald-300"
                  }`}
                />
              ))}
            </div>

            <div className="mt-6 p-4 rounded-xl bg-cyan-500/10 border border-cyan-400/10 text-cyan-200 text-sm">
              {dashboard.monthlyTotal > 0 ? "Your learning heatmap reflects real solved and revised activity." : "Complete problems or revisions to activate your learning heatmap."}
            </div>
          </motion.div>

          <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.25 }} whileHover={{ scale: 1.01 }} className={`${cardStyle} p-6`}>
            <h2 className="text-xl font-semibold mb-6">Interview Readiness</h2>

            <div className="flex flex-col items-center">
              <div className="w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={gaugeData} innerRadius={70} outerRadius={90} startAngle={180} endAngle={0} dataKey="value">
                      <Cell fill="#ad96db" />
                      <Cell fill="rgba(255,255,255,0.08)" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="-mt-24 text-center">
                <h1 className="text-5xl font-bold">{dashboard.readiness.value}%</h1>
                <p className="text-slate-400 text-sm mt-1">Interview Ready</p>
              </div>

              <div className="w-full mt-8 space-y-4">
                <div>
                  <p className="text-slate-500 text-sm">Strongest Topic</p>
                  <p className="text-white">{dashboard.readiness.strongestTopic}</p>
                </div>

                <div>
                  <p className="text-slate-500 text-sm">Weakest Topic</p>
                  <p className="text-white">{dashboard.readiness.weakestTopic}</p>
                </div>

                <div>
                  <p className="text-slate-500 text-sm">Next Action</p>
                  <p className="text-cyan-300">{dashboard.readiness.nextAction}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
          <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.3 }} whileHover={{ scale: 1.01 }} className={`${cardStyle} p-6`}>
            <h2 className="text-xl font-semibold mb-6">Topic Mastery</h2>

            <div className="flex flex-col lg:flex-row gap-6 items-center">
              <div className="w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(255,255,255,0.08)" />
                    <PolarAngleAxis dataKey="topic" tick={{ fill: "#94A3B8", fontSize: 12 }} />

                    <Radar dataKey="value" stroke="#ad96db" fill="#ad96db" fillOpacity={0.35} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-5 w-full">
                <div>
                  <p className="text-slate-500 text-sm">Avg Accuracy</p>
                  <h3 className="text-2xl font-semibold">{dashboard.summary.avgAccuracy}%</h3>
                </div>

                <div>
                  <p className="text-slate-500 text-sm">Avg Solving Time</p>
                  <h3 className="text-2xl font-semibold">{dashboard.summary.avgSolvingTime} mins</h3>
                </div>

                <div>
                  <p className="text-slate-500 text-sm">Retention Score</p>
                  <h3 className="text-2xl font-semibold">{dashboard.summary.retentionScore}%</h3>
                </div>

                <div>
                  <p className="text-slate-500 text-sm">Confidence</p>
                  <h3 className="text-2xl font-semibold text-cyan-300">{dashboard.summary.confidence}</h3>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.35 }} whileHover={{ scale: 1.01 }} className={`${cardStyle} p-6`}>
            <h2 className="text-xl font-semibold mb-6">Smart Revision Queue</h2>

            {dashboard.queue.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {dashboard.queue.map((item) => (
                  <motion.div whileHover={{ scale: 1.02 }} key={item.id} className="bg-white/5 border border-white/5 rounded-2xl p-5">
                    <div className="inline-flex px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-xs mb-5">{item.title}</div>

                    <h3 className="text-lg font-semibold mb-3">Problem Revision</h3>

                    <p className="text-slate-400 text-sm mb-6">Confidence: {item.confidence}</p>

                    <div className={`inline-flex px-3 py-1 rounded-full text-xs ${queueStatusColor(item.status)}`}>{item.status}</div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-cyan-400/20 bg-cyan-500/5 p-8 text-center text-sm text-slate-400">
                No revision tasks yet. Complete problems and revisions to build your queue.
              </div>
            )}
          </motion.div>
        </div>

        <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.4 }} whileHover={{ scale: 1.01 }} className={`${cardStyle} p-6`}>
          <h2 className="text-xl font-semibold mb-6">AI Insights</h2>

          {dashboard.insights.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
              {dashboard.insights.slice(0, 3).map((insight) => (
                <div className="p-4" key={insight}>
                  <p className="text-slate-300">{insight}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-slate-400">
              Complete more tasks to unlock personalized progress insights.
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
