import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, type Me } from './api';

type AuthState = {
  me: Me | null;
  loading: boolean;
  failed: boolean;
  refresh: () => Promise<void>;
};

let inflight: Promise<Me | null> | null = null;

async function loadOrCreateMe(): Promise<Me | null> {
  const current = await api.me();
  if (current) return current;
  await api.anonymous();
  return api.me();
}

const AuthContext = createContext<AuthState>({ me: null, loading: true, failed: false, refresh: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      inflight ??= loadOrCreateMe().finally(() => {
        inflight = null;
      });
      setMe(await inflight);
      setFailed(false);
    } catch {
      setMe(null);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return <AuthContext.Provider value={{ me, loading, failed, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
