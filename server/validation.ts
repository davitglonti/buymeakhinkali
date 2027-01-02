import { z } from 'zod';

export const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'auth',
  'authors',
  'goals',
  'login',
  'signup',
  'dashboard',
  'creator',
  'thank-you',
  'payment-failed',
  'forgot-password',
  'reset-password',
  'overlay',
  'uploads',
  'assets',
]);

const KA_TO_LATIN: Record<string, string> = {
  ა: 'a', ბ: 'b', გ: 'g', დ: 'd', ე: 'e', ვ: 'v', ზ: 'z', თ: 't',
  ი: 'i', კ: 'k', ლ: 'l', მ: 'm', ნ: 'n', ო: 'o', პ: 'p', ჟ: 'zh',
  რ: 'r', ს: 's', ტ: 't', უ: 'u', ფ: 'p', ქ: 'k', ღ: 'gh', ყ: 'q',
  შ: 'sh', ჩ: 'ch', ც: 'ts', ძ: 'dz', წ: 'ts', ჭ: 'ch', ხ: 'kh', ჯ: 'j', ჰ: 'h',
};

export function transliterateGeorgian(input: string): string {
  return Array.from(input)
    .map((ch) => KA_TO_LATIN[ch] ?? ch)
    .join('');
}

export function normalizeSlug(raw: string): string {
  const stripped = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?buymeakhinkali\.ge\//i, '')
    .replace(/^buymeakhinkali\.ge\//i, '')
    .replace(/^\/+/, '');

  return transliterateGeorgian(stripped)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

export const signupSchema = z.object({
  email: z.string().trim().email('მიუთითეთ სწორი ელფოსტა'),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `პაროლი უნდა შედგებოდეს მინიმუმ ${MIN_PASSWORD_LENGTH} სიმბოლოსგან`)
    .max(MAX_PASSWORD_LENGTH, 'პაროლი ძალიან გრძელია'),
  slug: z.string().trim().min(2, 'მიუთითეთ პირადი ბმული').max(60),
  name: z.string().trim().min(2).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('მიუთითეთ სწორი ელფოსტა'),
  password: z.string().min(1, 'მიუთითეთ პაროლი').max(MAX_PASSWORD_LENGTH, 'პაროლი ძალიან გრძელია'),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'სახელი ძალიან მოკლეა').max(80),
  tagline: z.string().trim().max(120),
  about: z.string().trim().max(1000),
  khinkaliPrice: z.coerce.number().int().min(1, 'ფასი უნდა იყოს მინიმუმ 1 ₾').max(500),
  minDonationGel: z.coerce
    .number()
    .int()
    .min(1, 'მინიმალური დონაცია უნდა იყოს მინ. 1 ₾')
    .max(1000, 'მინიმალური დონაცია მაქს. 1000 ₾')
    .optional(),
});

export const settingsUpdateSchema = z.object({
  slug: z.string().trim().min(2, 'პირადი ბმული ძალიან მოკლეა').max(60),
  weeklyGoal: z.coerce.number().int().min(0, 'მიზანი ვერ იქნება უარყოფითი').max(10000),
  goalUnit: z.string().trim().min(1).max(30).optional().default('ხინკალი'),
  socialInstagram: z.string().trim().max(200).optional().default(''),
  socialYoutube: z.string().trim().max(200).optional().default(''),
  socialTiktok: z.string().trim().max(200).optional().default(''),
  socialTwitch: z.string().trim().max(200).optional().default(''),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'მიუთითეთ მიმდინარე პაროლი').max(MAX_PASSWORD_LENGTH),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `ახალი პაროლი უნდა შედგებოდეს მინიმუმ ${MIN_PASSWORD_LENGTH} სიმბოლოსგან`)
    .max(MAX_PASSWORD_LENGTH, 'პაროლი ძალიან გრძელია'),
});

export const bankDetailsSchema = z.object({
  accountHolder: z.string().trim().min(2, 'მიუთითეთ ანგარიშის მფლობელი').max(100),
  iban: z
    .string()
    .trim()
    .min(10, 'მიუთითეთ სწორი IBAN')
    .max(40)
    .regex(/^[A-Za-z]{2}[0-9A-Za-z\s]{8,34}$/, 'IBAN ფორმატი არასწორია'),
});

