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

const app = (
  <QueryClientProvider client={queryClient}>
    <AuthProvider><App /></AuthProvider>
  </QueryClientProvider>
);
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {clerkPublishableKey ? <ClerkProvider afterSignOutUrl="/" publishableKey={clerkPublishableKey}>{app}</ClerkProvider> : app}
  </React.StrictMode>,
);
