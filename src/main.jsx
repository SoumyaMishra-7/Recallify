import React from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClerkProvider } from "@clerk/react";
import App from "./App.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import "./index.css";

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnReconnect: true,
    },
  },
});

function MissingClerkConfig() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <section className="mx-auto max-w-2xl rounded-xl border border-cyan-400/20 bg-white/[0.04] p-6 shadow-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Configuration Required</p>
        <h1 className="mt-4 text-3xl font-bold">Missing Clerk publishable key</h1>
        <p className="mt-3 text-sm leading-6 text-slate-300">
          Add your Clerk publishable key to a local Vite environment file, then restart the dev server.
        </p>
        <pre className="mt-5 overflow-x-auto rounded-lg border border-white/10 bg-black/35 p-4 text-sm text-cyan-100">
          <code>VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here</code>
        </pre>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {clerkPublishableKey ? (
      <ClerkProvider afterSignOutUrl="/" publishableKey={clerkPublishableKey}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <App />
          </AuthProvider>
        </QueryClientProvider>
      </ClerkProvider>
    ) : (
      <MissingClerkConfig />
    )}
  </React.StrictMode>,
);