export function parseYouTubeUrl(
  raw: string
): { videoId: string; startSeconds: number; canonicalUrl: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  let videoId = '';

  if (host === 'youtu.be') {
    videoId = url.pathname.replace(/^\/+/, '').split('/')[0] || '';
  } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    if (url.pathname === '/watch') {
      videoId = url.searchParams.get('v') || '';
    } else if (url.pathname.startsWith('/shorts/')) {
      videoId = url.pathname.slice('/shorts/'.length).split('/')[0] || '';
    } else if (url.pathname.startsWith('/embed/')) {
      videoId = url.pathname.slice('/embed/'.length).split('/')[0] || '';
    } else if (url.pathname.startsWith('/live/')) {
      videoId = url.pathname.slice('/live/'.length).split('/')[0] || '';
    }
  }

  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return null;
  }

  // Parse start time (?t=90 or ?t=1m30s or ?start=45)
  const rawT = url.searchParams.get('t') || url.searchParams.get('start') || '';
  let startSeconds = 0;
  if (/^\d+$/.test(rawT)) {
    startSeconds = parseInt(rawT, 10);
  } else if (rawT) {
    const m = rawT.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
    if (m) {
      startSeconds =
        (parseInt(m[1] || '0', 10) * 3600) +
        (parseInt(m[2] || '0', 10) * 60) +
        parseInt(m[3] || '0', 10);
    }
  }
  startSeconds = Math.max(0, Math.min(36000, startSeconds));

  return {
    videoId,
    startSeconds,
    canonicalUrl: `https://www.youtube.com/watch?v=${videoId}${startSeconds ? `&t=${startSeconds}s` : ''}`,
  };
}

export const checkoutSchema = z.object({
  khinkaliCount: z.coerce.number().int().min(1, 'მინიმუმ 1 ხინკალი').max(5000),
  supporterName: z.string().trim().max(60).optional().default(''),
  message: z.string().trim().max(400).optional().default(''),
  tierLabel: z.string().trim().max(80).optional().default(''),
  youtubeUrl: z.string().trim().max(300).optional().default(''),
  gifUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine(
      (v) => !v || /^preset:[a-z0-9_-]{2,24}$/i.test(v) || /^https?:\/\//i.test(v),
      'არასწორი GIF ბმული'
    ),
  simulateOutcome: z.enum(['paid', 'failed']).optional().default('paid'),
  isAnonymous: z.boolean().optional().default(false),
});

export const mediaSettingsSchema = z.object({
  mediaShareEnabled: z.boolean(),
  mediaMinGel: z.coerce.number().int().min(1, 'მინიმუმ 1 ₾').max(5000),
  mediaMaxSeconds: z.coerce.number().int().min(5, 'მინიმუმ 5 წმ').max(300, 'მაქსიმუმ 300 წმ'),
  mediaAutoApprove: z.boolean(),
});

function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const extrasUpdateSchema = z.object({
  goalTitle: z.string().trim().min(2).max(80),
  weeklyGoal: z.coerce.number().int().min(0).max(10000).optional(),
  goalUnit: z.string().trim().min(1).max(30).optional(),
  ttsEnabled: z.boolean(),
  customTiers: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        emoji: z.string().trim().min(1).max(8),
        title: z.string().trim().min(2).max(50),
        khinkaliCount: z.coerce.number().int().min(1).max(500),
      })
    )
    .max(20),
  rewardTitle: z.string().trim().max(120).optional().default(''),
  rewardUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isSafeHttpUrl, 'ბონუსის ბმული უნდა იწყებოდეს http:// ან https://-ით')
    .optional()
    .default(''),
  rewardMinKhinkali: z.coerce.number().int().min(1).max(500).optional().default(3),
  telegramChatId: z.string().trim().max(60).optional().default(''),
});

export const replySchema = z.object({
  reply: z.string().trim().max(300),
});

export const platformSettingsSchema = z.object({
  commissionPercent: z.coerce.number().min(0, 'მინიმუმ 0%').max(50, 'მაქსიმუმ 50%'),
  minPayoutGel: z.coerce.number().int().min(1, 'მინიმუმ 1 ₾').max(10000),
  defaultKhinkaliPrice: z.coerce.number().int().min(1, 'მინიმუმ 1 ₾').max(500),
  supportEmail: z.string().trim().email('მიუთითეთ სწორი ელფოსტა'),
});

export const membershipSubscribeSchema = z.object({
  tierId: z.string().min(1),
  memberName: z.string().trim().max(60).optional().default(''),
  memberEmail: z.string().trim().max(160).optional().default(''),
  message: z.string().trim().max(300).optional().default(''),
});

export const membershipSettingsSchema = z.object({
  membershipEnabled: z.boolean(),
  membershipTiers: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        title: z.string().trim().min(2).max(50),
        monthlyGel: z.coerce.number().int().min(1).max(1000),
        perk: z.string().trim().max(180),
      })
    )
    .min(1)
    .max(4),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('მიუთითეთ სწორი ელფოსტა'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'არასწორი ბმული').max(256, 'არასწორი ბმული'),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `ახალი პაროლი უნდა შედგებოდეს მინიმუმ ${MIN_PASSWORD_LENGTH} სიმბოლოსგან`)
    .max(MAX_PASSWORD_LENGTH, 'პაროლი ძალიან გრძელია'),
});

