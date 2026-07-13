import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  apiFetch,
  clearSessionToken,
  getSessionToken,
  setSessionToken,
  type DashboardUser,
} from '@/lib/dashboardApi';

type AuthState = {
  loading: boolean;
  user: DashboardUser | null;
  refresh: () => Promise<void>;
  logout: () => void;
  acceptToken: (token: string) => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<DashboardUser | null>(null);

  const refresh = useCallback(async () => {
    const token = getSessionToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const result = await apiFetch<DashboardUser>('/api/me');
    if (result.ok) setUser(result.data);
    else {
      clearSessionToken();
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(() => {
    clearSessionToken();
    setUser(null);
    void apiFetch('/api/logout', { method: 'POST' });
  }, []);

  const acceptToken = useCallback(
    async (token: string) => {
      setSessionToken(token);
      await refresh();
    },
    [refresh],
  );

  const value = useMemo(
    () => ({ loading, user, refresh, logout, acceptToken }),
    [loading, user, refresh, logout, acceptToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
