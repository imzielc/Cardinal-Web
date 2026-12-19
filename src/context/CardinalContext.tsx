import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CardinalApiError,
  CardinalClient,
  isNetworkError,
} from '../api/cardinal';
import type {
  HallOfFameEntry,
  HealthResponse,
  SeasonOverviewPayload,
  SeasonsPayload,
  ServerStatus,
  TierPlayer,
  TierSeasonData,
  TierSeasonsPayload,
  WhoAmI,
} from '../types/cardinal';

export const CARDINAL_API_URL = 'https://api.thecardinal.in';

const BEARER_STORAGE_KEY = 'cardinal.bearer_token';

export interface PlayerProfileRequest {
  accountId: string;
  preview?: TierPlayer | null;
}

export interface DataCache {
  seasons: SeasonsPayload | null;
  overviews: Record<string, SeasonOverviewPayload>;
  tierSeasons: TierSeasonsPayload | null;
  tiers: Record<string, TierSeasonData>;
  hallOfFame: HallOfFameEntry[] | null;
}

interface CardinalContextValue {
  apiUrl: string;
  bearerToken: string;
  setBearerToken: (token: string) => void;
  client: CardinalClient;
  cache: React.MutableRefObject<DataCache>;
  health: HealthResponse | null;
  healthError: string | null;
  checkingHealth: boolean;
  serverStatus: ServerStatus | null;
  user: WhoAmI | null;
  authLoading: boolean;
  authError: string | null;
  checkConnection: () => Promise<HealthResponse>;
  refreshServerStatus: () => Promise<void>;
  updateServerStatus: (status: ServerStatus) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  openAuthModal: () => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  playerProfileRequest: PlayerProfileRequest | null;
  openPlayerProfile: (accountId: string, preview?: TierPlayer | null) => void;
  closePlayerProfile: () => void;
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
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);

  const [user, setUser] = useState<WhoAmI | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [playerProfileRequest, setPlayerProfileRequest] = useState<PlayerProfileRequest | null>(null);

  const cache = useRef<DataCache>({
    seasons: null,
    overviews: {},
    tierSeasons: null,
    tiers: {},
    hallOfFame: null,
  });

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

  const refreshServerStatus = useCallback(async () => {
    try {
      const status = await client.getServerStatus();
      setServerStatus(status);
    } catch {
      setServerStatus(null);
    }
  }, [client]);

  const refreshSession = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const me = await client.whoami();
      setUser(me.logged_in ? me : null);
    } catch (err) {
      setUser(null);
      if (!(err instanceof CardinalApiError && (err.status === 401 || err.status === 403))) {
        setAuthError(err instanceof Error ? err.message : 'Session check failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [client]);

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
    void refreshServerStatus();
    void refreshSession();
  }, [bearerToken, checkConnection, refreshServerStatus, refreshSession]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);

  const openPlayerProfile = useCallback((accountId: string, preview?: TierPlayer | null) => {
    const cleaned = accountId.trim();
    if (!cleaned || cleaned === '***') return;
    setPlayerProfileRequest({ accountId: cleaned, preview: preview ?? null });
  }, []);

  const closePlayerProfile = useCallback(() => {
    setPlayerProfileRequest(null);
  }, []);

  const value = useMemo<CardinalContextValue>(
    () => ({
      apiUrl: CARDINAL_API_URL,
      bearerToken,
      setBearerToken,
      client,
      cache,
      health,
      healthError,
      checkingHealth,
      serverStatus,
      user,
      authLoading,
      authError,
      checkConnection,
      refreshServerStatus,
      updateServerStatus: setServerStatus,
      refreshSession,
      logout,
      openAuthModal,
      authModalOpen,
      setAuthModalOpen,
      playerProfileRequest,
      openPlayerProfile,
      closePlayerProfile,
    }),
    [
      bearerToken,
      setBearerToken,
      client,
      health,
      healthError,
      checkingHealth,
      serverStatus,
      user,
      authLoading,
      authError,
      checkConnection,
      refreshServerStatus,
      refreshSession,
      logout,
      openAuthModal,
      authModalOpen,
      playerProfileRequest,
      openPlayerProfile,
      closePlayerProfile,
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
