import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { STORAGE_KEYS } from "@/constants";
import { authService } from "@/features/auth/services/authService";
import { setUnauthorizedHandler } from "@/services/api/axiosClient";
import { ApiClientError } from "@/services/api/apiError";
import type { User } from "@/types/user";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setSession: (token: string, user: User) => void;
  logout: (reason?: string) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
  );
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN))
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    setToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const logout = useCallback(
    (reason?: string) => {
      clearSession();
      if (reason) {
        toast.info(reason);
      }
    },
    [clearSession]
  );

  const setSession = useCallback((nextToken: string, nextUser: User) => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setIsLoading(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!activeToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const { user: fetchedUser } = await authService.getMe();
      setUser(fetchedUser);
    } catch (error) {
      if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
        clearSession();
      }
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      toast.error("Your session expired. Please sign in again.");
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    if (user) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);

    authService
      .getMe(controller.signal)
      .then(({ user: fetchedUser }) => {
        setUser(fetchedUser);
      })
      .catch((error) => {
        if (error instanceof ApiClientError && error.isCanceled) {
          return;
        }
        if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
          clearSession();
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [token, user, clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isLoading,
        setSession,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return context;
}
