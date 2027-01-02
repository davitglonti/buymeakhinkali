export interface ApiUser {
  id: string;
  email: string;
  role: 'creator' | 'admin';
  creatorId: string | null;
  slug: string | null;
}

export interface ApiMembershipTier {
  id: string;
  title: string;
  monthlyGel: number;
  perk: string;
}

export interface ApiPublicMember {
  id: string;
  name: string;
  tierId?: string;
  tierTitle: string;
  monthlyGel: number;
  createdAt: string;
}

export interface ApiDashboardMember {
  id: string;
  name: string;
  email: string;
  tierTitle: string;
  monthlyGel: number;
  status: 'active' | 'cancelled';
  date: string;
}

export interface ApiCustomTier {
  id: string;
  emoji: string;
  title: string;
  khinkaliCount: number;
}

export type GoalTheme = 'classic' | 'dark' | 'gold' | 'minimal';

export interface ApiGoal {
  id: string;
  creatorId: string;
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  unit: string;
  theme: GoalTheme;
  startingAmount: number;
  isPrimary: boolean;
  isActive: boolean;
  progressPct: number;
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
}

export interface ApiGoalWallItem extends ApiGoal {
  creatorSlug: string;
  creatorName: string;
  creatorInitial: string;
  creatorAvatarUrl: string | null;
  creatorVerified: boolean;
  creatorTagline: string;
  khinkaliPrice: number;
}

export type AlertTierStyle = 'classic' | 'ember' | 'emerald' | 'purple' | 'dark' | 'gold';
export type AlertTierSound = 'soft' | 'chime' | 'fanfare' | 'epic';

export interface AlertTier {
  id: string;
  minGel: number;
  maxGel: number | null;
  label: string;
  style: AlertTierStyle;
  sound: AlertTierSound;
  durationSec: number;
}

export interface ApiAnalytics {
  period: 'day' | 'week' | 'month';
  creatorName: string;
  commissionPercent: number;
  totals: {
    grossGel: number;
    netGel: number;
    donationsCount: number;
    khinkaliCount: number;
    uniqueDonors: number;
    avgGel: number;
    topDish: string | null;
  };
  series: { key: string; label: string; amountGel: number; count: number }[];
  dishes: { label: string; count: number; totalGel: number; pct: number }[];
  topDonors: { name: string; totalGel: number; donations: number }[];
}

export interface ApiModerationSettings {
  profanityFilterEnabled: boolean;
  blockedWords: string;
  alertModerationEnabled: boolean;
  allowExternalGifs: boolean;
  blockLinksInMessages: boolean;
}

export interface ApiPendingAlert {
  id: string;
  supporterName: string;
  khinkaliCount: number;
  amountGel: number;
  message: string;
  tierLabel: string;
  gifUrl: string;
  createdAt: string;
}

export interface ApiCreator {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  initial: string;
  tagline: string;
  shortTagline: string;
  about: string;
  avatarUrl: string | null;
  khinkaliPrice: number;
  minDonationGel?: number;
  weeklyGoal: number;
  weeklyCurrent: number;
  goalTitle: string;
  goalUnit?: string;
  primaryGoal?: ApiGoal | null;
  activeGoalsCount?: number;
  verified: boolean;
  customTiers: ApiCustomTier[];
  alertTiers?: AlertTier[];
  allowExternalGifs?: boolean;
  rewardTitle: string;
  rewardMinKhinkali: number;
  hasReward: boolean;
  mediaShareEnabled: boolean;
  mediaMinGel: number;
  mediaMaxSeconds: number;
  mediaAutoApprove: boolean;
  membershipEnabled: boolean;
  membershipTiers: ApiMembershipTier[];
  greetingEnabled: boolean;
  greetingPriceGel: number;
  greetingTurnaroundDays: number;
  greetingRushEnabled: boolean;
  onboardingCompleted?: boolean;
  goalsEnabled?: boolean;
  obsEnabled?: boolean;
  accountHolder: string;
  iban: string;
  socialInstagram: string;
  socialYoutube: string;
  socialTiktok: string;
  socialTwitch?: string;
  isLive?: boolean;
  livePlatform?: 'twitch' | 'youtube' | '';
  liveUrl?: string;
  liveTitle?: string;
  liveViewerCount?: number;
  liveStartedAt?: string | null;
  overlayKey?: string;
  ttsEnabled?: boolean;
  rewardUrl?: string;
  telegramChatId?: string;
}

