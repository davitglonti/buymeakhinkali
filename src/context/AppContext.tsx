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
  featuredCreator: ApiCreator;
  dashboard: ApiDashboardResponse | null;
  lastSupport: LastSupport;
  setLastSupport: (s: LastSupport) => void;
  refreshAuth: () => Promise<ApiUser | null>;
  refreshFeaturedCreator: () => Promise<void>;
  refreshDashboard: () => Promise<ApiDashboardResponse | null>;
  logout: () => Promise<void>;
}

const fallbackCreator: ApiCreator = {
  id: '22222222-2222-4222-8222-222222222222',
  slug: 'nika',
  name: 'ნიკა მელაძე',
  shortName: 'ნიკა',
  initial: 'ნ',
  tagline: 'მუსიკოსი და პოდკასტერი, თბილისი',
  shortTagline: 'მუსიკოსი, თბილისი',
  about:
    'ვწერ სიმღერებს და ვაკეთებ ქართულ პოდკასტს. თუ შენთვის საინტერესოა, შეგიძლია ხინკლით დამიჭირო მხარი — ეს ახალი ეპიზოდების ჩაწერაში მეხმარება.',
  avatarUrl: null,
  khinkaliPrice: 1,
  weeklyGoal: 40,
  weeklyCurrent: 24,
  goalTitle: 'ამ კვირის მიზანი',
  goalUnit: 'ხინკალი',
  verified: true,
  customTiers: [],
  rewardTitle: '',
  rewardMinKhinkali: 3,
  hasReward: false,
  mediaShareEnabled: true,
  mediaMinGel: 5,
  mediaMaxSeconds: 30,
  mediaAutoApprove: false,
  membershipEnabled: true,
  greetingEnabled: true,
  greetingPriceGel: 50,
  greetingTurnaroundDays: 3,
  greetingRushEnabled: true,
  membershipTiers: [
    { id: 'club-5', title: 'მეგობარი', monthlyGel: 5, perk: '„კლუბის წევრის“ ბეჯი და მადლობა ყოველ თვე' },
    { id: 'club-15', title: 'ფანი', monthlyGel: 15, perk: 'კლუბის წევრის ბეჯი + ადრეული წვდომა სიახლეებზე' },
    { id: 'club-30', title: 'VIP სუფრის წევრი', monthlyGel: 30, perk: 'კლუბის წევრის ბეჯი + სახელი ტიტრებში და დახურული ბონუსები' },
  ],
  accountHolder: 'ნიკა მელაძე',
  iban: 'GE00 XX00 0000 0000 0000 00',
  socialInstagram: '',
  socialYoutube: '',
  socialTiktok: '',
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [featuredCreator, setFeaturedCreator] = useState<ApiCreator>(fallbackCreator);
  const [dashboard, setDashboard] = useState<ApiDashboardResponse | null>(null);
  const defaultLastSupport: LastSupport = {
    name: 'გიო',
    count: 3,
    total: 3,
    creatorName: 'ნიკა მელაძე',
    creatorShortName: 'ნიკა',
    creatorSlug: 'nika',
  };
  const [lastSupport, setLastSupportState] = useState<LastSupport>(() => {
    try {
      const saved = sessionStorage.getItem('bmak_last_support');
      if (saved) return JSON.parse(saved) as LastSupport;
    } catch {
      // Ignore storage errors
    }
    return defaultLastSupport;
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
      const res = await api.getCreatorBySlug('nika');
      setFeaturedCreator(res.creator);
    } catch {
      // Keep fallback if API is booting
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      const res = await api.getDashboard();
      setDashboard(res);
      if (res.creator.slug === 'nika') {
        setFeaturedCreator(res.creator);
      }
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
