import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query } from '../../db';
import { verifyWebhookSignature } from '../../auth';
import { webhookSchema } from '../../validation';
import {
  computeCreatorStats,
  matchAlertTier,
  parseAlertTiers,
  type CreatorRow,
} from '../../ledger';
import { listCreatorGoals } from '../../goals';
import { getClubTierLevel } from '../../../src/utils/clubTier';
import { emitCreatorEvent, emitDonationAlert } from '../../events';
import { sendTelegramDonationNotice } from '../../telegram';
import type { AppEnv } from '../../types';

export const webhookRoutes = new Hono<AppEnv>();

webhookRoutes.post('/webhooks/payment', async (c) => {
  const rawBody = await c.req.text();
  const signature = c.req.header('x-webhook-signature');

  if (!verifyWebhookSignature(rawBody, signature)) {
    return c.json({ error: 'არასწორი webhook ხელმოწერა' }, 401);
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return c.json({ error: 'არასწორი JSON' }, 400);
  }

  const parsed = webhookSchema.safeParse(json);
  if (!parsed.success) {
    return c.json({ error: 'არასწორი webhook payload' }, 400);
  }

  const { supportId, providerTxId, status } = parsed.data;

  const res = await query<{
    id: string;
    creator_id: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    message: string;
    tier_label: string;
    gif_url: string;
    youtube_video_id: string;
    youtube_url: string;
    youtube_start_seconds: number;
    is_club_member: boolean;
    supporter_user_id: string | null;
    payment_status: string;
    receipt_code: string | null;
  }>(
    `UPDATE supports
     SET payment_status = $1,
         paid_at = CASE WHEN $1 = 'paid' THEN NOW() ELSE paid_at END
     WHERE id = $2 AND provider_tx_id = $3 AND payment_status = 'pending'
     RETURNING id, creator_id, supporter_name, khinkali_count, amount_gel, message, tier_label,
               gif_url, youtube_video_id, youtube_url, youtube_start_seconds,
               is_club_member, supporter_user_id, payment_status, receipt_code`,
    [status, supportId, providerTxId]
  );

  if (res.rows.length === 0) {
    const existing = await query<{
      id: string;
      supporter_name: string;
      khinkali_count: number;
      amount_gel: number;
      payment_status: string;
    }>(
      'SELECT id, supporter_name, khinkali_count, amount_gel, payment_status FROM supports WHERE id = $1',
      [supportId]
    );
    if (existing.rows.length === 0) {
      return c.json({ error: 'მხარდაჭერა ვერ მოიძებნა' }, 404);
    }
    return c.json({ ok: true, idempotent: true, support: existing.rows[0] });
  }

  const row = res.rows[0];
  let unlockedReward: { title: string; url: string } | null = null;

  if (row.payment_status === 'paid') {
    const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE id = $1', [
      row.creator_id,
    ]);
    const creator = creatorRes.rows[0];
    if (creator) {
      const stats = await computeCreatorStats(creator);

      let clubTier: 'bronze' | 'silver' | 'gold' | null = null;
      if (row.is_club_member && row.supporter_user_id && row.supporter_name !== 'ანონიმური') {
        const memRes = await query<{
          tier_id: string;
          tier_title: string;
          monthly_gel: number;
        }>(
          `SELECT m.tier_id, m.tier_title, m.monthly_gel
           FROM memberships m
           JOIN users u ON LOWER(u.email) = LOWER(m.member_email)
           WHERE m.creator_id = $1 AND m.status = 'active' AND u.id = $2
           ORDER BY m.monthly_gel DESC, m.created_at DESC
           LIMIT 1`,
          [creator.id, row.supporter_user_id]
        );
        const mem = memRes.rows[0];
        if (mem) {
          clubTier =
            getClubTierLevel({
              tierId: mem.tier_id,
              tierTitle: mem.tier_title,
              monthlyGel: mem.monthly_gel,
              isClubMember: true,
            }) || 'bronze';
        }
      }

      const isVip =
        clubTier === 'gold' ||
        (row.tier_label || '').toLowerCase().includes('თამად') ||
        (row.tier_label || '').toLowerCase().includes('tamada') ||
        row.amount_gel >= 250;

      const activeGoals = await listCreatorGoals(creator.id, { includeInactive: false });
      const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;
      const alertTier = matchAlertTier(parseAlertTiers(creator.alert_tiers), row.amount_gel);

      // 1. Live SSE Alert to OBS Overlay & Goal Bar (or hold in moderation queue)
      if (creator.alert_moderation_enabled) {
        await query(`UPDATE supports SET alert_status = 'pending' WHERE id = $1`, [row.id]);
        if (activeGoals.length > 0) {
          emitCreatorEvent(creator.slug, {
            type: 'goals_updated',
            goals: activeGoals,
            timestamp: new Date().toISOString(),
          });
        }
      } else {
        emitDonationAlert(creator.slug, {
          type: 'donation',
          id: row.id,
          supporterName: row.supporter_name,
          khinkaliCount: row.khinkali_count,
          amountGel: row.amount_gel,
          message: row.message,
          tierLabel: row.tier_label || undefined,
          gifUrl: row.gif_url || undefined,
          alertTier,
          clubTier,
          weeklyCurrent: primaryGoal ? primaryGoal.currentAmount : stats.weeklyCurrent,
          weeklyGoal: primaryGoal ? primaryGoal.targetAmount : creator.weekly_goal,
          khinkaliPrice: creator.khinkali_price,
          goalTitle: primaryGoal ? primaryGoal.title : creator.goal_title || 'ამ კვირის მიზანი',
          goalUnit: primaryGoal ? primaryGoal.unit : creator.goal_unit?.trim() || 'ხინკალი',
          goals: activeGoals,
          ttsEnabled: isVip ? true : creator.tts_enabled !== false,
          isVip,
          timestamp: new Date().toISOString(),
        });
      }

      // 2. Instant Telegram notification (fire-and-forget)
      if (creator.telegram_chat_id) {
        void sendTelegramDonationNotice({
          chatId: creator.telegram_chat_id,
          creatorName: creator.name,
          supporterName: isVip ? `👑 VIP თამადა: ${row.supporter_name}` : row.supporter_name,
          khinkaliCount: row.khinkali_count,
          amountGel: row.amount_gel,
          message: row.message,
          tierLabel: row.tier_label || undefined,
        });
      }

      // 3. Digital Reward unlock when threshold is met (always unlocked for VIP)
      const minCount = creator.reward_min_khinkali ?? 3;
      if (creator.reward_title && creator.reward_url && (isVip || row.khinkali_count >= minCount)) {
        unlockedReward = {
          title: creator.reward_title,
          url: creator.reward_url,
        };
      }

      // 4. Media Share queue entry
      if (row.youtube_video_id) {
        const mediaId = crypto.randomUUID();
        const minGel = Math.max(1, creator.media_min_gel ?? 5);
        const baseSeconds = creator.media_max_seconds ?? 30;
        const durationMultiplier =
          row.amount_gel >= minGel * 4 ? 4 : row.amount_gel >= minGel * 2 ? 2 : 1;
        const durationSeconds = isVip ? 300 : Math.min(300, baseSeconds * durationMultiplier);
        const autoApprove = Boolean(creator.media_auto_approve);

        if (autoApprove) {
          await query(
            `UPDATE media_queue SET status = 'played' WHERE creator_id = $1 AND status = 'playing'`,
            [creator.id]
          );
        }

        await query(
          `INSERT INTO media_queue (
             id, creator_id, support_id, supporter_name, amount_gel,
             youtube_video_id, youtube_url, start_seconds, duration_seconds, message, status
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            mediaId,
            creator.id,
            row.id,
            row.supporter_name,
            row.amount_gel,
            row.youtube_video_id,
            row.youtube_url,
            row.youtube_start_seconds || 0,
            durationSeconds,
            row.message,
            autoApprove ? 'playing' : 'pending',
          ]
        );

        if (autoApprove) {
          emitCreatorEvent(creator.slug, {
            type: 'media_play',
            id: mediaId,
            supporterName: row.supporter_name,
            amountGel: row.amount_gel,
            youtubeVideoId: row.youtube_video_id,
            startSeconds: row.youtube_start_seconds || 0,
            durationSeconds,
            message: row.message,
            timestamp: new Date().toISOString(),
          });
        }
      }
    }
  }

  return c.json({
    ok: true,
    support: {
      id: row.id,
      receiptCode: row.receipt_code || '',
      name: row.supporter_name,
      count: row.khinkali_count,
      total: row.amount_gel,
      status: row.payment_status,
    },
    unlockedReward,
  });
});
