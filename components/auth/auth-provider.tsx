"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  loginAction,
  logoutAction,
  type LoginActionResult,
} from "@/app/login/actions";
import type { DemoUser } from "@/types/user";

const LEGACY_DEMO_AUTH_STORAGE_KEY = "stuntedu:demo-user";

type AuthContextValue = {
  isLoading: boolean;
  login: (
    email: string,
    password: string,
    rememberMe: boolean,
  ) => Promise<LoginActionResult>;
  logout: () => Promise<void>;
  user: DemoUser | null;
};

type UserOverride = {
  baseUser: DemoUser | null;
  currentUser: DemoUser | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: DemoUser | null;
}) {
  const [override, setOverride] = useState<UserOverride | null>(null);

  useEffect(() => {
    try {
      sessionStorage.removeItem(LEGACY_DEMO_AUTH_STORAGE_KEY);
      localStorage.removeItem(LEGACY_DEMO_AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage access restrictions in private browsing environments.
    }
  }, []);

  const user =
    override && override.baseUser === initialUser
      ? override.currentUser
      : initialUser;

  async function login(
    email: string,
    password: string,
    rememberMe: boolean,
  ): Promise<LoginActionResult> {
    const result = await loginAction({ email, password, rememberMe });
    if (result.ok) {
      setOverride({ baseUser: initialUser, currentUser: result.user });
    }

    return result;
  }

  async function logout(): Promise<void> {
    setOverride({ baseUser: initialUser, currentUser: null });
    await logoutAction();
  }

  return (
    <AuthContext.Provider
      value={{ isLoading: false, login, logout, user }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }

  return context;
}