export const webhookSchema = z.object({
  supportId: z.string().uuid(),
  providerTxId: z.string().min(3),
  status: z.enum(['paid', 'failed']),
});

export const greetingOrderSchema = z.object({
  occasion: z.string().trim().min(2, 'აირჩიეთ მიზეზი').max(60),
  recipientName: z.string().trim().min(2, 'მიუთითეთ ვისთვისაა სადღეგრძელო').max(80),
  buyerName: z.string().trim().min(2, 'მიუთითეთ თქვენი სახელი').max(80),
  buyerContact: z.string().trim().min(3, 'მიუთითეთ ელფოსტა ან ტელეფონი/Telegram').max(120),
  instructions: z.string().trim().min(5, 'დაწერეთ მოკლე ტექსტი ან დეტალები (მინ. 5 სიმბოლო)').max(600),
  isRush: z.boolean().optional().default(false),
});

export const greetingSettingsSchema = z.object({
  greetingEnabled: z.boolean(),
  greetingPriceGel: z.coerce.number().int().min(5, 'მინიმუმ 5 ₾').max(5000, 'მაქსიმუმ 5000 ₾'),
  greetingTurnaroundDays: z.coerce.number().int().min(1, 'მინიმუმ 1 დღე').max(14, 'მაქსიმუმ 14 დღე'),
  greetingRushEnabled: z.boolean(),
});

export const greetingDeliverUrlSchema = z.object({
  videoUrl: z
    .string()
    .trim()
    .url('მიუთითეთ სწორი ვიდეოს ბმული')
    .max(500)
    .refine(isSafeHttpUrl, 'ვიდეოს ბმული უნდა იწყებოდეს http:// ან https://-ით'),
  creatorNote: z.string().trim().max(300).optional().default(''),
});

export const greetingRejectSchema = z.object({
  reason: z.string().trim().max(300).optional().default(''),
});

export const goalThemeSchema = z.enum(['classic', 'dark', 'gold', 'minimal']);

export const goalCreateSchema = z.object({
  title: z.string().trim().min(2, 'სათაური ძალიან მოკლეა').max(80),
  description: z.string().trim().max(160, 'აღწერა მაქსიმუმ 160 სიმბოლო').optional().default(''),
  targetAmount: z.coerce
    .number()
    .int()
    .min(1, 'რაოდენობა უნდა იყოს მინიმუმ 1')
    .max(100000),
  unit: z.string().trim().min(1).max(30).optional().default('ხინკალი'),
  theme: goalThemeSchema.optional().default('classic'),
  startingAmount: z.coerce.number().int().min(0).max(100000).optional().default(0),
  isPrimary: z.boolean().optional(),
});

export const goalUpdateSchema = z.object({
  title: z.string().trim().min(2, 'სათაური ძალიან მოკლეა').max(80).optional(),
  description: z.string().trim().max(160, 'აღწერა მაქსიმუმ 160 სიმბოლო').optional(),
  targetAmount: z.coerce.number().int().min(1).max(100000).optional(),
  unit: z.string().trim().min(1).max(30).optional(),
  theme: goalThemeSchema.optional(),
  startingAmount: z.coerce.number().int().min(0).max(100000).optional(),
  isPrimary: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const alertTiersUpdateSchema = z.object({
  alertTiers: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        minGel: z.coerce.number().int().min(1).max(100000),
        maxGel: z.union([z.coerce.number().int().min(1).max(100000), z.null()]),
        label: z.string().trim().min(1).max(40),
        style: z.enum(['classic', 'ember', 'emerald', 'purple', 'dark', 'gold']),
        sound: z.enum(['soft', 'chime', 'fanfare', 'epic']),
        durationSec: z.coerce.number().int().min(3).max(20),
      })
    )
    .min(1)
    .max(8),
});

export const moderationSettingsSchema = z.object({
  profanityFilterEnabled: z.boolean(),
  blockedWords: z.string().max(2000).optional().default(''),
  alertModerationEnabled: z.boolean(),
  allowExternalGifs: z.boolean(),
  blockLinksInMessages: z.boolean(),
});

export const modulesUpdateSchema = z.object({
  goalsEnabled: z.boolean().optional(),
  obsEnabled: z.boolean().optional(),
  mediaShareEnabled: z.boolean().optional(),
  greetingEnabled: z.boolean().optional(),
  membershipEnabled: z.boolean().optional(),
});

export const onboardingSchema = z.object({
  presets: z
    .array(z.enum(['streamer', 'creator', 'influencer', 'minimal']))
    .min(1, 'აირჩიეთ მინიმუმ ერთი ვარიანტი')
    .max(4),
  greetingPriceGel: z.coerce.number().int().min(5).max(5000).optional(),
});
