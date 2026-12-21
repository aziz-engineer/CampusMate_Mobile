import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiGet, apiPost } from "../lib/api";
import { getAuthToken, removeAuthToken, saveAuthToken } from "../lib/storage";
import type { LoginResponse, RegisterResponse, User } from "../types/domain";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  demoLogin: (demoEmail: string) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    role?: "student" | "teacher" | "organization" | "university_admin";
  }) => Promise<RegisterResponse>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const token = await getAuthToken();
      if (!token) {
        setUser(null);
        return;
      }
      const res = await apiGet<{ user: User }>("/api/auth/me");
      setUser(res.user);
    } catch {
      await removeAuthToken();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiPost<LoginResponse>("/api/auth/login", {
      email,
      password,
    });
    if (res.token) {
      await saveAuthToken(res.token);
    }
    setUser(res.user);
  }, []);

  const demoLogin = useCallback(async (demoEmail: string) => {
    const res = await apiPost<LoginResponse>("/api/auth/login", {
      demoEmail,
    });
    if (res.token) {
      await saveAuthToken(res.token);
    }
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      fullName: string;
      role?: "student" | "teacher" | "organization" | "university_admin";
    }) => {
      return apiPost<RegisterResponse>("/api/auth/register", payload);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiPost("/api/auth/logout");
    } catch {
      // Ignore network errors on logout; always clear local token.
    }
    await removeAuthToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      demoLogin,
      register,
      logout,
      refreshMe,
    }),
    [user, isLoading, login, demoLogin, register, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
