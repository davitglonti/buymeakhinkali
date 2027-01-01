import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  type ApiCreator,
  type ApiDashboardResponse,
  type ApiSupporter,
  type ApiUser,
} from '../lib/api';

export interface LastSupport {
  name: string;
  count: number;
  total: number;
  tierLabel?: string;
  message?: string;
  creatorName: string;
  creatorShortName: string;
  creatorSlug: string;
  unlockedReward?: { title: string; url: string } | null;
  giftPath?: string;
  greetingRecipient?: string;
  greetingTurnaroundDays?: number;
}

interface AppContextValue {
  user: ApiUser | null;
  authLoading: boolean;
  featuredCreator: ApiCreator | null;
  dashboard: ApiDashboardResponse | null;
  lastSupport: LastSupport | null;
  setLastSupport: (s: LastSupport) => void;
  refreshAuth: () => Promise<ApiUser | null>;
  refreshFeaturedCreator: () => Promise<void>;
  refreshDashboard: () => Promise<ApiDashboardResponse | null>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [featuredCreator, setFeaturedCreator] = useState<ApiCreator | null>(null);
  const [dashboard, setDashboard] = useState<ApiDashboardResponse | null>(null);
  const [lastSupport, setLastSupportState] = useState<LastSupport | null>(() => {
    try {
      const saved = sessionStorage.getItem('bmak_last_support');
      if (saved) return JSON.parse(saved) as LastSupport;
    } catch {
      // Ignore storage errors
    }
    return null;
  });

  const setLastSupport = useCallback((s: LastSupport) => {
    setLastSupportState(s);
    try {
      sessionStorage.setItem('bmak_last_support', JSON.stringify(s));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await api.getMe();
      setUser(res.user);
      return res.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshFeaturedCreator = useCallback(async () => {
    try {
      const res = await api.listCreators();
      const first = res.topCreators?.[0] ?? res.creators?.[0] ?? null;
      setFeaturedCreator(first);
    } catch {
      // Keep current value if API is booting
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      const res = await api.getDashboard();
      setDashboard(res);
      setFeaturedCreator((prev) => (prev && prev.slug === res.creator.slug ? res.creator : prev));
      return res;
    } catch {
      setDashboard(null);
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setDashboard(null);
  }, []);

  useEffect(() => {
    refreshAuth();
    refreshFeaturedCreator();
  }, [refreshAuth, refreshFeaturedCreator]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        featuredCreator,
        dashboard,
        lastSupport,
        setLastSupport,
        refreshAuth,
        refreshFeaturedCreator,
        refreshDashboard,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}

export type { ApiCreator, ApiSupporter };