export interface ApiDirectoryCreator extends ApiCreator {
  monthlyKhinkali: number;
  totalReceivedGel: number;
  createdAt: string;
}

export interface ApiGreetingSettings {
  greetingEnabled: boolean;
  greetingPriceGel: number;
  greetingTurnaroundDays: number;
  greetingRushEnabled: boolean;
}

export interface ApiGreetingItem {
  id: string;
  code: string;
  occasion: string;
  recipientName: string;
  buyerName: string;
  buyerContact: string;
  instructions: string;
  isRush: boolean;
  amountGel: number;
  status: 'pending' | 'delivered' | 'confirmed' | 'disputed' | 'rejected';
  videoUrl: string;
  creatorNote: string;
  rejectReason: string;
  disputeReason: string;
  createdAt: string;
  deliveredAt: string | null;
  autoConfirmAt: string | null;
  confirmedAt: string | null;
}

export interface ApiPublicGreetingResponse {
  greeting: {
    id: string;
    code: string;
    occasion: string;
    recipientName: string;
    buyerName: string;
    instructions: string;
    isRush: boolean;
    amountGel: number;
    status: 'pending' | 'delivered' | 'confirmed' | 'disputed' | 'rejected';
    videoUrl: string;
    creatorNote: string;
    rejectReason: string;
    disputeReason: string;
    turnaroundDays: number;
    createdAt: string;
    deliveredAt: string | null;
    autoConfirmAt: string | null;
    confirmedAt: string | null;
  };
  creator: {
    name: string;
    shortName: string;
    initial: string;
    slug: string;
    avatarUrl: string | null;
    tagline: string;
    verified: boolean;
  };
}

export interface ApiSupporter {
  id: string;
  name: string;
  count: number;
  amountGel: number;
  message: string;
  tierLabel?: string;
  gifUrl?: string;
  isClubMember?: boolean;
  creatorReply?: string;
  status: 'გადახდილი';
  createdAt?: string;
}

export interface ApiTopDonorItem {
  label: string;
  count: number;
  isDish: boolean;
}

export interface ApiTopDonor {
  name: string;
  totalKhinkali: number;
  totalGel: number;
  donationsCount: number;
  isTamada?: boolean;
  clubTier?: 'bronze' | 'silver' | 'gold' | null;
  items?: ApiTopDonorItem[];
}

export interface ApiPayout {
  id: string;
  date: string;
  amount: number;
  account: string;
  status: 'გადარიცხულია' | 'მოლოდინში' | 'უარყოფილია';
}

export interface ApiDashboardResponse {
  creator: ApiCreator;
  stats: {
    monthlyKhinkali: number;
    monthlyIncomeGel: number;
    availableBalanceGel: number;
    pendingPayoutGel: number;
    totalReceivedGel: number;
    weeklyCurrent: number;
    activeMembersCount?: number;
    monthlyRecurringGel?: number;
  };
  members?: ApiDashboardMember[];
  supporters: ApiSupporter[];
  topDonors: ApiTopDonor[];
  payouts: ApiPayout[];
}

export interface ApiMediaSettings {
  mediaShareEnabled: boolean;
  mediaMinGel: number;
  mediaMaxSeconds: number;
  mediaAutoApprove: boolean;
}

export interface ApiMediaQueueItem {
  id: string;
  supporterName: string;
  amountGel: number;
  youtubeVideoId: string;
  youtubeUrl: string;
  startSeconds: number;
  durationSeconds: number;
  message: string;
  status: 'pending' | 'playing' | 'played' | 'skipped';
  createdAt: string;
}

export interface ApiPlatformSettings {
  commissionPercent: number;
  minPayoutGel: number;
  defaultKhinkaliPrice: number;
  supportEmail: string;
}

