"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, setCsrfToken } from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  signup: (payload: {
    email: string;
    password: string;
    full_name: string;
    college?: string;
    academic_year?: string;
    branch?: string;
    phone?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  hasPermission: (code: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const data = await apiFetch<{ user: User | null; csrf_token: string | null }>(
        "/api/auth/me",
        { cache: "no-store" }
      );
      setUser(data.user);
      setCsrfToken(data.csrf_token);
    } catch {
      // Treat unreachable API softly for public pages
      setUser(null);
      setCsrfToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ user: User | null; csrf_token: string | null }>("/api/auth/me", {
      cache: "no-store",
    })
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setCsrfToken(data.csrf_token);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setCsrfToken(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ user: User; csrf_token: string }>("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setUser(data.user);
    setCsrfToken(data.csrf_token);
    return data.user;
  }, []);

  const signup = useCallback(
    async (payload: {
      email: string;
      password: string;
      full_name: string;
      college?: string;
      academic_year?: string;
      branch?: string;
      phone?: string;
    }) => {
      const data = await apiFetch<{ user: User; csrf_token: string }>("/api/auth/signup", {
        method: "POST",
        body: payload,
      });
      setUser(data.user);
      setCsrfToken(data.csrf_token);
      return data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setCsrfToken(null);
    }
  }, []);

  const hasPermission = useCallback(
    (code: string) => {
      return Boolean(user?.permissions?.includes(code));
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{ user, loading, error, refresh, login, signup, logout, hasPermission }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
