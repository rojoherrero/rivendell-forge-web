import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { bffLogin, bffLogout, bffSession } from "../api/bff";
import {
  setOnSessionExpired,
  type Identity,
  type Role,
} from "../api/client";

export interface AuthContextValue {
  user: Identity | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (role: Role) => boolean;
  isSteward: boolean;
  isWorker: boolean;
  canManageProfiles: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<Identity | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSessionState = useCallback(() => {
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setOnSessionExpired(clearSessionState);
    return () => setOnSessionExpired(null);
  }, [clearSessionState]);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const sessionUser = await bffSession();
      if (active) {
        setUser(sessionUser);
        setIsLoading(false);
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const loggedInUser = await bffLogin(email, password);
    setUser(loggedInUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await bffLogout();
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const hasRole = useCallback(
    (role: Role) => Boolean(user?.roles.includes(role)),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      login,
      logout,
      hasRole,
      isSteward: hasRole("steward"),
      isWorker: hasRole("smith") || hasRole("master_smith"),
      canManageProfiles: hasRole("steward") || hasRole("master_smith"),
    }),
    [user, isLoading, login, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-forge-void text-mithril-300">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-ember-400/30 border-t-ember-400" />
          <p className="text-sm tracking-wide">Kindling the Forge...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export function RequireRole({
  roles,
  children,
}: {
  roles: Role[];
  children: ReactNode;
}) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  const allowed = roles.some((r) => user.roles.includes(r));
  if (!allowed) {
    return <Navigate to="/smiths" replace />;
  }
  return <>{children}</>;
}
