import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlarmClock,
  ArrowRight,
  CalendarClock,
  ChartNoAxesCombined,
  CheckCircle2,
  CircleCheckBig,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Github,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Loader2,
  Lock,
  Mail,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PieChart,
  Play,
  ScanSearch,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  TriangleAlert,
  Trophy,
  UserPlus,
} from "lucide-react";
import { Cell, Line, LineChart, Pie, PieChart as RechartsPieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useShallow } from "zustand/react/shallow";
import dsaLogo from "./assets/dsa-logo.svg";
import {
  selectCharts,
  selectMetrics,
  selectPlatformStats,
  selectReviewSignals,
  selectRevisionRows,
  useAnalyticsStore,
} from "./analytics/analyticsStore";
import { useAnalyticsSync } from "./analytics/useAnalyticsSync";
import { useAuth } from "./auth/AuthContext.jsx";
import {
  loginWithEmail,
  refreshSession,
  registerWithEmail,
} from "./auth/authApi";

const ProblemBankPage = lazy(() => import("./components/ProblemBankPage"));
const SpacedReview = lazy(() => import("./components/SpacedReview"));
const Progress = lazy(() => import("./components/Progress"));
const MainDashboard = lazy(() => import("./components/MainDashboard"));

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, page: "dashboard", path: "/" },
  { label: "Problem Bank", icon: ListChecks, page: "problem-bank", path: "/problem-bank" },
  { label: "Spaced Review", icon: CalendarClock, page: "spaced-review", path: "/spaced-review" },
  { label: "Progress", icon: ChartNoAxesCombined, page: "progress", path: "/progress" },
  { label: "Settings", icon: Settings2, page: "settings", path: "/settings" },
];

const routeItems = [
  ...navItems,
  { page: "sign-in", path: "/sign-in" },
  { page: "auth-callback", path: "/auth/callback" },
  { page: "sign-up", path: "/sign-up" },
];

const pageByPath = routeItems.reduce((routes, item) => {
  routes[item.path] = item.page;
  return routes;
}, {});

function getPageFromPath(pathname) {
  return pageByPath[pathname] || "dashboard";
}

const cardIcons = {
  solved: CircleCheckBig,
  dueToday: AlarmClock,
  streak: Flame,
  accuracy: Target,
  weakTags: ScanSearch,
  momentum: Trophy,
};

const cardIconClasses = {
  solved: "text-cyan-300",
  dueToday: "text-amber-300",
  streak: "text-orange-300",
  accuracy: "text-blue-300",
  weakTags: "text-purple-300",
  momentum: "text-yellow-300",
};

const signalIcons = {
  focus: Crosshair,
  risk: TriangleAlert,
  improved: TrendingUp,
  platform: PieChart,
  efficiency: AlarmClock,
};

function BrandMark({ className = "h-10 w-10" }) {
  return (
    <div className={`brand-mark relative shrink-0 ${className}`}>
      <img className="relative z-10 h-full w-full object-contain" src={dsaLogo} alt="Recallify DSA logo" />
    </div>
  );
}

