import type { AlertTier } from './ledger';

export interface GoalProgressSnapshot {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  unit: string;
  theme: 'classic' | 'dark' | 'gold' | 'minimal';
  isPrimary: boolean;
  isActive: boolean;
  progressPct: number;
}

export interface DonationAlertEvent {
  type: 'donation';
  id: string;
  supporterName: string;
  khinkaliCount: number;
  amountGel: number;
  message: string;
  tierLabel?: string;
  gifUrl?: string;
  alertTier?: AlertTier | null;
  weeklyCurrent: number;
  weeklyGoal: number;
  khinkaliPrice?: number;
  goalTitle: string;
  goalUnit?: string;
  goals?: GoalProgressSnapshot[];
  ttsEnabled: boolean;
  isTest?: boolean;
  isVip?: boolean;
  clubTier?: 'bronze' | 'silver' | 'gold' | null;
  timestamp: string;
}

export interface GoalUpdateEvent {
  type: 'goals_updated';
  goals: GoalProgressSnapshot[];
  timestamp: string;
}

export interface MediaPlayEvent {
  type: 'media_play';
  id: string;
  supporterName: string;
  amountGel: number;
  youtubeVideoId: string;
  startSeconds: number;
  durationSeconds: number;
  message: string;
  timestamp: string;
}

export interface MediaSkipEvent {
  type: 'media_skip';
  id?: string;
  timestamp: string;
}

export interface AlertSkipEvent {
  type: 'alert_skip';
  timestamp: string;
}

export type CreatorStreamEvent =
  | DonationAlertEvent
  | GoalUpdateEvent
  | MediaPlayEvent
  | MediaSkipEvent
  | AlertSkipEvent;

type Listener = (event: CreatorStreamEvent) => void;

const listenersBySlug = new Map<string, Set<Listener>>();

export function subscribeToCreatorEvents(slug: string, listener: Listener): () => void {
  const key = slug.toLowerCase();
  let set = listenersBySlug.get(key);
  if (!set) {
    set = new Set();
    listenersBySlug.set(key, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) {
      listenersBySlug.delete(key);
    }
  };
}

export function emitCreatorEvent(slug: string, event: CreatorStreamEvent): void {
  const key = slug.toLowerCase();
  const set = listenersBySlug.get(key);
  if (!set) return;
  for (const listener of set) {
    try {
      listener(event);
    } catch {
      // Ignore closed stream listener errors
    }
  }
}

export function emitDonationAlert(slug: string, event: DonationAlertEvent): void {
  emitCreatorEvent(slug, event);
}
