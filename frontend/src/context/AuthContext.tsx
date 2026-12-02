import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { User } from "../lib/types";

interface AuthState {
  user: User | null;
  /** false until /api/me has answered once */
  ready: boolean;
  signup(input: { name: string; email: string; password: string }): Promise<User>;
  login(input: { email: string; password: string }): Promise<User>;
  logout(): Promise<void>;
  /** Called when the API says the session is gone (401). */
  sessionExpired(): void;
  /** Replace the user after the server changed it (email confirmed, password reset). */
  setUser(u: User | null): void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api<{ user: User | null }>("GET", "/api/me")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  const signup = useCallback(async (input: { name: string; email: string; password: string }) => {
    const { user } = await api<{ user: User }>("POST", "/api/auth/signup", input);
    setUser(user);
    return user;
  }, []);

  const login = useCallback(async (input: { email: string; password: string }) => {
    const { user } = await api<{ user: User }>("POST", "/api/auth/login", input);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("POST", "/api/auth/logout");
    } finally {
      setUser(null);
    }
  }, []);

  const sessionExpired = useCallback(() => setUser(null), []);

  const value = useMemo(
    () => ({ user, ready, signup, login, logout, sessionExpired, setUser }),
    [user, ready, signup, login, logout, sessionExpired]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