export interface ApiAdminOverview {
  settings: ApiPlatformSettings;
  stats: {
    authorsCount: number;
    monthlyTurnoverGel: number;
    platformFeeGel: number;
    paidSupportsCount: number;
    pendingCount: number;
    pendingGel: number;
  };
  requests: Array<{
    id: string;
    author: string;
    amount: number;
    account: string;
    iban: string;
    date: string;
    status: 'pending' | 'approved' | 'paid' | 'rejected';
    approved: boolean;
  }>;
  authors: Array<{
    id: string;
    userId: string;
    email: string;
    slug: string;
    name: string;
    tagline: string;
    khinkaliPrice: number;
    verified: boolean;
    suspended: boolean;
    iban: string;
    monthlyKhinkali: number;
    availableBalanceGel: number;
    totalReceivedGel: number;
    createdAt: string;
  }>;
  supports: Array<{
    id: string;
    creatorName: string;
    creatorSlug: string;
    supporterName: string;
    count: number;
    amountGel: number;
    message: string;
    paymentStatus: 'pending' | 'paid' | 'failed';
    hidden: boolean;
    date: string;
  }>;
  disputedGreetings: Array<{
    id: string;
    code: string;
    creatorName: string;
    creatorSlug: string;
    recipientName: string;
    buyerName: string;
    occasion: string;
    amountGel: number;
    disputeReason: string;
    date: string;
  }>;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || 'შეცდომა სერვერთან დაკავშირებისას', res.status);
  }
  return data as T;
}

