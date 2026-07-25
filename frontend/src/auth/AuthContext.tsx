import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ApiClientError,
  clearSessionStorage,
  getCurrentUser,
  loadSessionFromStorage,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  registerUnauthorizedHandler,
  saveSessionStorage,
} from "../api/client";

export type AccountHolderType = "PATIENT" | "CAREGIVER";

export type User = {
  id: string;
  email: string;
  accountHolderType: AccountHolderType;
};

export type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    accountHolderType: AccountHolderType,
  ) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function loadSession(): { accessToken: string; user: User } | null {
  const session = loadSessionFromStorage();
  if (!session) return null;
  return { accessToken: session.accessToken, user: session.user as User };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    registerUnauthorizedHandler(() => setUser(null));
    return () => registerUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const session = loadSession();
    if (!session) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      if (!cancelled) {
        clearSessionStorage();
        setUser(null);
        setIsLoading(false);
      }
    }, 8000);

    getCurrentUser()
      .then((currentUser) => {
        if (cancelled) return;
        setUser(currentUser);
        saveSessionStorage(session.accessToken, currentUser);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiClientError && error.status === 401) {
          clearSessionStorage();
        }
        setUser(null);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await loginRequest({ email, password });
    saveSessionStorage(response.accessToken, response.user);
    setUser(response.user);
  }, []);

  const register = useCallback(
    async (email: string, password: string, accountHolderType: AccountHolderType) => {
      const response = await registerRequest({ email, password, accountHolderType });
      saveSessionStorage(response.accessToken, response.user);
      setUser(response.user);
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearSessionStorage();
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
