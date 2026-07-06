import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getStoredUser, loadCurrentUser, logout as logoutRequest, startOAuth } from "./authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleAuthChanged = (event) => {
      setUser(event.detail?.user || null);
    };

    window.addEventListener("auth:changed", handleAuthChanged);
    return () => window.removeEventListener("auth:changed", handleAuthChanged);
  }, []);

  const refreshUser = useCallback(async () => {
    setLoading(true);
    try {
      const nextUser = await loadCurrentUser();
      setUser(nextUser || null);
      return nextUser;
    } finally {
      setLoading(false);
    }
  }, []);

  const loginWithGoogle = useCallback(() => {
    startOAuth("google");
  }, []);

  const loginWithGitHub = useCallback(() => {
    startOAuth("github");
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      refreshUser,
      loginWithGoogle,
      loginWithGitHub,
      logout,
    }),
    [loading, loginWithGitHub, loginWithGoogle, logout, refreshUser, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
