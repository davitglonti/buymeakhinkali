CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'creator' CHECK (role IN ('creator', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS creators (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  short_tagline TEXT NOT NULL DEFAULT '',
  about TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  khinkali_price INTEGER NOT NULL DEFAULT 1 CHECK (khinkali_price >= 1),
  min_donation_gel INTEGER NOT NULL DEFAULT 1 CHECK (min_donation_gel >= 1),
  weekly_goal INTEGER NOT NULL DEFAULT 0 CHECK (weekly_goal >= 0),
  account_holder TEXT NOT NULL DEFAULT '',
  iban TEXT NOT NULL DEFAULT '',
  social_instagram TEXT NOT NULL DEFAULT '',
  social_youtube TEXT NOT NULL DEFAULT '',
  social_tiktok TEXT NOT NULL DEFAULT '',
  social_twitch TEXT NOT NULL DEFAULT '',
  youtube_channel_id TEXT NOT NULL DEFAULT '',
  is_live BOOLEAN NOT NULL DEFAULT FALSE,
  live_platform TEXT NOT NULL DEFAULT '',
  live_url TEXT NOT NULL DEFAULT '',
  live_title TEXT NOT NULL DEFAULT '',
  live_viewer_count INTEGER NOT NULL DEFAULT 0,
  live_started_at TIMESTAMPTZ,
  live_checked_at TIMESTAMPTZ,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  suspended BOOLEAN NOT NULL DEFAULT FALSE,
  goal_title TEXT NOT NULL DEFAULT 'ამ კვირის მიზანი',
  goal_unit TEXT NOT NULL DEFAULT 'ხინკალი',
  overlay_key TEXT NOT NULL DEFAULT '',
  tts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  custom_tiers TEXT NOT NULL DEFAULT '[]',
  reward_title TEXT NOT NULL DEFAULT '',
  reward_url TEXT NOT NULL DEFAULT '',
  reward_min_khinkali INTEGER NOT NULL DEFAULT 3,
  telegram_chat_id TEXT NOT NULL DEFAULT '',
  media_share_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  media_min_gel INTEGER NOT NULL DEFAULT 5 CHECK (media_min_gel >= 1),
  media_max_seconds INTEGER NOT NULL DEFAULT 30 CHECK (media_max_seconds >= 5 AND media_max_seconds <= 300),
  media_auto_approve BOOLEAN NOT NULL DEFAULT FALSE,
  membership_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  membership_tiers TEXT NOT NULL DEFAULT '[]',
  greeting_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  greeting_price_gel INTEGER NOT NULL DEFAULT 50 CHECK (greeting_price_gel >= 5),
  greeting_turnaround_days INTEGER NOT NULL DEFAULT 3 CHECK (greeting_turnaround_days >= 1 AND greeting_turnaround_days <= 14),
  greeting_rush_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  goals_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  obs_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  alert_tiers TEXT NOT NULL DEFAULT '[]',
  profanity_filter_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  blocked_words TEXT NOT NULL DEFAULT '',
  alert_moderation_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  allow_external_gifs BOOLEAN NOT NULL DEFAULT TRUE,
  block_links_in_messages BOOLEAN NOT NULL DEFAULT TRUE,
  opening_khinkali_month INTEGER NOT NULL DEFAULT 0,
  opening_income_month_gel INTEGER NOT NULL DEFAULT 0,
  opening_balance_gel INTEGER NOT NULL DEFAULT 0,
  opening_total_received_gel INTEGER NOT NULL DEFAULT 0,
  opening_weekly_khinkali INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_creators_slug ON creators(slug);

CREATE TABLE IF NOT EXISTS supports (
  id UUID PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  supporter_name TEXT NOT NULL,
  khinkali_count INTEGER NOT NULL CHECK (khinkali_count >= 1),
  unit_price_gel INTEGER NOT NULL CHECK (unit_price_gel >= 1),
  amount_gel INTEGER NOT NULL CHECK (amount_gel >= 1),
  message TEXT NOT NULL DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  provider_tx_id TEXT UNIQUE,
  tier_label TEXT NOT NULL DEFAULT '',
  gif_url TEXT NOT NULL DEFAULT '',
  alert_status TEXT NOT NULL DEFAULT 'sent' CHECK (alert_status IN ('sent', 'pending', 'approved', 'rejected')),
  youtube_video_id TEXT NOT NULL DEFAULT '',
  youtube_url TEXT NOT NULL DEFAULT '',
  youtube_start_seconds INTEGER NOT NULL DEFAULT 0,
  is_club_member BOOLEAN NOT NULL DEFAULT FALSE,
  creator_reply TEXT NOT NULL DEFAULT '',
  replied_at TIMESTAMPTZ,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  supporter_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  receipt_code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_supports_creator_status ON supports(creator_id, payment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_supports_paid_at ON supports(creator_id, paid_at DESC) WHERE payment_status = 'paid';

CREATE TABLE IF NOT EXISTS payouts (
  id UUID PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  amount_gel INTEGER NOT NULL CHECK (amount_gel >= 1),
  account_label TEXT NOT NULL,
  iban_snapshot TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_payouts_creator_status ON payouts(creator_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON payouts(status, created_at DESC);

CREATE TABLE IF NOT EXISTS platform_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  commission_percent NUMERIC(5,2) NOT NULL DEFAULT 5.00 CHECK (commission_percent >= 0 AND commission_percent <= 50),
  min_payout_gel INTEGER NOT NULL DEFAULT 20 CHECK (min_payout_gel >= 1),
  default_khinkali_price INTEGER NOT NULL DEFAULT 1 CHECK (default_khinkali_price >= 1),
  support_email TEXT NOT NULL DEFAULT 'datiglonti@gmail.com',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_queue (
  id UUID PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  support_id UUID REFERENCES supports(id) ON DELETE SET NULL,
  supporter_name TEXT NOT NULL,
  amount_gel INTEGER NOT NULL CHECK (amount_gel >= 1),
  youtube_video_id TEXT NOT NULL,
  youtube_url TEXT NOT NULL,
  start_seconds INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 30,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'playing', 'played', 'skipped')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_queue_creator_status ON media_queue(creator_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS memberships (
  id UUID PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  member_name TEXT NOT NULL,
  member_email TEXT NOT NULL,
  tier_id TEXT NOT NULL,
  tier_title TEXT NOT NULL,
  monthly_gel INTEGER NOT NULL CHECK (monthly_gel >= 1),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_memberships_creator_status ON memberships(creator_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS password_resets (
  token TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id);

CREATE TABLE IF NOT EXISTS greetings (
  id UUID PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  occasion TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_contact TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  is_rush BOOLEAN NOT NULL DEFAULT FALSE,
  amount_gel INTEGER NOT NULL CHECK (amount_gel >= 1),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'confirmed', 'disputed', 'rejected')),
  video_url TEXT NOT NULL DEFAULT '',
  creator_note TEXT NOT NULL DEFAULT '',
  reject_reason TEXT NOT NULL DEFAULT '',
  dispute_reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  delivered_at TIMESTAMPTZ,
  auto_confirm_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_greetings_creator_status ON greetings(creator_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_greetings_code ON greetings(code);

CREATE TABLE IF NOT EXISTS goals (
  id UUID PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  target_amount INTEGER NOT NULL CHECK (target_amount >= 1),
  unit TEXT NOT NULL DEFAULT 'ხინკალი',
  theme TEXT NOT NULL DEFAULT 'classic' CHECK (theme IN ('classic', 'dark', 'gold', 'minimal')),
  starting_amount INTEGER NOT NULL DEFAULT 0 CHECK (starting_amount >= 0),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goals_creator_active ON goals(creator_id, is_active, is_primary DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL CHECK (count >= 1),
  reset_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON rate_limits(reset_at);
