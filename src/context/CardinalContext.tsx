import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CardinalApiError,
  CardinalClient,
  isNetworkError,
  resolveDiscordAvatar,
} from '../api/cardinal';
import type { HealthResponse, WhoAmI } from '../types/cardinal';

export const CARDINAL_API_URL = 'https://api.thecardinal.dpdns.org';

const BEARER_STORAGE_KEY = 'cardinal.bearer_token';

interface CardinalContextValue {
  apiUrl: string;
  bearerToken: string;
  setBearerToken: (token: string) => void;
  client: CardinalClient;
  health: HealthResponse | null;
  healthError: string | null;
  checkingHealth: boolean;
  user: WhoAmI | null;
  authLoading: boolean;
  authError: string | null;
  checkConnection: () => Promise<HealthResponse>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  openAuthModal: () => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
}

const CardinalContext = createContext<CardinalContextValue | null>(null);

function getInitialBearerToken(): string {
  try {
    return sessionStorage.getItem(BEARER_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function CardinalProvider({ children }: { children: React.ReactNode }) {
  const [bearerToken, setBearerTokenState] = useState<string>(getInitialBearerToken);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const [user, setUser] = useState<WhoAmI | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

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
    () => new CardinalClient({ baseUrl: CARDINAL_API_URL, bearerToken }),
    [bearerToken]
  );

  const checkConnection = useCallback(async (): Promise<HealthResponse> => {
    setCheckingHealth(true);
    setHealthError(null);
    try {
      const res = await client.health();
      setHealth(res);
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reach Cardinal API.';
      setHealth(null);
      if (isNetworkError(err)) {
        setHealthError(msg);
      }
      throw err;
    } finally {
      setCheckingHealth(false);
    }
  }, [client]);

  const refreshSession = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const me = await client.whoami();
      if (!me.logged_in) {
        setUser(null);
        return;
      }
      if (!me.avatar && me.discord_id) {
        try {
          const cached = sessionStorage.getItem(`cardinal.discord_avatar.${me.discord_id}`);
          if (cached) {
            me.avatar = cached;
          }
        } catch {
          // ignore
        }
      }
      setUser(me);
    } catch (err) {
      setUser(null);
      if (!(err instanceof CardinalApiError && (err.status === 401 || err.status === 403))) {
        setAuthError(err instanceof Error ? err.message : 'Session check failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [client]);

  useEffect(() => {
    if (!user?.logged_in || user.avatar || !user.discord_id) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    void resolveDiscordAvatar(user.discord_id, controller.signal)
      .then((resolvedUrl) => {
        if (!resolvedUrl || controller.signal.aborted) return;
        setUser((prev) =>
          prev && prev.discord_id === user.discord_id && !prev.avatar
            ? { ...prev, avatar: resolvedUrl }
            : prev
        );
      })
      .finally(() => {
        window.clearTimeout(timeout);
      });

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [user?.logged_in, user?.avatar, user?.discord_id]);

  const logout = useCallback(async () => {
    try {
      await client.logout();
    } catch {
      // Clear local session regardless of server response
    } finally {
      setBearerToken('');
      setUser(null);
    }
  }, [client, setBearerToken]);

  useEffect(() => {
    void checkConnection().catch(() => undefined);
    void refreshSession();
  }, [bearerToken, checkConnection, refreshSession]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);

  const value = useMemo<CardinalContextValue>(
    () => ({
      apiUrl: CARDINAL_API_URL,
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
