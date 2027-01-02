import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execSql, getDbMode, query } from './db';
import { hashPassword } from './auth';
import { backfillLegacyGoalsIfMissing } from './goals';

const NIKA_USER_ID = '11111111-1111-4111-8111-111111111111';
const NIKA_CREATOR_ID = '22222222-2222-4222-8222-222222222222';
const ADMIN_USER_ID = '33333333-3333-4333-8333-333333333333';
const ANA_USER_ID = '44444444-4444-4444-8444-444444444441';
const ANA_CREATOR_ID = '55555555-5555-4555-8555-555555555551';
const LUKA_USER_ID = '44444444-4444-4444-8444-444444444442';
const LUKA_CREATOR_ID = '55555555-5555-4555-8555-555555555552';
const SOPO_USER_ID = '44444444-4444-4444-8444-444444444443';
const SOPO_CREATOR_ID = '55555555-5555-4555-8555-555555555553';

export async function runMigrationsAndSeed(): Promise<void> {
  const schemaPath = path.resolve(process.cwd(), 'server', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await execSql(schemaSql);

  // Additive column migrations for existing databases
  await execSql(`
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS social_instagram TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS social_youtube TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS social_tiktok TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS social_twitch TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS youtube_channel_id TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS is_live BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS live_platform TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS live_url TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS live_title TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS live_viewer_count INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS live_started_at TIMESTAMPTZ;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS live_checked_at TIMESTAMPTZ;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS suspended BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS goal_title TEXT NOT NULL DEFAULT 'ამ კვირის მიზანი';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS goal_unit TEXT NOT NULL DEFAULT 'ხინკალი';
    ALTER TABLE creators DROP CONSTRAINT IF EXISTS creators_weekly_goal_check;
    ALTER TABLE creators ADD CONSTRAINT creators_weekly_goal_check CHECK (weekly_goal >= 0);
    ALTER TABLE creators ALTER COLUMN weekly_goal SET DEFAULT 0;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS overlay_key TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS tts_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS custom_tiers TEXT NOT NULL DEFAULT '[]';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS reward_title TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS reward_url TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS reward_min_khinkali INTEGER NOT NULL DEFAULT 3;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS telegram_chat_id TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS media_share_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS media_min_gel INTEGER NOT NULL DEFAULT 5;
    ALTER TABLE creators ALTER COLUMN media_min_gel SET DEFAULT 5;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS media_max_seconds INTEGER NOT NULL DEFAULT 30;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS media_auto_approve BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS membership_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS membership_tiers TEXT NOT NULL DEFAULT '[]';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS greeting_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS greeting_price_gel INTEGER NOT NULL DEFAULT 50;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS greeting_turnaround_days INTEGER NOT NULL DEFAULT 3;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS greeting_rush_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS alert_tiers TEXT NOT NULL DEFAULT '[]';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS profanity_filter_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS blocked_words TEXT NOT NULL DEFAULT '';
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS alert_moderation_enabled BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS allow_external_gifs BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS block_links_in_messages BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS goals_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS obs_enabled BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE creators ADD COLUMN IF NOT EXISTS min_donation_gel INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS tier_label TEXT NOT NULL DEFAULT '';
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS gif_url TEXT NOT NULL DEFAULT '';
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS alert_status TEXT NOT NULL DEFAULT 'sent';
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS youtube_video_id TEXT NOT NULL DEFAULT '';
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS youtube_url TEXT NOT NULL DEFAULT '';
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS youtube_start_seconds INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS is_club_member BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS creator_reply TEXT NOT NULL DEFAULT '';
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS replied_at TIMESTAMPTZ;
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS supporter_user_id UUID REFERENCES users(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_supports_supporter_user_id ON supports(supporter_user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_supports_paid_at ON supports(creator_id, paid_at DESC) WHERE payment_status = 'paid';
    ALTER TABLE supports ADD COLUMN IF NOT EXISTS receipt_code TEXT;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_supports_receipt_code ON supports(receipt_code) WHERE receipt_code IS NOT NULL;
    ALTER TABLE greetings ADD COLUMN IF NOT EXISTS dispute_reason TEXT NOT NULL DEFAULT '';
    ALTER TABLE greetings ADD COLUMN IF NOT EXISTS auto_confirm_at TIMESTAMPTZ;
    ALTER TABLE greetings ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;
    ALTER TABLE greetings DROP CONSTRAINT IF EXISTS greetings_status_check;
    ALTER TABLE greetings ADD CONSTRAINT greetings_status_check CHECK (status IN ('pending', 'delivered', 'confirmed', 'disputed', 'rejected'));
    ALTER TABLE goals ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
  `);

  // Deduplicate active memberships per (creator_id, LOWER(member_email)), keeping highest tier / newest
  await execSql(`
    UPDATE memberships m
    SET status = 'cancelled', cancelled_at = COALESCE(cancelled_at, NOW())
    WHERE m.status = 'active'
      AND m.id IN (
        SELECT id FROM (
          SELECT id,
                 ROW_NUMBER() OVER (
                   PARTITION BY creator_id, LOWER(member_email)
                   ORDER BY monthly_gel DESC, created_at DESC, id DESC
                 ) AS rn
          FROM memberships
          WHERE status = 'active'
        ) ranked
        WHERE rn > 1
      );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_memberships_active_unique
      ON memberships (creator_id, LOWER(member_email))
      WHERE status = 'active';
  `);

  // Backfill legacy logged-in supports that were accidentally saved as 'ანონიმური' before the anonymous toggle existed
  await execSql(`
    UPDATE supports s
    SET supporter_name = COALESCE(
      NULLIF(TRIM((SELECT c.name FROM creators c WHERE c.user_id = s.supporter_user_id LIMIT 1)), ''),
      NULLIF(TRIM((SELECT c.slug FROM creators c WHERE c.user_id = s.supporter_user_id LIMIT 1)), ''),
      SPLIT_PART(u.email, '@', 1)
    )
    FROM users u
    WHERE s.supporter_user_id = u.id
      AND (TRIM(s.supporter_name) = '' OR LOWER(TRIM(s.supporter_name)) = 'ანონიმური');

    UPDATE supports s
    SET is_club_member = TRUE
    FROM users u
    JOIN memberships m
      ON LOWER(m.member_email) = LOWER(u.email)
     AND m.status = 'active'
    WHERE s.supporter_user_id = u.id
      AND s.creator_id = m.creator_id
      AND s.is_club_member = FALSE
      AND LOWER(TRIM(s.supporter_name)) <> 'ანონიმური';
  `);

  // Backfill receipt_code for existing supports
  const missingReceipts = await query<{ id: string }>(
    `SELECT id FROM supports WHERE receipt_code IS NULL OR receipt_code = ''`
  );
  for (const row of missingReceipts.rows) {
    await query('UPDATE supports SET receipt_code = $1 WHERE id = $2', [
      crypto.randomBytes(6).toString('base64url'),
      row.id,
    ]);
  }

  // Ensure every creator has an overlay_key and Nika has verified + sample tiers/reward if empty
  const missingKeys = await query<{ id: string }>(
    `SELECT id FROM creators WHERE overlay_key = '' OR overlay_key IS NULL`
  );
  for (const row of missingKeys.rows) {
    await query('UPDATE creators SET overlay_key = $1 WHERE id = $2', [
      crypto.randomBytes(12).toString('hex'),
      row.id,
    ]);
  }

  await query(
    `UPDATE creators
     SET verified = TRUE,
         custom_tiers = CASE
           WHEN custom_tiers = '[]' THEN $1
           ELSE custom_tiers
         END,
         reward_title = CASE
           WHEN reward_title = '' THEN 'დახურული პოდკასტის ბონუს ეპიზოდი'
           ELSE reward_title
         END,
         reward_url = CASE
           WHEN reward_url = '' THEN 'https://buymeakhinkali.ge/bonus/nika-episode'
           ELSE reward_url
         END
     WHERE slug = 'nika'`,
    [
      JSON.stringify([
        { id: 't-ulupa', emoji: '🥟', title: 'ხინკლის ულუფა (10 ც.)', khinkaliCount: 10 },
        { id: 't-khachapuri', emoji: '🧀', title: 'აჭარული ხაჭაპური', khinkaliCount: 15 },
      ]),
    ]
  );

  // Ensure every creator has default Khinkali Club membership tiers if empty
  const defaultMembershipTiers = JSON.stringify([
    {
      id: 'club-5',
      title: 'მეგობარი',
      monthlyGel: 5,
      perk: '„კლუბის წევრის“ ბეჯი და მადლობა ყოველ თვე',
    },
    {
      id: 'club-15',
      title: 'ფანი',
      monthlyGel: 15,
      perk: 'კლუბის წევრის ბეჯი + ადრეული წვდომა სიახლეებზე',
    },
    {
      id: 'club-30',
      title: 'VIP სუფრის წევრი',
      monthlyGel: 30,
      perk: 'კლუბის წევრის ბეჯი + სახელი ტიტრებში და დახურული ბონუსები',
    },
  ]);

  await query(
    `UPDATE creators SET membership_tiers = $1 WHERE membership_tiers = '[]' OR membership_tiers IS NULL`,
    [defaultMembershipTiers]
  );

  // Ensure platform_settings singleton row exists
  await query(
    `INSERT INTO platform_settings (id, commission_percent, min_payout_gel, default_khinkali_price, support_email)
     VALUES (1, 5.00, 20, 1, 'datiglonti@gmail.com')
     ON CONFLICT (id) DO NOTHING`
  );

  // Zero out legacy fake opening offsets so all balances and stats are 100% real ledger sums
  await query(
    `UPDATE creators
     SET opening_khinkali_month = 0,
         opening_income_month_gel = 0,
         opening_balance_gel = 0,
         opening_total_received_gel = 0,
         opening_weekly_khinkali = 0`
  );

  // Ensure datiglonti@gmail.com is the main admin
  const existingDati = await query<{ id: string }>(
    `SELECT id FROM users WHERE email = 'datiglonti@gmail.com'`
  );
  if (existingDati.rows.length > 0) {
    await query(`UPDATE users SET role = 'admin' WHERE email = 'datiglonti@gmail.com'`);
    await query(`DELETE FROM users WHERE email = 'admin@buymeakhinkali.ge'`);
  } else {
    const oldAdmin = await query<{ id: string }>(
      `SELECT id FROM users WHERE email = 'admin@buymeakhinkali.ge'`
    );
    if (oldAdmin.rows.length > 0) {
      await query(
        `UPDATE users SET email = 'datiglonti@gmail.com', role = 'admin' WHERE email = 'admin@buymeakhinkali.ge'`
      );
    }
  }

  const existingNika = await query<{ id: string }>('SELECT id FROM creators WHERE slug = $1', [
    'nika',
  ]);
  if (existingNika.rows.length > 0) {
    await backfillLegacyGoalsIfMissing();
    return;
  }

  const nikaHash = await hashPassword('khinkali123');
  const adminHash = await hashPassword('admin123');
  const demoHash = await hashPassword('demo1234');

  // Seed users (Nika creator, Admin, plus 3 demo creators for Admin panel requests)
  await query(
    `INSERT INTO users (id, email, password_hash, role)
     VALUES
       ($1, 'nika@example.com', $2, 'creator'),
       ($3, 'datiglonti@gmail.com', $4, 'admin'),
       ($5, 'ana@example.com', $6, 'creator'),
       ($7, 'luka@example.com', $6, 'creator'),
       ($8, 'sopo@example.com', $6, 'creator')
     ON CONFLICT (email) DO NOTHING`,
    [NIKA_USER_ID, nikaHash, ADMIN_USER_ID, adminHash, ANA_USER_ID, demoHash, LUKA_USER_ID, SOPO_USER_ID]
  );

  // Seed creators
  // Nika has 4 seeded supports totaling 11 khinkali / 11 GEL, and 3 historical paid payouts totaling 193 GEL.
  // Opening offsets keep the exact Figma totals (128 khinkali, 128 GEL income, 112 GEL available, 1240 GEL total received, 24/40 weekly goal)
  // while all new real donations and withdrawals update the PostgreSQL ledger accurately!
  await query(
    `INSERT INTO creators (
      id, user_id, slug, name, tagline, short_tagline, about,
      khinkali_price, weekly_goal, account_holder, iban,
      opening_khinkali_month, opening_income_month_gel, opening_balance_gel,
      opening_total_received_gel, opening_weekly_khinkali
    ) VALUES
      ($1, $2, 'nika', 'ნიკა მელაძე', 'მუსიკოსი და პოდკასტერი, თბილისი', 'მუსიკოსი, თბილისი',
       'ვწერ სიმღერებს და ვაკეთებ ქართულ პოდკასტს. თუ შენთვის საინტერესოა, შეგიძლია ხინკლით დამიჭირო მხარი — ეს ახალი ეპიზოდების ჩაწერაში მეხმარება.',
       1, 40, 'ნიკა მელაძე', 'GE00 XX00 0000 0000 0000 00',
       117, 117, 294, 1229, 13),
      ($3, $4, 'ana', 'ანა ბერიძე', 'ილუსტრატორი, თბილისი', 'ილუსტრატორი, თბილისი',
       'ვხატავ ილუსტრაციებს და კომიქსებს.', 1, 30, 'ანა ბერიძე', 'GE11 TB00 0000 0000 0000 11',
       0, 0, 74, 74, 0),
      ($5, $6, 'luka', 'ლუკა წულაძე', 'ვიდეოგრაფი, ბათუმი', 'ვიდეოგრაფი, ბათუმი',
       'ვიღებ მოგზაურობის ვიდეოებს საქართველოში.', 1, 50, 'ლუკა წულაძე', 'GE22 BG00 0000 0000 0000 22',
       0, 0, 210, 210, 0),
      ($7, $8, 'sopo', 'სოფო გელაშვილი', 'ბლოგერი, თბილისი', 'ბლოგერი, თბილისი',
       'ვწერ ტექნოლოგიებზე და წიგნებზე.', 1, 25, 'სოფო გელაშვილი', 'GE33 TB00 0000 0000 0000 33',
       0, 0, 56, 56, 0)
    ON CONFLICT (slug) DO NOTHING`,
    [
      NIKA_CREATOR_ID,
      NIKA_USER_ID,
      ANA_CREATOR_ID,
      ANA_USER_ID,
      LUKA_CREATOR_ID,
      LUKA_USER_ID,
      SOPO_CREATOR_ID,
      SOPO_USER_ID,
    ]
  );

  // Seed initial supports for Nika (newest first)
  const supports = [
    {
      name: 'გიო',
      count: 3,
      message: 'მადლობა ახალი ეპიზოდისთვის!',
      offsetMinutes: 10,
    },
    {
      name: 'ანონიმური',
      count: 1,
      message: 'განაგრძე ასე!',
      offsetMinutes: 45,
    },
    {
      name: 'მარიამი',
      count: 5,
      message: 'ხინკალი ჩემგან, კარგად ჩაწერე!',
      offsetMinutes: 120,
    },
    {
      name: 'ლევანი',
      count: 2,
      message: 'წარმატებები!',
      offsetMinutes: 240,
    },
  ];

  for (const s of supports) {
    const id = crypto.randomUUID();
    await query(
      `INSERT INTO supports (
        id, creator_id, supporter_name, khinkali_count, unit_price_gel, amount_gel,
        message, payment_status, provider_tx_id, created_at, paid_at
      ) VALUES (
        $1, $2, $3, $4, 1, $4,
        $5, 'paid', $6,
        NOW() - ($7 || ' minutes')::interval,
        NOW() - ($7 || ' minutes')::interval
      )`,
      [id, NIKA_CREATOR_ID, s.name, s.count, s.message, `seed-tx-${id}`, String(s.offsetMinutes)]
    );
  }

  // Seed historical paid payouts for Nika (matching Payments screen)
  const paidPayouts = [
    { amount: 80, createdAt: '2026-12-15T12:00:00Z' },
    { amount: 65, createdAt: '2026-12-01T12:00:00Z' },
    { amount: 48, createdAt: '2026-11-15T12:00:00Z' },
  ];

  for (const p of paidPayouts) {
    await query(
      `INSERT INTO payouts (id, creator_id, author_name, amount_gel, account_label, iban_snapshot, status, created_at, processed_at)
       VALUES ($1, $2, 'ნიკა მელაძე', $3, 'TBC ···· 1234', 'GE00 XX00 0000 0000 0000 00', 'paid', $4::timestamptz, $4::timestamptz)`,
      [crypto.randomUUID(), NIKA_CREATOR_ID, p.amount, p.createdAt]
    );
  }

  // Seed pending payout requests for Admin panel (matching Admin screen)
  const pendingAdminRequests = [
    { creatorId: ANA_CREATOR_ID, author: 'ანა ბერიძე', amount: 74, account: 'TBC ···· 0011', createdAt: '2026-12-21T08:00:00Z' },
    { creatorId: LUKA_CREATOR_ID, author: 'ლუკა წულაძე', amount: 210, account: 'BOG ···· 0022', createdAt: '2026-12-20T14:00:00Z' },
    { creatorId: SOPO_CREATOR_ID, author: 'სოფო გელაშვილი', amount: 56, account: 'TBC ···· 0033', createdAt: '2026-12-19T11:00:00Z' },
  ];

  for (const r of pendingAdminRequests) {
    await query(
      `INSERT INTO payouts (id, creator_id, author_name, amount_gel, account_label, status, created_at)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6::timestamptz)`,
      [crypto.randomUUID(), r.creatorId, r.author, r.amount, r.account, r.createdAt]
    );
  }

  await backfillLegacyGoalsIfMissing();
  await cleanupExpiredTokens();
  console.log(`[db] Migrated & seeded PostgreSQL (${getDbMode()})`);
}

export async function cleanupExpiredTokens(): Promise<void> {
  await query(`DELETE FROM sessions WHERE expires_at < NOW()`);
  await query(
    `DELETE FROM password_resets WHERE expires_at < NOW() OR used_at IS NOT NULL`
  );
  await query(`DELETE FROM rate_limits WHERE reset_at < NOW()`);
}
