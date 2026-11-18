import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import type { CurrentUser } from "../models/user.js";
import { getCurrentUser, refreshAccess, type AuthResponse } from "../services/authApi.js";

type AuthContextValue = {
  currentUser: CurrentUser | null;
  accessToken: string | null;
  setAuth: (user: CurrentUser, accessToken: string) => void;
  clearAuth: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const setAuth = (user: CurrentUser, token: string) => {
    setCurrentUser(user);
    setAccessToken(token);
  };

  const clearAuth = () => {
    setCurrentUser(null);
    setAccessToken(null);
  };

  useEffect(() => {
    const handleRefresh = async () => {
      const { accessToken } = await refreshAccess();
      const user = await getCurrentUser(accessToken);
      setCurrentUser(user);
      setAccessToken(accessToken);
    };

    handleRefresh();
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, accessToken, setAuth, clearAuth }}>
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