function AuthControls({ compact = false, onNavigate }) {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    onNavigate?.("sign-in");
  };

  return (
    <div className={`flex items-center ${compact ? "gap-2" : "gap-3"}`}>
      {!user ? (
        <>
        <button
          className="rounded-lg border border-cyan-400/30 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-400/10"
          type="button"
          onClick={() => onNavigate?.("sign-in")}
        >
          Sign in
        </button>
        <button
          className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-200"
          type="button"
          onClick={() => onNavigate?.("sign-up")}
        >
          Sign up
        </button>
        </>
      ) : (
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-white">{user.name}</p>
            <p className="text-[11px] text-slate-500">{user.email}</p>
          </div>
          {user.avatar ? (
            <img className="h-9 w-9 rounded-full border border-cyan-400/20 object-cover" src={user.avatar} alt="" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full border border-cyan-400/20 bg-cyan-400/10 text-xs font-bold text-cyan-100">
              {(user.name || user.email || "U").slice(0, 1).toUpperCase()}
            </span>
          )}
          <button
            className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-300/40 hover:bg-rose-500/10 hover:text-rose-100"
            type="button"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

const authHighlights = [
  {
    title: "Turn solved problems into retained patterns.",
    quote: "Recallify keeps my review queue honest. The weak-topic signals made daily DSA practice feel precise instead of random.",
    metric: "42%",
    label: "faster recall lift",
  },
  {
    title: "One command center for spaced review.",
    quote: "The dashboard gives me exactly what to review, when to review it, and where memory is starting to decay.",
    metric: "3.4x",
    label: "more consistent revisions",
  },
  {
    title: "Designed for focused interview prep.",
    quote: "I stopped tracking problems in scattered sheets. Recallify made progress, confidence, and next actions obvious.",
    metric: "18h",
    label: "saved per month",
  },
];

const authRedirectUrl = "/";

function GoogleGlyph() {
  return (
    <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-sm font-black text-slate-950">
      G
    </span>
  );
}

function Spinner({ className = "h-4 w-4" }) {
  return <Loader2 className={`${className} animate-spin`} />;
}

function fieldTone(value, error) {
  if (error) return "border-rose-400/60 shadow-[0_0_0_1px_rgba(251,113,133,0.2)]";
  if (value) return "border-emerald-400/50 shadow-[0_0_0_1px_rgba(52,211,153,0.16)]";
  return "border-white/10";
}

function AuthInput({ error, icon: Icon, label, type = "text", value, ...props }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">{label}</span>
      <motion.div
        animate={error ? { x: [0, -4, 4, -2, 2, 0] } : { x: 0 }}
        className={`flex items-center gap-3 rounded-xl border bg-white/70 px-4 py-3 text-slate-950 shadow-sm backdrop-blur-xl transition focus-within:border-cyan-400/70 dark:bg-black/25 dark:text-white ${fieldTone(value, error)}`}
      >
        <Icon className="h-5 w-5 text-cyan-500 dark:text-cyan-300" />
        <input
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
          type={type}
          value={value}
          {...props}
        />
      </motion.div>
      <AnimatePresence>
        {error && (
          <motion.p
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 text-xs font-medium text-rose-500 dark:text-rose-300"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </label>
  );
}

function AuthBrandPanel({ darkMode }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % authHighlights.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  const item = authHighlights[active];

  return (
    <section className="relative hidden min-h-screen overflow-hidden p-8 lg:flex lg:w-[60%]">
      <motion.div
        animate={{
          background: darkMode
            ? [
                "radial-gradient(circle at 20% 20%, rgba(34,211,238,.35), transparent 28%), radial-gradient(circle at 82% 74%, rgba(168,85,247,.32), transparent 30%), linear-gradient(135deg, #020617, #09090b)",
                "radial-gradient(circle at 76% 24%, rgba(59,130,246,.34), transparent 30%), radial-gradient(circle at 24% 78%, rgba(16,185,129,.2), transparent 30%), linear-gradient(135deg, #030712, #111827)",
                "radial-gradient(circle at 34% 72%, rgba(14,165,233,.32), transparent 28%), radial-gradient(circle at 78% 28%, rgba(236,72,153,.22), transparent 30%), linear-gradient(135deg, #020617, #09090b)",
              ]
            : [
                "radial-gradient(circle at 20% 20%, rgba(14,165,233,.35), transparent 28%), radial-gradient(circle at 82% 74%, rgba(99,102,241,.26), transparent 30%), linear-gradient(135deg, #e0f2fe, #f8fafc)",
                "radial-gradient(circle at 76% 24%, rgba(59,130,246,.25), transparent 30%), radial-gradient(circle at 24% 78%, rgba(20,184,166,.22), transparent 30%), linear-gradient(135deg, #eef2ff, #f8fafc)",
              ],
        }}
        className="absolute inset-0"
        transition={{ duration: 8, repeat: Infinity, repeatType: "mirror" }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.075)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.075)_1px,transparent_1px)] bg-[size:44px_44px] opacity-50" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />

      <div className="relative z-10 flex min-h-full w-full flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-8 shadow-2xl backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <motion.div
            animate={{ boxShadow: ["0 0 28px rgba(34,211,238,.35)", "0 0 52px rgba(168,85,247,.35)", "0 0 28px rgba(34,211,238,.35)"] }}
            className="grid h-16 w-16 place-items-center rounded-2xl border border-cyan-300/30 bg-slate-950/70"
            transition={{ duration: 3.6, repeat: Infinity }}
          >
            <BrandMark className="h-11 w-11" />
          </motion.div>
          <div>
            <p className="text-lg font-bold text-white">Recallify</p>
            <p className="text-sm text-cyan-100/80">DSA memory intelligence</p>
          </div>
        </div>

        <div className="max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-100 backdrop-blur-xl">
            <Sparkles className="h-4 w-4" />
            Adaptive review engine
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              initial={{ opacity: 0, y: 18 }}
              key={item.title}
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              <h1 className="max-w-2xl text-5xl font-black leading-[1.02] text-white xl:text-6xl">{item.title}</h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-200">{item.quote}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="grid max-w-3xl grid-cols-[12rem_1fr] gap-5">
          <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-xl">
            <p className="text-4xl font-black text-white">{item.metric}</p>
            <p className="mt-2 text-sm text-slate-300">{item.label}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/30 p-5 backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
              <span>Retention signal</span>
              <span>{active + 1}/3</span>
            </div>
            <div className="flex h-20 items-end gap-2">
              {[42, 56, 48, 68, 74, 64, 88, 92].map((height, index) => (
                <motion.span
                  animate={{ height: `${height}%` }}
                  className="flex-1 rounded-t-md bg-gradient-to-t from-cyan-400 to-emerald-300"
                  initial={{ height: "25%" }}
                  key={`${active}-${index}`}
                  transition={{ delay: index * 0.04, duration: 0.5 }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AuthPage({ mode, onNavigate }) {
  const { loginWithGitHub, loginWithGoogle } = useAuth();
  const isInitialSignIn = mode === "sign-in";
  const [view, setView] = useState(isInitialSignIn ? "sign-in" : "sign-up");
  const [darkMode, setDarkMode] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState("");

  useEffect(() => {
    setView(isInitialSignIn ? "sign-in" : "sign-up");
    setErrors({});
  }, [isInitialSignIn]);

  const switchView = (nextView) => {
    setView(nextView);
    setErrors({});
    onNavigate(nextView);
  };

  const validate = () => {
    const nextErrors = {};
    if (view === "sign-up" && !name.trim()) nextErrors.name = "Name is required.";
    if (!/^\S+@\S+\.\S+$/.test(email)) nextErrors.email = "Enter a valid email address.";
    if (password.length < 8) nextErrors.password = "Use at least 8 characters.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleOAuth = (provider) => {
    setLoading(provider);
    setErrors({});
    if (provider === "google") loginWithGoogle();
    if (provider === "github") loginWithGitHub();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setLoading("email");
    setErrors({});
    try {
      if (view === "sign-in") {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail({ name, email, password });
      }
      window.location.assign(authRedirectUrl);
    } catch (error) {
      setErrors({ ...error.errors, form: error.message || "Authentication failed." });
    } finally {
      setLoading("");
    }
  };

  const disabled = Boolean(loading);

  return (
    <section className={`${darkMode ? "dark" : ""}`}>
      <div className="flex min-h-screen bg-slate-100 text-slate-950 transition-colors dark:bg-zinc-950 dark:text-white">
        <AuthBrandPanel darkMode={darkMode} />

        <section className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden px-4 py-8 lg:w-[40%] lg:px-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(14,165,233,.18),transparent_28%),radial-gradient(circle_at_80%_88%,rgba(16,185,129,.14),transparent_30%)] dark:bg-[radial-gradient(circle_at_20%_10%,rgba(34,211,238,.16),transparent_28%),radial-gradient(circle_at_80%_88%,rgba(168,85,247,.12),transparent_30%)]" />

          <button
            aria-label="Toggle color theme"
            className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white/70 text-slate-700 shadow-sm backdrop-blur transition hover:scale-105 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            type="button"
            onClick={() => setDarkMode((value) => !value)}
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <div className="relative z-10 w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <BrandMark className="h-12 w-12" />
              <div>
                <p className="text-lg font-bold">Recallify</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">DSA memory intelligence</p>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200/80 bg-white/75 p-4 shadow-[0_24px_80px_-32px_rgba(15,23,42,.45)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.055] dark:shadow-[0_24px_90px_-30px_rgba(34,211,238,.22)] sm:p-6">
              <div className="mb-6 grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100 p-1 text-sm font-bold dark:border-white/10 dark:bg-black/25">
                {[
                  ["sign-in", "Login"],
                  ["sign-up", "Sign up"],
                ].map(([key, label]) => (
                  <button
                    className={`relative rounded-xl px-4 py-3 transition ${view === key ? "text-slate-950 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:text-slate-500 dark:hover:text-slate-200"}`}
                    key={key}
                    type="button"
                    onClick={() => switchView(key)}
                  >
                    {view === key && <motion.span className="absolute inset-0 rounded-xl bg-white shadow-sm dark:bg-white/10" layoutId="auth-tab" />}
                    <span className="relative">{label}</span>
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  animate={{ opacity: 1, rotateY: 0, y: 0 }}
                  exit={{ opacity: 0, rotateY: view === "sign-in" ? -8 : 8, y: -8 }}
                  initial={{ opacity: 0, rotateY: view === "sign-in" ? 8 : -8, y: 8 }}
                  key={view}
                  transition={{ duration: 0.32, ease: "easeOut" }}
                >
                  <form onSubmit={handleSubmit}>
                      <div className="mb-6">
                        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-cyan-400/15 text-cyan-500 dark:text-cyan-200">
                          {view === "sign-in" ? <ShieldCheck className="h-7 w-7" /> : <UserPlus className="h-7 w-7" />}
                        </div>
                        <h2 className="text-3xl font-black tracking-tight">{view === "sign-in" ? "Welcome back" : "Create your account"}</h2>
                        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                          {view === "sign-in" ? "Continue into your revision dashboard." : "Start building a smarter DSA review loop."}
                        </p>
                      </div>

                      <div className="grid gap-3">
                        <motion.button
                          className="flex w-full items-center justify-center gap-3 rounded-xl border border-blue-200 bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 disabled:opacity-70"
                          disabled={disabled}
                          type="button"
                          onClick={() => handleOAuth("google")}
                          whileHover={{ scale: disabled ? 1 : 1.02 }}
                          whileTap={{ scale: disabled ? 1 : 0.98 }}
                        >
                          {loading === "google" ? <Spinner /> : <GoogleGlyph />}
                          Continue with Google
                        </motion.button>
                        <motion.button
                          className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/20 disabled:opacity-70 dark:border-white/10"
                          disabled={disabled}
                          type="button"
                          onClick={() => handleOAuth("github")}
                          whileHover={{ scale: disabled ? 1 : 1.02 }}
                          whileTap={{ scale: disabled ? 1 : 0.98 }}
                        >
                          {loading === "github" ? <Spinner /> : <Github className="h-5 w-5" />}
                          Continue with GitHub
                        </motion.button>
                      </div>

                      <div className="my-6 flex items-center gap-3">
                        <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">or continue with email</span>
                        <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
                      </div>

                      <div className="space-y-4">
                        {view === "sign-up" && (
                          <AuthInput
                            autoComplete="name"
                            error={errors.name}
                            icon={UserPlus}
                            label="Name"
                            onChange={(event) => setName(event.target.value)}
                            placeholder="Ada Lovelace"
                            value={name}
                          />
                        )}
                        <AuthInput
                          autoComplete="email"
                          error={errors.email}
                          icon={Mail}
                          label="Email"
                          onChange={(event) => setEmail(event.target.value)}
                          placeholder="you@example.com"
                          value={email}
                        />
                        <div className="relative">
                          <AuthInput
                            autoComplete={view === "sign-in" ? "current-password" : "new-password"}
                            error={errors.password}
                            icon={Lock}
                            label="Password"
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Minimum 8 characters"
                            type={showPassword ? "text" : "password"}
                            value={password}
                          />
                          <button
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-9 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                            type="button"
                            onClick={() => setShowPassword((value) => !value)}
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {errors.form && <p className="mt-4 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-500 dark:text-rose-200">{errors.form}</p>}

                      <motion.button
                        className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-cyan-300 via-sky-400 to-emerald-300 px-5 py-4 text-sm font-black text-slate-950 shadow-[0_18px_40px_-18px_rgba(34,211,238,.8)] disabled:cursor-not-allowed disabled:opacity-70"
                        disabled={disabled}
                        type="submit"
                        whileHover={{ scale: disabled ? 1 : 1.025 }}
                        whileTap={{ scale: disabled ? 1 : 0.98 }}
                      >
                        {loading === "email" ? <Spinner /> : <ArrowRight className="h-5 w-5" />}
                        {view === "sign-in" ? "Login securely" : "Create account"}
                      </motion.button>
                    </form>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}

function formatDate(value) {
  if (!value) return "Not scheduled";
  return new Intl.DateTimeFormat("en", { month: "short", day: "2-digit" }).format(new Date(value));
}

function difficultyClass(difficulty) {
  if (difficulty === "Easy") return "text-emerald-300";
  if (difficulty === "Medium") return "text-amber-300";
  return "text-rose-300";
}

function Sidebar({ collapsed, onToggle, activePage, onPageChange, dueToday = 0, weakestTopic = "" }) {
  return (
    <aside className={`glass fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-white/10 bg-white/5 px-4 py-5 backdrop-blur-xl transition-[width] duration-300 lg:flex ${collapsed ? "w-20" : "w-64"}`}>
      <div className="flex items-center gap-3 px-2">
        <BrandMark />
        {!collapsed && (
          <div>
            <p className="text-sm font-semibold tracking-wide text-white">Recallify</p>
            <p className="text-xs text-slate-500">DSA command center</p>
          </div>
        )}
      </div>

      <nav className="mt-8 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.page;
          return (
            <button
              className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${collapsed ? "justify-center" : ""} ${
                active
                  ? "bg-cyan-500/10 font-medium text-cyan-100 shadow-cyan"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
              key={item.label}
              title={collapsed ? item.label : undefined}
              type="button"
              onClick={() => onPageChange(item.page)}
            >
              {active && !collapsed && <span className="absolute left-0 top-2 h-6 w-0.5 rounded-full bg-cyan-400"></span>}
              <Icon className={`h-4 w-4 ${active ? "text-cyan-300" : ""}`} />
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <button
        className={`mt-6 flex items-center gap-3 rounded-lg border border-white/10 px-3 py-2.5 text-sm text-slate-400 transition hover:border-cyan-400/40 hover:bg-white/5 hover:text-white ${collapsed ? "justify-center" : ""}`}
        type="button"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        onClick={onToggle}
      >
        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        {!collapsed && <span>Collapse</span>}
      </button>

      {!collapsed && (
        <div className="mt-auto rounded-lg border border-cyan-400/20 bg-gradient-to-br from-cyan-500/15 to-purple-600/15 p-4 shadow-cyan">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-200">Today</p>
          <p className="mt-2 text-2xl font-bold">{dueToday}</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            {dueToday ? `reviews due${weakestTopic ? ` with ${weakestTopic} needing attention.` : "."}` : "No reviews due right now."}
          </p>
        </div>
      )}

    </aside>
  );
}

function AnalyticsCards() {
  const { metrics, spacedRepetition } = useAnalyticsStore(
    useShallow((state) => ({
      metrics: state.metrics,
      spacedRepetition: state.spacedRepetition,
    })),
  );
  const loading = useAnalyticsStore((state) => state.loading);
  const analytics = useMemo(
    () => [
      {
        label: "Solved",
        value: String(metrics.solvedCount),
        note: metrics.solvedCount ? `${metrics.totalRevisions} real revisions` : "No solved problems yet",
        key: "solved",
      },
      {
        label: "Due Today",
        value: String(metrics.dueToday),
        note: `${spacedRepetition.overdue} overdue`,
        key: "dueToday",
      },
      {
        label: "Streak",
        value: `${metrics.currentStreak}d`,
        note: `best ${metrics.bestStreak}d`,
        key: "streak",
      },
      {
        label: "Accuracy",
        value: `${metrics.accuracy}%`,
        note: `7-day ${metrics.rolling7DayAccuracy}%`,
        key: "accuracy",
      },
      {
        label: "Weak Tags",
        value: String(metrics.weakTopicCount),
        note: metrics.weakestTopic || "No weak topic yet",
        key: "weakTags",
      },
      {
        label: "Momentum",
        value: `${metrics.momentumScore}%`,
        note: `${metrics.productivityScore}% productivity`,
        key: "momentum",
      },
    ],
    [metrics, spacedRepetition],
  );

  return (
    <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
      {analytics.map((item) => {
        const Icon = cardIcons[item.key] || CircleCheckBig;
        return (
          <article className={`glass rounded-xl p-4 transition hover:border-cyan-500/50 ${item.key === "solved" ? "bg-gradient-to-br from-cyan-500/20 to-purple-600/20" : ""}`} key={item.label}>
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs">{item.label}</span>
              <Icon className={`h-4 w-4 ${cardIconClasses[item.key] || "text-cyan-300"}`} />
            </div>
            <p className="mt-4 text-2xl font-bold">{loading ? "..." : item.value}</p>
            <p className={`mt-1 text-xs ${item.key === "accuracy" ? "text-emerald-300" : "text-slate-500"}`}>{item.note}</p>
          </article>
        );
      })}
    </section>
  );
}

function Charts() {
  const charts = useAnalyticsStore(selectCharts);
  const metrics = useAnalyticsStore(selectMetrics);
  const weakTopics = useAnalyticsStore((state) => state.weakTopics);
  const confidenceTrend = charts.confidenceTrend?.length ? charts.confidenceTrend : [{ dateKey: "No data", confidence: 0, retention: 0 }];
  const pieData = [
    { name: "Solved", value: metrics.solvedCount },
    { name: "Queue", value: metrics.dueToday },
  ];
  const solvedRatio = metrics.solvedCount + metrics.dueToday ? Math.round((metrics.solvedCount / (metrics.solvedCount + metrics.dueToday)) * 100) : 0;

  return (
    <section className="mb-6 grid min-w-0 gap-4 xl:grid-cols-[1fr_18rem]">
      <div className="glass min-w-0 rounded-xl p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold">Weak Topics</h2>
            <p className="mt-1 text-sm text-slate-500">Confidence trend across the last 14 days</p>
          </div>
          <div className="flex gap-2 text-xs text-slate-400">
            {(weakTopics.length ? weakTopics.slice(0, 2) : [{ topic: "No weak topics" }]).map((topic, index) => (
              <span className={`rounded-full border px-3 py-1 ${index === 0 ? "border-cyan-400/20 bg-cyan-400/10 text-cyan-200" : "border-purple-400/20 bg-purple-400/10 text-purple-200"}`} key={topic.topic}>
                {topic.topic}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-5 h-40 min-h-40 min-w-0 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={confidenceTrend}>
              <XAxis dataKey="dateKey" hide />
              <YAxis domain={[0, 100]} hide />
              <Tooltip contentStyle={{ background: "#020617", border: "1px solid rgba(255,255,255,.12)", borderRadius: 8 }} />
              <Line type="monotone" dataKey="confidence" stroke="#22d3ee" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="retention" stroke="#a855f7" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass flex min-w-0 items-center justify-center rounded-xl p-4">
        <div className="relative h-44 min-h-44 w-44 min-w-44">
          <ResponsiveContainer width="100%" height="100%">
            <RechartsPieChart>
              <Pie data={pieData} innerRadius={58} outerRadius={74} dataKey="value" startAngle={90} endAngle={-270}>
                <Cell fill="#22d3ee" />
                <Cell fill="rgba(255,255,255,.1)" />
              </Pie>
            </RechartsPieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold">{solvedRatio}%</span>
            <span className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Solved</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function RevisionTable() {
  const rows = useAnalyticsStore(selectRevisionRows);
  const [search, setSearch] = useState("");
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) => [row.title, row.platform, row.difficulty, ...(row.tags || [])].join(" ").toLowerCase().includes(term));
  }, [rows, search]);

  return (
    <section className="glass rounded-xl p-4">
      <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Revision Queue</h2>
          <p className="mt-1 text-sm text-slate-500">Prioritized by confidence decay and last solved date.</p>
        </div>
        <label className="relative mx-auto w-full max-w-xl xl:mx-0">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-cyan-200" />
          <input className="w-full rounded-xl border border-cyan-400/30 bg-black/30 py-3 pl-12 pr-4 text-sm text-white outline-none shadow-[0_0_15px_rgba(0,242,255,0.3)] transition placeholder:text-slate-600 focus:border-cyan-300 focus:shadow-[0_0_24px_rgba(0,242,255,0.45)]" onChange={(event) => setSearch(event.target.value)} placeholder="Search problems, tags, platforms..." value={search} />
        </label>
      </div>

      <div className="scroll-soft overflow-x-auto">
        <table className="w-full table-auto text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-slate-500">
              {["Problem", "Platform", "Tags", "Difficulty", "Confidence", "Dates", "Revision Count", "Status"].map((heading) => (
                <th className="whitespace-nowrap px-4 py-3 font-semibold" key={heading}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredRows.map((row) => (
              <tr className="transition hover:bg-white/[0.07]" key={row.id}>
                <td className="whitespace-nowrap px-4 py-4">
                  <div className="font-semibold text-white">{row.title}</div>
                  <div className="mt-1 text-xs text-slate-500">Memory {row.memoryStrength}/100</div>
                </td>
                <td className="px-4 py-4">
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">{row.platform || "Unknown"}</span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex gap-2">
                    {(row.tags || []).slice(0, 3).map((tag) => (
                      <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300" key={tag}>{tag}</span>
                    ))}
                    {(row.tags || []).length === 0 && <span className="text-xs text-slate-500">No tags</span>}
                  </div>
                </td>
                <td className="px-4 py-4"><span className={`text-sm font-semibold ${difficultyClass(row.difficulty)}`}>{row.difficulty}</span></td>
                <td className="px-4 py-4">
                  <div className="flex min-w-28 gap-1">
                    {[1, 2, 3, 4, 5].map((segment) => (
                      <span className={`h-2 flex-1 rounded-full ${segment <= row.confidenceLevel ? "bg-cyan-300" : "bg-white/10"}`} key={segment}></span>
                    ))}
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-slate-400">{formatDate(row.lastRevisedAt || row.solvedAt)} to {formatDate(row.nextRevisionDate)}</td>
                <td className="px-4 py-4 text-slate-300">{row.revisionCount}</td>
                <td className="px-4 py-4">
                  {row.overdueDays > 0 ? <TriangleAlert className="h-5 w-5 text-rose-300" /> : <CheckCircle2 className="h-5 w-5 text-emerald-300" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredRows.length === 0 && (
          <div className="rounded-xl border border-dashed border-cyan-400/20 bg-cyan-500/5 p-8 text-center text-sm text-slate-400">
            No live revision queue items yet. Add solved problems or wait for scheduled reviews.
          </div>
        )}
      </div>
    </section>
  );
}

function InsightsPanel() {
  const signals = useAnalyticsStore(selectReviewSignals);
  const platformStats = useAnalyticsStore(selectPlatformStats);

  return (
    <aside className="fixed bottom-0 right-0 top-0 z-20 hidden w-80 overflow-y-auto border-l border-white/10 bg-black/20 p-5 backdrop-blur-xl xl:block">
      <div className="mb-5">
        <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">Insights</p>
        <h2 className="mt-2 text-xl font-bold">Review Signals</h2>
      </div>

      <div className="space-y-4">
        {signals.length === 0 && (
          <article className="glass rounded-xl border-cyan-400/30 p-4 shadow-cyan">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-200"><Crosshair className="h-5 w-5" /></div>
              <div>
                <h3 className="text-sm font-semibold">Awaiting Signals</h3>
                <p className="text-xs text-slate-500">No real activity yet</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">Add solved problems and complete revisions to generate personalized review signals.</p>
          </article>
        )}

        {signals.map((signal) => {
          const Icon = signalIcons[signal.type] || Crosshair;
          const tone = signal.severity === "high" ? "border-rose-400/30 shadow-rose text-rose-200" : signal.severity === "medium" ? "border-amber-400/30 text-amber-200" : "border-cyan-400/30 shadow-cyan text-cyan-200";
          return (
            <article className={`glass rounded-xl p-4 ${tone}`} key={signal.id}>
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white/10 p-2"><Icon className="h-5 w-5" /></div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{signal.title}</h3>
                  <p className="text-xs text-slate-500">{signal.subtitle}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-300">{signal.message}</p>
            </article>
          );
        })}

        {platformStats.length > 0 && (
          <article className="glass rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-600/20 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Platform Mix</h3>
            <PieChart className="h-5 w-5 text-purple-200" />
          </div>
          <div className="mt-5 space-y-3">
            {platformStats.slice(0, 4).map((item, index) => (
              <div key={item.platform}>
                <div className="mb-1 flex justify-between text-xs text-slate-400"><span>{item.platform}</span><span>{item.share}%</span></div>
                <div className="h-2 rounded-full bg-white/10"><div className={`h-2 rounded-full ${index === 0 ? "bg-cyan-300" : index === 1 ? "bg-emerald-300" : "bg-blue-300"}`} style={{ width: `${item.share}%` }}></div></div>
              </div>
            ))}
          </div>
        </article>
        )}
      </div>
    </aside>
  );
}

function PlaceholderPage({ title }) {
  return (
    <section className="glass rounded-xl p-8 shadow-2xl">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-sm text-slate-400">This section is ready to be connected next. Use the sidebar to open the Problem Bank view.</p>
    </section>
  );
}

function PageLoader() {
  return (
    <section className="glass rounded-xl p-8 text-sm text-slate-400">
      Loading live workspace...
    </section>
  );
}

function AuthCallbackPage({ onNavigate }) {
  const [message, setMessage] = useState("Completing sign in...");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");

    if (error) {
      setMessage("OAuth sign in failed. Please try again.");
      window.setTimeout(() => onNavigate("sign-in"), 1400);
      return;
    }

    refreshSession()
      .then(() => {
        window.history.replaceState({}, "", "/");
        onNavigate("dashboard");
      })
      .catch(() => {
        setMessage("Session could not be completed. Please sign in again.");
        window.setTimeout(() => onNavigate("sign-in"), 1400);
      });
  }, [onNavigate]);

  return (
    <section className="grid min-h-screen place-items-center">
      <div className="glass rounded-xl p-8 text-sm text-slate-300">
        <Spinner className="mb-4 h-6 w-6" />
        {message}
      </div>
    </section>
  );
}

function DashboardPage({ onNavigate }) {
  return <MainDashboard onNavigate={onNavigate} />;
}

export default function App() {
  useAnalyticsSync();
  const [collapsed, setCollapsed] = useState(false);
  const [activePage, setActivePage] = useState(() => getPageFromPath(window.location.pathname));
  const metrics = useAnalyticsStore(selectMetrics);
  const isAuthPage = activePage === "sign-in" || activePage === "sign-up" || activePage === "auth-callback";

  useEffect(() => {
    const handlePopState = () => {
      setActivePage(getPageFromPath(window.location.pathname));
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handlePageChange = (page) => {
    const route = routeItems.find((item) => item.page === page);
    if (!route) return;

    setActivePage(page);

    if (window.location.pathname !== route.path) {
      window.history.pushState({}, "", route.path);
    }
  };

  const renderPage = () => {
    if (activePage === "sign-in") return <AuthPage mode="sign-in" onNavigate={handlePageChange} />;
    if (activePage === "auth-callback") return <AuthCallbackPage onNavigate={handlePageChange} />;
    if (activePage === "sign-up") return <AuthPage mode="sign-up" onNavigate={handlePageChange} />;
    if (activePage === "problem-bank") return <ProblemBankPage />;
    if (activePage === "spaced-review") return <SpacedReview />;
    if (activePage === "dashboard") return <DashboardPage onNavigate={handlePageChange} />;
    if (activePage === "progress") return <Progress />;
    return <PlaceholderPage title={navItems.find((item) => item.page === activePage)?.label || "Coming Soon"} />;
  };

  return (
    <>
      <div className="grid-fade pointer-events-none fixed inset-0 opacity-80"></div>
      <div className="relative flex min-h-screen">
        {!isAuthPage && <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} activePage={activePage} onPageChange={handlePageChange} dueToday={metrics.dueToday} weakestTopic={metrics.weakestTopic} />}

        <main className={`flex min-w-0 flex-1 flex-col transition-[margin] duration-300 ${isAuthPage ? "" : `px-4 py-5 lg:px-6 ${collapsed ? "lg:ml-20" : "lg:ml-64"}`}`}>
          {!isAuthPage && <header className="glass sticky top-4 z-20 mb-6 flex items-center justify-between rounded-xl px-4 py-3 lg:hidden">
            <div className="flex items-center gap-3">
              <BrandMark className="h-9 w-9" />
              <span className="text-sm font-semibold">Recallify</span>
            </div>
            <div className="flex items-center gap-2">
              <AuthControls compact onNavigate={handlePageChange} />
              <button className="rounded-lg border border-white/10 p-2 text-slate-300">
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </header>}

          {!isAuthPage && <header className="mb-6 hidden items-center justify-end lg:flex">
            <AuthControls onNavigate={handlePageChange} />
          </header>}

          <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>
        </main>

      </div>
    </>
  );
}