export const api = {
  // Auth
  getMe: () => request<{ user: ApiUser | null }>('/api/auth/me'),
  signup: (payload: { email: string; password: string; slug: string; name?: string }) =>
    request<{ user: ApiUser }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ user: ApiUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  loginWithGoogle: (asAdmin = false) =>
    request<{ user: ApiUser }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ asAdmin }),
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  forgotPassword: (email: string) =>
    request<{ ok: boolean; message: string; devResetUrl?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    request<{ ok: boolean }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Public creators & goals
  getGoalWall: () => request<{ goals: ApiGoalWallItem[] }>('/api/creators/goals/wall'),
  listCreators: () =>
    request<{
      creators: ApiDirectoryCreator[];
      topCreators: ApiDirectoryCreator[];
      newestCreators: ApiDirectoryCreator[];
    }>('/api/creators'),
  getCreatorBySlug: (slug: string) =>
    request<{
      creator: ApiCreator;
      goals?: ApiGoal[];
      supporters: ApiSupporter[];
      topDonors: ApiTopDonor[];
      weeklyTopDonors?: ApiTopDonor[];
      members?: ApiPublicMember[];
      activeTamada?: {
        id: string;
        name: string;
        amountGel: number;
        message: string;
        tierLabel: string;
        createdAt: string;
      } | null;
      myClubTier?: {
        membershipId?: string;
        tierId?: string;
        level: 'bronze' | 'silver' | 'gold';
        tierTitle: string;
        monthlyGel: number;
        greetingDiscountPct: number;
        qeifiPriority: number;
      } | null;
    }>(`/api/creators/${encodeURIComponent(slug)}`),
  subscribeMembership: (
    slug: string,
    payload: { tierId: string; memberName: string; memberEmail: string; message?: string }
  ) =>
    request<{
      ok: boolean;
      membershipId: string;
      receiptCode: string;
      tierTitle: string;
      tierLabel: string;
      monthlyGel: number;
      khinkaliEquivalent: number;
      unlockedReward?: { title: string; url: string } | null;
    }>(`/api/creators/${encodeURIComponent(slug)}/memberships/subscribe`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Checkout + signed webhook
  createCheckout: (
    slug: string,
    payload: {
      khinkaliCount: number;
      supporterName: string;
      message: string;
      tierLabel?: string;
      youtubeUrl?: string;
      gifUrl?: string;
      simulateOutcome?: 'paid' | 'failed';
      isAnonymous?: boolean;
    }
  ) =>
    request<{
      supportId: string;
      receiptCode: string;
      providerTxId: string;
      khinkaliCount: number;
      amountGel: number;
      supporterName: string;
      tierLabel?: string;
      creatorName: string;
      creatorSlug: string;
      sandboxWebhook: {
        payload: { supportId: string; providerTxId: string; status: 'paid' | 'failed' };
        signature: string;
      };
    }>(`/api/creators/${encodeURIComponent(slug)}/checkout`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deliverSandboxWebhook: (
    payload: { supportId: string; providerTxId: string; status: 'paid' | 'failed' },
    signature: string
  ) =>
    request<{
      ok: boolean;
      support: {
        id: string;
        receiptCode?: string;
        name: string;
        count: number;
        total: number;
        status: string;
      };
      unlockedReward?: { title: string; url: string } | null;
    }>('/api/webhooks/payment', {
      method: 'POST',
      headers: { 'x-webhook-signature': signature },
      body: JSON.stringify(payload),
    }),

  getReceipt: (code: string) =>
    request<{
      receipt: {
        receiptCode: string;
        supporterName: string;
        khinkaliCount: number;
        amountGel: number;
        tierLabel: string;
        message: string;
        isClubMember: boolean;
        date: string;
        createdAt: string;
        creatorName: string;
        creatorShortName: string;
        creatorSlug: string;
        creatorAvatarUrl: string | null;
        creatorVerified: boolean;
        unlockedReward: { title: string; url: string } | null;
      };
    }>(`/api/receipts/${encodeURIComponent(code)}`),

  // Creator dashboard, profile, settings
  getDashboard: () => request<ApiDashboardResponse>('/api/me/dashboard'),
  updateProfile: (payload: {
    name: string;
    tagline: string;
    about: string;
    khinkaliPrice: number;
    minDonationGel?: number;
  }) =>
    request<{ creator: ApiCreator }>('/api/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateSettings: (payload: {
    slug: string;
    weeklyGoal: number;
    goalUnit?: string;
    socialInstagram: string;
    socialYoutube: string;
    socialTiktok: string;
    socialTwitch?: string;
  }) =>
    request<{ creator: ApiCreator }>('/api/me/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>('/api/me/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  uploadAvatar: (file: File) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return request<{ avatarUrl: string }>('/api/me/avatar', {
      method: 'POST',
      body: fd,
    });
  },
  updateBank: (payload: { accountHolder: string; iban: string }) =>
    request<{ accountHolder: string; iban: string }>('/api/me/bank', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  requestPayout: () =>
    request<{ payout: ApiPayout }>('/api/me/payouts', {
      method: 'POST',
    }),
  updateExtras: (payload: {
    goalTitle: string;
    weeklyGoal?: number;
    goalUnit?: string;
    ttsEnabled: boolean;
    customTiers: ApiCustomTier[];
    rewardTitle: string;
    rewardUrl: string;
    rewardMinKhinkali: number;
    telegramChatId: string;
  }) =>
    request<{ creator: ApiCreator }>('/api/me/extras', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getMyGoals: () => request<{ goals: ApiGoal[] }>('/api/me/goals'),
  createGoal: (payload: {
    title: string;
    description?: string;
    targetAmount: number;
    unit: string;
    theme: GoalTheme;
    startingAmount?: number;
    isPrimary?: boolean;
  }) =>
    request<{ goal: ApiGoal; goals: ApiGoal[] }>('/api/me/goals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateGoal: (
    id: string,
    payload: {
      title?: string;
      description?: string;
      targetAmount?: number;
      unit?: string;
      theme?: GoalTheme;
      startingAmount?: number;
      isPrimary?: boolean;
      isActive?: boolean;
    }
  ) =>
    request<{ goal: ApiGoal; goals: ApiGoal[] }>(`/api/me/goals/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  resetGoal: (id: string) =>
    request<{ goals: ApiGoal[] }>(`/api/me/goals/${encodeURIComponent(id)}/reset`, {
      method: 'POST',
    }),
  deleteGoal: (id: string) =>
    request<{ goals: ApiGoal[] }>(`/api/me/goals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  updateAlertTiers: (alertTiers: AlertTier[]) =>
    request<{ alertTiers: AlertTier[] }>('/api/me/alert-tiers', {
      method: 'PATCH',
      body: JSON.stringify({ alertTiers }),
    }),
  getAnalytics: (period: 'day' | 'week' | 'month') =>
    request<ApiAnalytics>(`/api/me/analytics?period=${encodeURIComponent(period)}`),
  getModeration: () =>
    request<{ settings: ApiModerationSettings; pendingAlerts: ApiPendingAlert[] }>(
      '/api/me/moderation'
    ),
  updateModeration: (payload: ApiModerationSettings) =>
    request<{ ok: boolean; settings: ApiModerationSettings }>('/api/me/moderation', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  skipCurrentAlert: () =>
    request<{ ok: boolean }>('/api/me/alerts/skip', {
      method: 'POST',
    }),
  approveAlert: (id: string) =>
    request<{ ok: boolean }>(`/api/me/alerts/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
    }),
  rejectAlert: (id: string) =>
    request<{ ok: boolean }>(`/api/me/alerts/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
    }),
  triggerTestAlert: (payload?: { amountGel?: number; gifUrl?: string }) =>
    request<{ ok: boolean }>('/api/me/overlay/test', {
      method: 'POST',
      body: payload ? JSON.stringify(payload) : undefined,
    }),
  getMediaQueue: () =>
    request<{ settings: ApiMediaSettings; items: ApiMediaQueueItem[] }>('/api/me/media-queue'),
  updateMediaSettings: (payload: ApiMediaSettings) =>
    request<{ ok: boolean; settings: ApiMediaSettings }>('/api/me/media-settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  playMediaItem: (id: string) =>
    request<{ ok: boolean }>(`/api/me/media-queue/${encodeURIComponent(id)}/play`, {
      method: 'POST',
    }),
  skipMediaItem: (id: string) =>
    request<{ ok: boolean }>(`/api/me/media-queue/${encodeURIComponent(id)}/skip`, {
      method: 'POST',
    }),
  skipCurrentMedia: () =>
    request<{ ok: boolean }>('/api/me/media-queue/skip-current', {
      method: 'POST',
    }),
  triggerTestMedia: () =>
    request<{ ok: boolean }>('/api/me/media-queue/test', {
      method: 'POST',
    }),
  updateMembershipSettings: (payload: {
    membershipEnabled: boolean;
    membershipTiers: ApiMembershipTier[];
  }) =>
    request<{ ok: boolean }>('/api/me/membership-settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  cancelMembership: (id: string) =>
    request<{ ok: boolean }>(`/api/me/memberships/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
    }),
  replyToSupport: (id: string, reply: string) =>
    request<{ ok: boolean; id: string; creatorReply: string }>(
      `/api/me/supports/${encodeURIComponent(id)}/reply`,
      {
        method: 'POST',
        body: JSON.stringify({ reply }),
      }
    ),

  // Admin
  getAdminOverview: () => request<ApiAdminOverview>('/api/admin/overview'),
  toggleVerifyCreator: (id: string) =>
    request<{ ok: boolean; id: string; verified: boolean }>(
      `/api/admin/creators/${encodeURIComponent(id)}/verify`,
      { method: 'POST' }
    ),
  toggleSuspendCreator: (id: string) =>
    request<{ ok: boolean; id: string; suspended: boolean }>(
      `/api/admin/creators/${encodeURIComponent(id)}/suspend`,
      { method: 'POST' }
    ),
  deleteCreator: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/creators/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  changeAdminPassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>('/api/admin/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePlatformSettings: (payload: ApiPlatformSettings) =>
    request<{ ok: boolean; settings: ApiPlatformSettings }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  cleanupDemoData: () =>
    request<{ ok: boolean; deletedCount: number }>('/api/admin/cleanup-demo', {
      method: 'POST',
    }),
  approvePayout: (id: string) =>
    request<{ ok: boolean; id: string; status: string }>(
      `/api/admin/payouts/${encodeURIComponent(id)}/approve`,
      { method: 'POST' }
    ),
  rejectPayout: (id: string) =>
    request<{ ok: boolean; id: string; status: string }>(
      `/api/admin/payouts/${encodeURIComponent(id)}/reject`,
      { method: 'POST' }
    ),
  hideSupport: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/supports/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  restoreSupport: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/supports/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
    }),
  resolveDisputedGreeting: (id: string, action: 'confirm' | 'refund') =>
    request<{ ok: boolean; status: string }>(
      `/api/admin/greetings/${encodeURIComponent(id)}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify({ action }),
      }
    ),

  // Personalized video greetings ("სადღეგრძელო")
  orderGreeting: (
    slug: string,
    payload: {
      occasion: string;
      recipientName: string;
      buyerName: string;
      buyerContact: string;
      instructions: string;
      isRush: boolean;
    }
  ) =>
    request<{
      id: string;
      code: string;
      giftPath: string;
      amountGel: number;
      isRush: boolean;
      turnaroundDays: number;
      occasion: string;
      recipientName: string;
      buyerName: string;
      creatorName: string;
      creatorShortName: string;
      creatorSlug: string;
    }>(`/api/creators/${encodeURIComponent(slug)}/greetings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPublicGreeting: (code: string) =>
    request<ApiPublicGreetingResponse>(`/api/greetings/${encodeURIComponent(code)}`),
  confirmGreeting: (code: string) =>
    request<{ ok: boolean; status: string }>(`/api/greetings/${encodeURIComponent(code)}/confirm`, {
      method: 'POST',
    }),
  disputeGreeting: (code: string, reason: string) =>
    request<{ ok: boolean; status: string }>(`/api/greetings/${encodeURIComponent(code)}/dispute`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  getMyGreetings: () =>
    request<{
      settings: ApiGreetingSettings;
      summary: {
        pendingCount: number;
        awaitingConfirmCount: number;
        pendingEscrowGel: number;
        deliveredCount: number;
        deliveredGel: number;
      };
      greetings: ApiGreetingItem[];
    }>('/api/me/greetings'),
  updateGreetingSettings: (payload: ApiGreetingSettings) =>
    request<{ ok: boolean; settings: ApiGreetingSettings }>('/api/me/greetings/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deliverGreetingFile: (id: string, file: File, creatorNote: string) => {
    const fd = new FormData();
    fd.append('video', file);
    if (creatorNote.trim()) fd.append('creatorNote', creatorNote.trim());
    return request<{ ok: boolean; greeting: ApiGreetingItem; giftPath: string }>(
      `/api/me/greetings/${encodeURIComponent(id)}/deliver`,
      {
        method: 'POST',
        body: fd,
      }
    );
  },
  deliverGreetingUrl: (id: string, videoUrl: string, creatorNote: string) =>
    request<{ ok: boolean; greeting: ApiGreetingItem; giftPath: string }>(
      `/api/me/greetings/${encodeURIComponent(id)}/deliver`,
      {
        method: 'POST',
        body: JSON.stringify({ videoUrl, creatorNote }),
      }
    ),
  rejectGreeting: (id: string, reason: string) =>
    request<{ ok: boolean; greeting: ApiGreetingItem }>(
      `/api/me/greetings/${encodeURIComponent(id)}/reject`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }
    ),
  completeOnboarding: (payload: {
    presets: Array<'streamer' | 'creator' | 'influencer' | 'minimal'>;
    greetingPriceGel?: number;
  }) =>
    request<{ ok: boolean; creator: ApiCreator }>('/api/me/onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateModules: (payload: {
    goalsEnabled?: boolean;
    obsEnabled?: boolean;
    mediaShareEnabled?: boolean;
    greetingEnabled?: boolean;
    membershipEnabled?: boolean;
  }) =>
    request<{ ok: boolean; creator: ApiCreator }>('/api/me/modules', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getSentDonations: () =>
    request<{
      totals: {
        totalGel: number;
        donationsCount: number;
        uniqueCreatorsCount: number;
        khinkaliCount: number;
        activeMembershipsCount: number;
      };
      donations: Array<{
        id: string;
        creatorName: string;
        creatorSlug: string;
        creatorAvatarUrl: string | null;
        creatorVerified: boolean;
        khinkaliCount: number;
        amountGel: number;
        message: string;
        tierLabel: string;
        gifUrl: string;
        isClubMember: boolean;
        creatorReply: string;
        receiptCode: string;
        date: string;
        createdAt: string;
      }>;
      memberships: Array<{
        id: string;
        creatorName: string;
        creatorSlug: string;
        creatorAvatarUrl: string | null;
        tierId: string;
        tierTitle: string;
        monthlyGel: number;
        status: 'active' | 'cancelled';
        date: string;
      }>;
    }>('/api/me/sent-donations'),
};
