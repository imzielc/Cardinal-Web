import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CardinalApiError, CardinalClient } from '../api/cardinal';
import type { HealthResponse, WhoAmI } from '../types/cardinal';

const API_URL_STORAGE_KEY = 'cardinal.api_url';
const BEARER_STORAGE_KEY = 'cardinal.bearer_token';

interface CardinalContextValue {
  apiUrl: string;
  setApiUrl: (url: string) => void;
  bearerToken: string;
  setBearerToken: (token: string) => void;
  client: CardinalClient;
  health: HealthResponse | null;
  healthError: string | null;
  checkingHealth: boolean;
  user: WhoAmI | null;
  authLoading: boolean;
  authError: string | null;
  checkConnection: (overrideUrl?: string) => Promise<HealthResponse>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  openAuthModal: () => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
}

const CardinalContext = createContext<CardinalContextValue | null>(null);

function getInitialApiUrl(): string {
  try {
    const saved = localStorage.getItem(API_URL_STORAGE_KEY);
    if (saved !== null) return saved;
  } catch {
    // ignore storage errors
  }
  const envUrl = (import.meta.env.VITE_CARDINAL_API_URL as string | undefined) ?? '';
  return envUrl.trim();
}

function getInitialBearerToken(): string {
  try {
    return sessionStorage.getItem(BEARER_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function CardinalProvider({ children }: { children: React.ReactNode }) {
  const [apiUrl, setApiUrlState] = useState<string>(getInitialApiUrl);
  const [bearerToken, setBearerTokenState] = useState<string>(getInitialBearerToken);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const [user, setUser] = useState<WhoAmI | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const setApiUrl = useCallback((url: string) => {
    const cleaned = url.trim().replace(/\/+$/, '');
    setApiUrlState(cleaned);
    try {
      localStorage.setItem(API_URL_STORAGE_KEY, cleaned);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setBearerToken = useCallback((token: string) => {
    const cleaned = token.trim();
    setBearerTokenState(cleaned);
    try {
      if (cleaned) {
        sessionStorage.setItem(BEARER_STORAGE_KEY, cleaned);
      } else {
        sessionStorage.removeItem(BEARER_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const client = useMemo(
    () => new CardinalClient({ baseUrl: apiUrl, bearerToken }),
    [apiUrl, bearerToken]
  );

  const checkConnection = useCallback(
    async (overrideUrl?: string): Promise<HealthResponse> => {
      const targetUrl = (overrideUrl ?? apiUrl).trim().replace(/\/+$/, '');
      if (!targetUrl) {
        setHealth(null);
        setHealthError(null);
        throw new CardinalApiError('Enter your Cardinal API server URL first.', 0);
      }
      setCheckingHealth(true);
      setHealthError(null);
      try {
        const probe = new CardinalClient({ baseUrl: targetUrl, bearerToken });
        const res = await probe.health();
        setHealth(res);
        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to reach Cardinal API.';
        setHealth(null);
        setHealthError(msg);
        throw err;
      } finally {
        setCheckingHealth(false);
      }
    },
    [apiUrl, bearerToken]
  );

  const refreshSession = useCallback(async () => {
    if (!client.isConfigured) {
      setUser(null);
      setAuthError(null);
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const me = await client.whoami();
      setUser(me.authenticated ? me : null);
    } catch (err) {
      if (err instanceof CardinalApiError && (err.status === 401 || err.status === 403)) {
        setUser(null);
      } else {
        setAuthError(err instanceof Error ? err.message : 'Session check failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [client]);

  const logout = useCallback(async () => {
    try {
      if (client.isConfigured) {
        await client.logout();
      }
    } catch {
      // Clear local session regardless of server response
    } finally {
      setBearerToken('');
      setUser(null);
    }
  }, [client, setBearerToken]);

  useEffect(() => {
    if (!apiUrl) {
      setHealth(null);
      setUser(null);
      return;
    }
    void checkConnection().catch(() => undefined);
    void refreshSession();
  }, [apiUrl, bearerToken, checkConnection, refreshSession]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);

  const value = useMemo<CardinalContextValue>(
    () => ({
      apiUrl,
      setApiUrl,
      bearerToken,
      setBearerToken,
      client,
      health,
      healthError,
      checkingHealth,
      user,
      authLoading,
      authError,
      checkConnection,
      refreshSession,
      logout,
      openAuthModal,
      authModalOpen,
      setAuthModalOpen,
    }),
    [
      apiUrl,
      setApiUrl,
      bearerToken,
      setBearerToken,
      client,
      health,
      healthError,
      checkingHealth,
      user,
      authLoading,
      authError,
      checkConnection,
      refreshSession,
      logout,
      openAuthModal,
      authModalOpen,
    ]
  );

  return <CardinalContext.Provider value={value}>{children}</CardinalContext.Provider>;
}

export function useCardinal(): CardinalContextValue {
  const ctx = useContext(CardinalContext);
  if (!ctx) {
    throw new Error('useCardinal must be used inside CardinalProvider');
  }
  return ctx;
}
