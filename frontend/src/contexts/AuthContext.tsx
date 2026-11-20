import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import type { CurrentUser } from "../models/user.js";
import { getCurrentUser, refreshAccess } from "../services/authApi.js";
import { makeApiRequest } from "../services/apiClient.js";
import { ApiError } from "../errors/ApiError.js";

type AuthContextValue = {
  currentUser: CurrentUser | null;
  accessToken: string | null;
  setAuth: (user: CurrentUser, accessToken: string) => void;
  clearAuth: () => void;
  makeProtectedApiRequest<T>(path: string, init?: RequestInit): Promise<T>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const refreshPromise = useRef<Promise<string> | null>(null);

  const getRefreshedAccessToken = useCallback((): Promise<string> => {
    if (refreshPromise.current) return refreshPromise.current;

    const pendingRefresh = refreshAccess()
      .then(({ accessToken: refreshedToken }) => {
        setAccessToken(refreshedToken);
        return refreshedToken;
      })
      .finally(() => {
        refreshPromise.current = null;
      });
    refreshPromise.current = pendingRefresh;
    return pendingRefresh;
  }, []);

  const setAuth = useCallback((user: CurrentUser, token: string) => {
    setCurrentUser(user);
    setAccessToken(token);
  }, []);

  const clearAuth = useCallback(() => {
    setCurrentUser(null);
    setAccessToken(null);
  }, []);

  const handleRefresh = useCallback(async () => {
    try {
      const refreshedToken = await getRefreshedAccessToken();
      const user = await getCurrentUser(refreshedToken);
      if (user) {
        setCurrentUser(user);
      } else {
        clearAuth();
      }
    } catch (error) {
      clearAuth();
      if (error instanceof ApiError && error.statusCode === 401) return;
      throw error;
    }
  }, [clearAuth, getRefreshedAccessToken]);

  // Use for endpoints protected by authentication middleware.
  const makeProtectedApiRequest = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      let token = accessToken;
      if (!token) {
        try {
          token = await getRefreshedAccessToken();
        } catch (error) {
          clearAuth();
          throw error;
        }
      }

      try {
        return await makeApiRequest<T>(path, init, token);
      } catch (error) {
        if (!(error instanceof ApiError) || error.statusCode !== 401) throw error;
      }

      let refreshedToken: string;
      try {
        refreshedToken = await getRefreshedAccessToken();
      } catch (error) {
        clearAuth();
        throw error;
      }

      try {
        return await makeApiRequest<T>(path, init, refreshedToken);
      } catch (error) {
        if (error instanceof ApiError && error.statusCode === 401) clearAuth();
        throw error;
      }
    },
    [accessToken, clearAuth, getRefreshedAccessToken],
  );

  useEffect(() => {
    void handleRefresh().catch((error: unknown) => {
      console.error("Failed to restore authentication session", error);
    });
  }, [handleRefresh]);

  return (
    <AuthContext.Provider
      value={{ currentUser, accessToken, setAuth, clearAuth, makeProtectedApiRequest }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
