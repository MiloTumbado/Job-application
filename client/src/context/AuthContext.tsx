import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../lib/api";
import type { User } from "../types";

type AuthContextValue = {
  user: User | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    void api
      .get<{ user: User }>("/auth/me")
      .then((response) => {
        if (mounted) {
          setUser(response.data.user);
        }
      })
      .catch(() => {
        if (mounted) {
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) {
          setAuthReady(true);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post<{ user: User }>("/auth/login", { email, password });
    setUser(data.user);
  }

  async function register(name: string, email: string, password: string) {
    const { data } = await api.post<{ user: User }>("/auth/register", { name, email, password });
    setUser(data.user);
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
    }
  }

  const value = useMemo(
    () => ({
      user,
      authReady,
      login,
      register,
      logout
    }),
    [user, authReady]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
