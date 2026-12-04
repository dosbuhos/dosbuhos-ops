import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetMe, useLogin, useLogout } from "@workspace/api-client-react";
import { useLocation } from "wouter";

interface AuthUser {
  id: number;
  username: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAdmin: boolean;
  isLoading: boolean;
  token: string | null;
  setToken: (token: string | null, persist?: boolean) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  isLoading: true,
  token: null,
  setToken: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(
    () => localStorage.getItem("auth_token") || sessionStorage.getItem("auth_token")
  );
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const setToken = (t: string | null, persist = true) => {
    const currentToken = localStorage.getItem("auth_token") || sessionStorage.getItem("auth_token");
    const changed = t !== currentToken;
    setTokenState(t);
    // Always clear both storages first to avoid stale tokens in either
    localStorage.removeItem("auth_token");
    sessionStorage.removeItem("auth_token");
    if (t) {
      if (persist) localStorage.setItem("auth_token", t);
      else sessionStorage.setItem("auth_token", t);
    }
    // The signed-in identity changed: drop every cached query so no data from
    // the previous session (e.g. /api/auth/me of another user) is shown.
    if (changed) {
      queryClient.removeQueries();
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: user, isLoading, error } = useGetMe({ query: { retry: false, enabled: !!token } as any });

  const logoutMutation = useLogout();

  const logout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        setToken(null);
        setLocation("/login");
      },
    });
  };

  useEffect(() => {
    if (error) {
      setToken(null);
    }
  }, [error]);

  return (
    <AuthContext.Provider value={{
      user: user ?? null,
      isAdmin: user?.role === "admin",
      isLoading: !!token && isLoading,
      token,
      setToken,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
