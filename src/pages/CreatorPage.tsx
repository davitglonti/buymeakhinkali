import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { NotFoundPage } from './NotFoundPage';
import { Button, LinkButton } from '../components/Button';
import { CheckoutModal } from '../components/CheckoutModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { TopDonorsCard } from '../components/TopDonorsCard';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SupraIllustration } from '../components/SupraIllustration';
import { GoalWidgetCard } from '../components/GoalWidgetCard';
import { GifPicker } from '../components/creator/GifPicker';
import {
  BRAND_EMOJIS,
  BrandEmoji,
  matchBrandEmojiForLabel,
  renderMessageWithEmojis,
} from '../utils/brandEmojis';
import {
  findSupraDish,
  SUPRA_BY_ID,
  SUPRA_CATEGORIES,
  SUPRA_DISHES,
  type SupraCategory,
  type SupraDishId,
} from '../data/supraCatalog';
import { extractYouTubeId, getYouTubeThumb } from '../utils/youtube';
import { applyClubDiscount, CLUB_TIER_META, getClubTierLevel, type ClubTierLevel } from '../utils/clubTier';
import { getMessageMaxLength } from '../utils/alertTiming';
import { useApp } from '../context/AppContext';
import {
  api,
  ApiError,
  type ApiCreator,
  type ApiGoal,
  type ApiPublicMember,
  type ApiSupporter,
  type ApiTopDonor,
} from '../lib/api';

const PRESET_AMOUNTS = [1, 3, 5] as const;

const GREETING_OCCASIONS = [
  '🎂 დაბადების დღე',
  '💍 ქორწილი',
  '🥂 სადღეგრძელო',
  '🎓 წარმატება',
  '😂 ხუმრობა',
  '✨ სხვა',
] as const;

const EMPTY_CREATOR: ApiCreator = {
  id: '',
  slug: '',
  name: '',
  shortName: '',
  initial: '',
  tagline: '',
  shortTagline: '',
  about: '',
  avatarUrl: null,
  khinkaliPrice: 1,
  weeklyGoal: 0,
  weeklyCurrent: 0,
  goalTitle: '',
  goalUnit: 'ხინკალი',
  verified: false,
  customTiers: [],
  rewardTitle: '',
  rewardMinKhinkali: 3,
  hasReward: false,
  mediaShareEnabled: false,
  mediaMinGel: 5,
  mediaMaxSeconds: 30,
  mediaAutoApprove: false,
  membershipEnabled: false,
  membershipTiers: [],
  greetingEnabled: false,
  greetingPriceGel: 50,
  greetingTurnaroundDays: 3,
  greetingRushEnabled: false,
  accountHolder: '',
  iban: '',
  socialInstagram: '',
  socialYoutube: '',
  socialTiktok: '',
};

export function CreatorPage() {
  const { slug: routeSlug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const initialDishParam = searchParams.get('dish') as SupraDishId | null;
  const hasValidInitialDish = Boolean(initialDishParam && initialDishParam in SUPRA_BY_ID);
  const initialTabParam = searchParams.get('tab');
  const initialModeParam = searchParams.get('mode');

  const slug = routeSlug || '';
  const { user, dashboard, logout, setLastSupport, refreshFeaturedCreator } = useApp();
  const navigate = useNavigate();

  const [creator, setCreator] = useState<ApiCreator>(EMPTY_CREATOR);
  const [loadingCreator, setLoadingCreator] = useState(true);
  const [creatorGoals, setCreatorGoals] = useState<ApiGoal[]>([]);
  const [supporters, setSupporters] = useState<ApiSupporter[]>([]);
  const [topDonors, setTopDonors] = useState<ApiTopDonor[]>([]);
  const [members, setMembers] = useState<ApiPublicMember[]>([]);
  const [myClubTier, setMyClubTier] = useState<{
    membershipId?: string;
    tierId?: string;
    level: ClubTierLevel;
    tierTitle: string;
    monthlyGel: number;
    greetingDiscountPct: number;
    qeifiPriority: number;
  } | null>(null);
  const [cancelMembershipOpen, setCancelMembershipOpen] = useState(false);
  const [cancellingMembership, setCancellingMembership] = useState(false);
  const [activeTamada, setActiveTamada] = useState<{
    id: string;
    name: string;
    amountGel: number;
    message: string;
    tierLabel: string;
    createdAt: string;
  } | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [supportMode, setSupportMode] = useState<'once' | 'qeifi' | 'greeting' | 'club'>(
    initialModeParam === 'club'
      ? 'club'
      : initialTabParam === 'sadghegrdzelo'
        ? 'greeting'
        : 'once'
  );
  const [selectedDishId, setSelectedDishId] = useState<SupraDishId>(
    hasValidInitialDish && initialDishParam ? initialDishParam : 'mtsvadi'
  );
  const [supraCategory, setSupraCategory] = useState<'all' | SupraCategory>('all');
  const [dishQty, setDishQty] = useState<number>(1);
  const [dishQtyInput, setDishQtyInput] = useState<string>('1');
  const [qeifiTier, setQeifiTier] = useState<1 | 2 | 4 | 'custom'>(1);
  const [qeifiCustomGel, setQeifiCustomGel] = useState<string>('25');
  const [greetingOccasion, setGreetingOccasion] = useState<string>(GREETING_OCCASIONS[0]);
  const [greetingRecipient, setGreetingRecipient] = useState('');
  const [greetingContact, setGreetingContact] = useState('');
  const [greetingRush, setGreetingRush] = useState(false);
  const [selectedClubTierId, setSelectedClubTierId] = useState<string>('club-15');

  const [selectedPreset, setSelectedPreset] = useState<
    number | 'custom' | 'supra' | 'customTier'
  >(hasValidInitialDish ? 'supra' : 3);
  const [selectedCustomTierId, setSelectedCustomTierId] = useState<string | null>(null);
  const [customCount, setCustomCount] = useState<string>('10');
  const [name, setName] = useState('');
  const [sendAnonymous, setSendAnonymous] = useState(false);
  const [message, setMessage] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [gifPickerOpen, setGifPickerOpen] = useState(false);
  const [selectedGif, setSelectedGif] = useState('');
  const [customGifUrl, setCustomGifUrl] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [submitVisible, setSubmitVisible] = useState(true);

  useEffect(() => {
    const clubBlocked =
      supportMode === 'club' &&
      (!user ||
        Boolean(
          myClubTier &&
            !(creator.membershipTiers || []).some((t) => t.monthlyGel > myClubTier.monthlyGel)
        ));
    if (notFound || loadingCreator || clubBlocked) {
      setSubmitVisible(true);
      return;
    }
    const target = document.querySelector('[data-support-cta]');
    if (!target || typeof IntersectionObserver === 'undefined') {
      setSubmitVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setSubmitVisible(entry.isIntersecting);
      },
      { threshold: 0.25 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [supportMode, loadingCreator, notFound, user, myClubTier, creator.membershipTiers, creator.slug]);

  useEffect(() => {
    if (!slug) {
      setNotFound(true);
      setLoadingCreator(false);
      return;
    }
    let active = true;
    setNotFound(false);
    setLoadingCreator(true);
    api
      .getCreatorBySlug(slug)
      .then((res) => {
        if (!active) return;
        setCreator(res.creator);
        setCreatorGoals(res.goals ?? []);
        setSupporters(res.supporters);
        setTopDonors(res.topDonors ?? []);
        setMembers(res.members ?? []);
        setMyClubTier(res.myClubTier ?? null);
        setActiveTamada(res.activeTamada ?? null);
        if (res.creator.membershipTiers?.length) {
          setSelectedClubTierId(
            res.creator.membershipTiers[1]?.id || res.creator.membershipTiers[0].id
          );
        }
        document.title = `${res.creator.name} — BuyMeAKhinkali`;
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoadingCreator(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const selectedDish = SUPRA_BY_ID[selectedDishId] ?? SUPRA_DISHES[0];
  const mediaMinGel = Math.max(1, creator.mediaMinGel ?? 25);
  const mediaBaseSeconds = creator.mediaMaxSeconds ?? 30;
  const qeifiGel =
    qeifiTier === 'custom'
      ? Math.max(mediaMinGel, parseInt(qeifiCustomGel, 10) || mediaMinGel)
      : mediaMinGel * qeifiTier;
  const qeifiMultiplier = qeifiGel >= mediaMinGel * 4 ? 4 : qeifiGel >= mediaMinGel * 2 ? 2 : 1;
  const qeifiDurationSec = Math.min(300, mediaBaseSeconds * qeifiMultiplier);

  const selectedCustomTier =
    creator.customTiers?.find((t) => t.id === selectedCustomTierId) ?? null;

  const count =
    supportMode === 'qeifi'
      ? Math.max(1, Math.ceil(qeifiGel / creator.khinkaliPrice))
      : selectedPreset === 'customTier' && selectedCustomTier
        ? selectedCustomTier.khinkaliCount
        : selectedPreset === 'supra'
          ? selectedDish.defaultKhinkali * dishQty
          : selectedPreset === 'custom'
            ? Math.max(1, parseInt(customCount, 10) || 1)
            : typeof selectedPreset === 'number'
              ? selectedPreset
              : 3;
  const activeTierLabel =
    supportMode === 'qeifi'
      ? `🎉 ქეიფი · ${qeifiDurationSec} წმ`
      : selectedPreset === 'customTier' && selectedCustomTier
        ? selectedCustomTier.title
        : selectedPreset === 'supra'
          ? dishQty > 1
            ? `${dishQty}× ${selectedDish.name}`
            : selectedDish.name
          : '';
  const total = count * creator.khinkaliPrice;
  const hasGoal = creator.goalsEnabled !== false && creator.weeklyGoal > 0;

  const ytId = extractYouTubeId(youtubeUrl);

  const allClubTiers = creator.membershipTiers || [];
  const availableClubTiers = myClubTier
    ? allClubTiers.filter((t) => t.monthlyGel > myClubTier.monthlyGel)
    : allClubTiers;
  const canPurchaseClub = Boolean(user && (!myClubTier || availableClubTiers.length > 0));
  const activeClubTier =
    availableClubTiers.find((t) => t.id === selectedClubTierId) ||
    availableClubTiers[0] ||
    null;

  const greetingBasePrice = Math.max(5, creator.greetingPriceGel ?? 50);
  const greetingRushPrice = Math.round(greetingBasePrice * 1.5);
  const greetingRawGel =
    greetingRush && creator.greetingRushEnabled ? greetingRushPrice : greetingBasePrice;
  const greetingDiscountPct = myClubTier?.greetingDiscountPct ?? 0;
  const greetingFinalGel = applyClubDiscount(greetingRawGel, myClubTier?.level ?? null);
  const greetingTurnaround =
    greetingRush && creator.greetingRushEnabled ? 1 : creator.greetingTurnaroundDays ?? 3;

  const checkoutTotal =
    supportMode === 'club' && activeClubTier
      ? activeClubTier.monthlyGel
      : supportMode === 'greeting'
        ? greetingFinalGel
        : total;
  const checkoutKhinkaliCount =
    supportMode === 'club' && activeClubTier
      ? Math.max(1, Math.round(activeClubTier.monthlyGel / creator.khinkaliPrice))
      : supportMode === 'greeting'
        ? Math.max(1, Math.round(greetingFinalGel / creator.khinkaliPrice))
        : count;

  const handleOpenCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (supportMode === 'greeting') {
      if (greetingRecipient.trim().length < 2) {
        setError('მიუთითე ვისთვისაა სადღეგრძელო (მაგ. ჩემს დას, ნინოს)');
        return;
      }
      if (name.trim().length < 2) {
        setError('მიუთითე შენი სახელი („ვისგანაა“)');
        return;
      }
      if (greetingContact.trim().length < 3) {
        setError('მიუთითე ელფოსტა ან Telegram / ტელეფონი ვიდეოს მისაღებად');
        return;
      }
      if (message.trim().length < 5) {
        setError('დაწერე მოკლე ინსტრუქცია (რა უნდა ახსენოს ავტორმა, მინ. 5 სიმბოლო)');
        return;
      }
      setError(null);
      setCheckoutOpen(true);
      return;
    }
    if (supportMode === 'club') {
      if (!user) {
        const nextUrl = encodeURIComponent(`/${creator.slug || slug}?mode=club`);
        navigate(`/auth?mode=login&next=${nextUrl}`);
        return;
      }
      setError(null);
      setCheckoutOpen(true);
      return;
    }

    if (supportMode === 'qeifi') {
      if (!youtubeUrl.trim() || !ytId) {
        setError('ქეიფისთვის მიუთითეთ სწორი YouTube ბმული (youtube.com ან youtu.be)');
        return;
      }
      if (total < mediaMinGel) {
        setError(`ქეიფის მინიმალური თანხაა ${mediaMinGel} ₾`);
        return;
      }
    }
    setError(null);
    setCheckoutOpen(true);
  };

  const handleConfirmPayment = async (outcome: 'paid' | 'failed') => {
    setSubmitting(true);
    setError(null);
    try {
      if (supportMode === 'greeting') {
        if (outcome === 'failed') {
          setCheckoutOpen(false);
          navigate('/payment-failed');
          return;
        }
        const order = await api.orderGreeting(creator.slug, {
          occasion: greetingOccasion,
          recipientName: greetingRecipient.trim(),
          buyerName: name.trim(),
          buyerContact: greetingContact.trim(),
          instructions: message.trim(),
          isRush: greetingRush && creator.greetingRushEnabled,
        });
        setCheckoutOpen(false);
        setLastSupport({
          name: order.buyerName,
          count: Math.max(1, Math.round(order.amountGel / creator.khinkaliPrice)),
          total: order.amountGel,
          tierLabel: order.isRush
            ? `🥂 სადღეგრძელო ⚡ 24სთ · ${order.occasion}`
            : `🥂 სადღეგრძელო · ${order.occasion}`,
          creatorName: order.creatorName,
          creatorShortName: order.creatorShortName,
          creatorSlug: order.creatorSlug,
          giftPath: order.giftPath,
          greetingRecipient: order.recipientName,
          greetingTurnaroundDays: order.turnaroundDays,
        });
        navigate('/thank-you');
        return;
      }

      if (supportMode === 'club' && activeClubTier) {
        if (outcome === 'failed') {
          setCheckoutOpen(false);
          navigate('/payment-failed');
          return;
        }
        const sub = await api.subscribeMembership(creator.slug, {
          tierId: activeClubTier.id,
          memberName: user ? '' : name.trim(),
          memberEmail: '',
          message: message.trim(),
        });
        setCheckoutOpen(false);
        setLastSupport({
          name: (user ? user.slug || user.email.split('@')[0] : name.trim()) || 'მეგობარო',
          count: sub.khinkaliEquivalent,
          total: sub.monthlyGel,
          tierLabel: sub.tierLabel,
          creatorName: creator.name,
          creatorShortName: creator.shortName,
          creatorSlug: creator.slug,
          unlockedReward: sub.unlockedReward ?? null,
        });
        refreshFeaturedCreator();
        navigate(sub.receiptCode ? `/thank-you/${sub.receiptCode}` : '/thank-you');
        return;
      }

      const effectiveGif =
        customGifUrl.trim() && /^https?:\/\//i.test(customGifUrl.trim())
          ? customGifUrl.trim()
          : selectedGif || undefined;

      const checkout = await api.createCheckout(creator.slug, {
        khinkaliCount: count,
        supporterName: sendAnonymous ? '' : name,
        message,
        tierLabel: activeTierLabel,
        youtubeUrl: supportMode === 'qeifi' ? youtubeUrl.trim() || undefined : undefined,
        gifUrl: effectiveGif,
        simulateOutcome: outcome,
        isAnonymous: sendAnonymous,
      });

      const webhookRes = await api.deliverSandboxWebhook(
        checkout.sandboxWebhook.payload,
        checkout.sandboxWebhook.signature
      );

      setCheckoutOpen(false);

      if (outcome === 'failed') {
        navigate('/payment-failed');
        return;
      }

      const receiptCode = webhookRes.support?.receiptCode || checkout.receiptCode;

      setLastSupport({
        name: checkout.supporterName === 'ანონიმური' ? 'მეგობარო' : checkout.supporterName,
        count: checkout.khinkaliCount,
        total: checkout.amountGel,
        tierLabel: activeTierLabel || undefined,
        message: message.trim() || undefined,
        creatorName: creator.name,
        creatorShortName: creator.shortName,
        creatorSlug: creator.slug,
        unlockedReward: webhookRes.unlockedReward ?? null,
      });

      refreshFeaturedCreator();
      navigate(receiptCode ? `/thank-you/${receiptCode}` : '/thank-you');
    } catch (err) {
      setCheckoutOpen(false);
      setError(err instanceof Error ? err.message : 'გადახდა ვერ შესრულდა');
      navigate('/payment-failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelMembership = async () => {
    if (!myClubTier?.membershipId) return;
    setCancellingMembership(true);
    setError(null);
    try {
      await api.cancelMembership(myClubTier.membershipId);
      setMyClubTier(null);
      setCancelMembershipOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'გამოწერის გაუქმება ვერ მოხერხდა');
      setCancelMembershipOpen(false);
    } finally {
      setCancellingMembership(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Ignore clipboard error
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const socialLinks = [
    { label: 'Instagram', url: creator.socialInstagram },
    { label: 'YouTube', url: creator.socialYoutube },
    { label: 'TikTok', url: creator.socialTiktok },
  ].filter((s) => s.url.trim().length > 0);

  if (notFound) {
    return (
      <NotFoundPage
        description={`გვერდი buymeakhinkali.ge/${slug} ვერ მოიძებნა. ხინკალს გზა აერია.`}
      />
    );
  }

  if (loadingCreator && !creator.slug) {
    return (
      <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col items-center justify-center gap-[20px] px-[20px]">
        <Logo size="lg" />
        <div className="w-full max-w-[480px] bg-white border border-[#e6d3b8] rounded-[24px] p-[32px] flex flex-col gap-[14px]">
          <div className="flex items-center gap-[14px]">
            <div className="size-[64px] rounded-full bg-[#fbe9cf] animate-pulse shrink-0" />
            <div className="flex-1 flex flex-col gap-[8px]">
              <div className="h-[18px] w-[60%] rounded-[8px] bg-[#fbe9cf] animate-pulse" />
              <div className="h-[13px] w-[40%] rounded-[8px] bg-[#fbe9cf]/70 animate-pulse" />
            </div>
          </div>
          <div className="h-[14px] w-full rounded-[8px] bg-[#fbe9cf]/70 animate-pulse" />
          <div className="h-[14px] w-[85%] rounded-[8px] bg-[#fbe9cf]/70 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col">
      <PublicHeader />

      {/* Body */}
      <div className="w-full max-w-[1440px] mx-auto flex flex-col lg:flex-row items-stretch lg:items-start gap-[20px] lg:gap-[48px] px-[20px] md:px-[48px] lg:px-[120px] py-[16px] lg:py-[40px]">
        {/* Mobile Hero Profile Header */}
        <div className="flex lg:hidden flex-col items-center gap-[8px] w-full pt-[4px]">
          {creator.avatarUrl ? (
            <img
              src={creator.avatarUrl}
              alt={creator.name}
              className="size-[88px] rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="size-[88px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0">
              <span className="font-bold text-white text-[36.96px] leading-none">
                {creator.initial}
              </span>
            </div>
          )}
          <h1 className="m-0 font-extrabold text-[#2b1b14] text-[26px] leading-tight text-center max-w-full px-[8px]">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap max-w-full">
              <span className="truncate">{creator.name}</span>
              {creator.verified && <VerifiedBadge size="md" />}
            </span>
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[15px] leading-normal text-center">
            {creator.tagline}
          </p>
        </div>

        {/* Left column (Desktop profile + about + goal + supporters) */}
        <div className="flex-1 flex flex-col gap-[20px] lg:gap-[28px] min-w-0 order-2 lg:order-1">
          {/* Desktop Profile Header */}
          <div className="hidden lg:flex items-center justify-between gap-[20px]">
            <div className="flex items-center gap-[24px] min-w-0">
              {creator.avatarUrl ? (
                <img
                  src={creator.avatarUrl}
                  alt={creator.name}
                  className="size-[112px] rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="size-[112px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0">
                  <span className="font-bold text-white text-[47.04px] leading-none">
                    {creator.initial}
                  </span>
                </div>
              )}
              <div className="flex flex-col gap-[6px] min-w-0">
                <h1 className="m-0 font-extrabold text-[#2b1b14] text-[36px] leading-tight">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap max-w-full">
                    <span className="truncate">{creator.name}</span>
                    {creator.verified && <VerifiedBadge size="lg" />}
                  </span>
                </h1>
                <p className="m-0 font-normal text-[#7a675b] text-[18px] leading-normal">
                  {creator.tagline}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="rounded-[999px] border border-[#d9c3a5] bg-white px-[18px] py-[10px] text-[14px] font-bold text-[#2b1b14] hover:bg-[#fffdf9] shrink-0"
            >
              {copiedLink ? 'ბმული დაკოპირდა' : 'გააზიარე'}
            </button>
          </div>

          {/* About + Weekly Goal Card (visible on mobile & desktop) */}
          <div className="flex bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] md:px-[32px] md:py-[28px] flex-col gap-[16px] items-start w-full">
            <div className="flex flex-col gap-[8px] w-full">
              <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] md:text-[20px] leading-normal">
                ჩემს შესახებ
              </h2>
              <p className="m-0 font-normal text-[#7a675b] text-[15px] md:text-[17px] leading-[26px] md:leading-[28px]">
                {creator.about}
              </p>
            </div>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-[8px]">
                {socialLinks
                  .map((s) => {
                    const raw = s.url.trim();
                    const href = /^https?:\/\//i.test(raw)
                      ? raw
                      : /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(raw)
                        ? `https://${raw}`
                        : null;
                    return href ? { label: s.label, href } : null;
                  })
                  .filter((x): x is { label: string; href: string } => Boolean(x))
                  .map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="rounded-[999px] bg-[#fffdf9] border border-[#e6d3b8] px-[14px] py-[6px] text-[13px] font-bold text-[#2b1b14] hover:border-[#c8312b] hover:text-[#c8312b] no-underline transition-colors"
                    >
                      {s.label} ↗
                    </a>
                  ))}
              </div>
            )}

            {creatorGoals.length > 0 ? (
              <div className="w-full pt-[4px] flex flex-col gap-[10px]">
                {creatorGoals.map((g) => (
                  <GoalWidgetCard
                    key={g.id}
                    title={g.title}
                    description={g.description}
                    currentAmount={g.currentAmount}
                    targetAmount={g.targetAmount}
                    unit={g.unit}
                    theme={g.theme}
                    compact
                    showPercent
                  />
                ))}
              </div>
            ) : (
              hasGoal && (
                <div className="w-full pt-[4px]">
                  <GoalWidgetCard
                    title={creator.goalTitle || 'ამ კვირის მიზანი'}
                    currentAmount={
                      creator.goalUnit === '₾'
                        ? creator.weeklyCurrent * creator.khinkaliPrice
                        : creator.weeklyCurrent
                    }
                    targetAmount={
                      creator.goalUnit === '₾'
                        ? creator.weeklyGoal * creator.khinkaliPrice
                        : creator.weeklyGoal
                    }
                    unit={creator.goalUnit || 'ხინკალი'}
                    theme="classic"
                    compact
                    showPercent
                  />
                </div>
              )
            )}
          </div>

          {/* Pinned Stream Tamada (VIP) */}
          {activeTamada && (
            <div className="relative overflow-hidden w-full rounded-[24px] p-[20px] md:px-[28px] md:py-[22px] bg-gradient-to-r from-[#fffaf0] via-[#fff2d6] to-[#fde8b6] border-2 border-[#d49617] shadow-[0_12px_32px_rgba(212,150,23,0.2)] flex flex-col sm:flex-row sm:items-center gap-[16px]">
              <div className="size-[68px] rounded-[18px] bg-white/90 border border-[#d49617]/50 flex items-center justify-center shrink-0">
                <SupraIllustration id="tamada" size={58} />
              </div>
              <div className="flex flex-col gap-[4px] min-w-0 flex-1">
                <div className="flex items-center gap-[8px] flex-wrap">
                  <span className="inline-flex items-center rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[10px] py-[2px] text-[11px] font-black tracking-wide">
                    👑 სტრიმის თამადა
                  </span>
                  <span className="text-[12px] font-black text-[#b57909]">
                    {activeTamada.amountGel} ₾
                  </span>
                </div>
                <p className="m-0 font-black text-[#2b1b14] text-[18px] leading-snug truncate">
                  {activeTamada.name}
                </p>
                {activeTamada.message && (
                  <p className="m-0 text-[14px] font-semibold text-[#5b3d18] leading-snug">
                    „{renderMessageWithEmojis(activeTamada.message, 20)}“
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Top Donors Leaderboard */}
          <TopDonorsCard donors={topDonors} limit={5} />

          {/* Khinkali Club Active Members */}
          {members.length > 0 && (
            <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] md:px-[32px] md:py-[24px] flex flex-col gap-[14px] w-full">
              <div className="flex items-center justify-between">
                <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] md:text-[20px]">
                  👑 ხინკლის კლუბის წევრები ({members.length})
                </h2>
              </div>
              <div className="flex flex-wrap gap-[8px]">
                {members.map((m) => {
                  const level =
                    getClubTierLevel({
                      tierId: m.tierId,
                      tierTitle: m.tierTitle,
                      monthlyGel: m.monthlyGel,
                      isClubMember: true,
                    }) || 'bronze';
                  const meta = CLUB_TIER_META[level];
                  return (
                    <span
                      key={m.id}
                      className={`inline-flex items-center gap-[6px] rounded-[999px] px-[14px] py-[6px] text-[13px] font-bold ${meta.badgeClass}`}
                    >
                      <span>{meta.badge}</span>
                      <span>·</span>
                      <span className="text-[#2b1b14]">{m.name}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Supporters Card */}
          <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] md:px-[32px] md:py-[28px] flex flex-col gap-[16px] items-start w-full">
            <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] md:text-[20px] leading-normal">
              ბოლო მხარდამჭერები
            </h2>
            <div className="flex flex-col gap-[16px] w-full">
              {supporters.slice(0, 5).map((s, idx) => {
                const clubLevel = s.isClubMember
                  ? getClubTierLevel({
                      tierLabel: s.tierLabel,
                      monthlyGel: s.amountGel,
                      isClubMember: true,
                    }) || 'bronze'
                  : null;
                const clubMeta = clubLevel ? CLUB_TIER_META[clubLevel] : null;
                return (
                <div key={s.id} className="flex flex-col gap-[16px] w-full">
                  {idx > 0 && <div className="hidden md:block bg-[#e6d3b8] h-px w-full" />}
                  <div className="flex items-center gap-[12px] md:gap-[14px] w-full">
                    <div
                      className={`size-[40px] md:size-[44px] rounded-full bg-[#3f7d4e] flex items-center justify-center shrink-0 ${
                        clubMeta ? clubMeta.avatarRingClass : ''
                      }`}
                    >
                      <span className="font-bold text-white text-[16.8px] md:text-[18.48px] leading-none">
                        {s.name[0]}
                      </span>
                    </div>
                    <div className="flex flex-col gap-[2px] min-w-0 flex-1">
                      <p className="m-0 font-bold text-[#2b1b14] text-[15px] md:text-[16px] leading-normal flex items-center gap-[8px] flex-wrap">
                        <span>
                          {s.name} · {s.tierLabel ? s.tierLabel : `${s.count} ხინკალი`}
                        </span>
                        {clubMeta && (
                          <span
                            className={`inline-flex items-center gap-[4px] rounded-[999px] px-[8px] py-[2px] text-[11px] font-black ${clubMeta.badgeClass}`}
                          >
                            {clubMeta.badge}
                          </span>
                        )}
                      </p>
                      <p className="m-0 font-normal text-[#7a675b] text-[14px] md:text-[15px] leading-normal">
                        {renderMessageWithEmojis(s.message, 22)}
                      </p>
                      {s.creatorReply && (
                        <div className="mt-[8px] rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[8px] text-[14px] text-[#2b1b14]">
                          <strong className="text-[#c8312b]">{creator.shortName}:</strong>{' '}
                          {s.creatorReply}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
              {supporters.length === 0 && (
                <p className="m-0 text-[#7a675b] text-[15px]">
                  იყავი პირველი, ვინც {creator.shortName}ს ხინკალს გაუგზავნის!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Support card */}
        <form
          id="support-card"
          onSubmit={handleOpenCheckout}
          className="w-full lg:w-[460px] bg-white border border-[#e6d3b8] rounded-[24px] lg:rounded-[24px] p-[20px] lg:p-[32px] flex flex-col gap-[16px] lg:gap-[20px] shrink-0 order-1 lg:order-2 scroll-mt-[20px]"
        >
          <h2 className="m-0 font-extrabold text-[#2b1b14] text-[22px] lg:text-[26px] leading-normal">
            {supportMode === 'club'
              ? `${creator.shortName}ს ხინკლის კლუბი`
              : supportMode === 'greeting'
                ? `შეუკვეთე ${creator.shortName}ს სადღეგრძელო`
                : supportMode === 'qeifi'
                  ? `გაუშვი ქეიფი ${creator.shortName}ს სტრიმზე`
                  : selectedPreset === 'supra' || selectedPreset === 'customTier'
                    ? `დაუკვეთე ${creator.shortName}ს სუფრა`
                    : `დაუკვეთე ${creator.shortName}ს ხინკალი`}
          </h2>

          {/* Khinkali (+ Supra) vs Qeifi (Video) vs Sadghegrdzelo (Greeting) vs Monthly Club toggle */}
          {(() => {
            const tabCount =
              1 +
              (creator.greetingEnabled ? 1 : 0) +
              (creator.mediaShareEnabled ? 1 : 0) +
              (creator.membershipEnabled && (creator.membershipTiers?.length ?? 0) > 0 ? 1 : 0);
            const gridCls =
              tabCount === 1
                ? 'grid grid-cols-1'
                : tabCount === 3
                  ? 'grid grid-cols-3'
                  : 'grid grid-cols-2 sm:flex';
            return (
          <div className={`${gridCls} gap-[4px] bg-[#fff6e9] border border-[#e6d3b8] rounded-[18px] sm:rounded-[999px] p-[4px] w-full`}>
            <button
              type="button"
              onClick={() => {
                setSupportMode('once');
                setError(null);
              }}
              className={`flex-1 rounded-[999px] py-[8px] px-[6px] text-[12px] font-bold whitespace-nowrap transition-colors inline-flex items-center justify-center gap-[5px] ${
                supportMode === 'once'
                  ? 'bg-[#c8312b] text-white'
                  : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
              }`}
            >
              <BrandEmoji id="khinkali" size={18} />
              <span>ხინკალი</span>
            </button>
            {creator.greetingEnabled && (
              <button
                type="button"
                onClick={() => {
                  setSupportMode('greeting');
                  setError(null);
                }}
                className={`flex-1 rounded-[999px] py-[8px] px-[6px] text-[12px] font-bold whitespace-nowrap transition-colors inline-flex items-center justify-center gap-[5px] ${
                  supportMode === 'greeting'
                    ? 'bg-[#c8312b] text-white'
                    : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
                }`}
              >
                <BrandEmoji id="gaumarjos" size={18} />
                <span>სადღეგრძელო</span>
              </button>
            )}
            {creator.mediaShareEnabled && (
              <button
                type="button"
                onClick={() => {
                  setSupportMode('qeifi');
                  setQeifiCustomGel(String(mediaMinGel));
                  setError(null);
                }}
                className={`flex-1 rounded-[999px] py-[8px] px-[6px] text-[12px] font-bold whitespace-nowrap transition-colors inline-flex items-center justify-center gap-[5px] ${
                  supportMode === 'qeifi'
                    ? 'bg-[#c8312b] text-white'
                    : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
                }`}
              >
                <BrandEmoji id="supra" size={18} />
                <span>ქეიფი</span>
              </button>
            )}
            {creator.membershipEnabled && (creator.membershipTiers?.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSupportMode('club');
                  setError(null);
                }}
                className={`flex-1 rounded-[999px] py-[8px] px-[6px] text-[12px] font-bold whitespace-nowrap transition-colors inline-flex items-center justify-center gap-[5px] ${
                  supportMode === 'club'
                    ? 'bg-[#c8312b] text-white'
                    : 'bg-transparent text-[#2b1b14] hover:bg-[#fbe9cf]'
                }`}
              >
                <BrandEmoji id="tamada" size={18} />
                <span>კლუბი</span>
              </button>
            )}
          </div>
            );
          })()}

          {supportMode === 'greeting' ? (
            <>
              <div className="rounded-[18px] bg-[#fff6e9] border border-[#e6d3b8] px-[14px] py-[12px] flex items-start gap-[10px]">
                <span className="text-[22px] leading-none shrink-0">🥂</span>
                <div className="flex flex-col gap-[2px]">
                  <span className="font-extrabold text-[#2b1b14] text-[14px]">
                    პერსონალური ვიდეო-სადღეგრძელო
                  </span>
                  <span className="text-[12px] text-[#7a675b] leading-[18px]">
                    {creator.shortName} ჩაწერს პერსონალურ ვიდეო-მილოცვას და მიიღებ გასაზიარებელ სასაჩუქრე ბმულს ({greetingTurnaround} დღეში).
                  </span>
                </div>
              </div>

              {/* Occasion chips */}
              <div className="flex flex-col gap-[8px] w-full">
                <span className="font-bold text-[#2b1b14] text-[14px]">მიზეზი</span>
                <div className="flex flex-wrap gap-[6px]">
                  {GREETING_OCCASIONS.map((occ) => {
                    const active = greetingOccasion === occ;
                    return (
                      <button
                        key={occ}
                        type="button"
                        onClick={() => setGreetingOccasion(occ)}
                        className={`rounded-[999px] px-[12px] py-[7px] text-[12px] font-bold transition-colors ${
                          active
                            ? 'bg-[#fdecea] border-2 border-[#c8312b] text-[#c8312b]'
                            : 'bg-[#fffdf9] border border-[#e6d3b8] text-[#2b1b14] hover:border-[#d9c3a5]'
                        }`}
                      >
                        {occ}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Speed option: Standard vs Rush 24h */}
              <div className="grid grid-cols-2 gap-[8px] w-full">
                <button
                  type="button"
                  onClick={() => setGreetingRush(false)}
                  className={`flex flex-col items-start gap-[2px] p-[12px] rounded-[12px] text-left transition-colors ${
                    !greetingRush
                      ? 'bg-[#fdecea] border-2 border-[#c8312b]'
                      : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
                  }`}
                >
                  <span className="text-[12px] font-bold text-[#7a675b]">
                    სტანდარტული ({creator.greetingTurnaroundDays} დღე)
                  </span>
                  <span className="font-black text-[18px] text-[#2b1b14]">
                    {greetingBasePrice} ₾
                  </span>
                </button>
                {creator.greetingRushEnabled && (
                  <button
                    type="button"
                    onClick={() => setGreetingRush(true)}
                    className={`flex flex-col items-start gap-[2px] p-[12px] rounded-[12px] text-left transition-colors ${
                      greetingRush
                        ? 'bg-[#fdecea] border-2 border-[#c8312b]'
                        : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
                    }`}
                  >
                    <span className="text-[12px] font-bold text-[#c8312b]">
                      ⚡ სასწრაფო (24 სთ)
                    </span>
                    <span className="font-black text-[18px] text-[#2b1b14]">
                      {greetingRushPrice} ₾
                    </span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[10px] w-full">
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="greeting-recipient" className="font-bold text-[#2b1b14] text-[13px]">
                    ვისთვისაა?
                  </label>
                  <input
                    id="greeting-recipient"
                    type="text"
                    required
                    value={greetingRecipient}
                    onChange={(e) => setGreetingRecipient(e.target.value)}
                    placeholder="მაგ. ჩემს დას, ნინოს"
                    className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
                  />
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="greeting-buyer" className="font-bold text-[#2b1b14] text-[13px]">
                    ვისგანაა?
                  </label>
                  <input
                    id="greeting-buyer"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="მაგ. დათოსგან"
                    className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-[6px] w-full">
                <label htmlFor="greeting-contact" className="font-bold text-[#2b1b14] text-[13px]">
                  ელფოსტა ან Telegram / ტელეფონი (ვიდეოს მისაღებად)
                </label>
                <input
                  id="greeting-contact"
                  type="text"
                  required
                  value={greetingContact}
                  onChange={(e) => setGreetingContact(e.target.value)}
                  placeholder="dato@example.com ან @dato"
                  className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
                />
              </div>

              <div className="flex flex-col gap-[6px] w-full">
                <label htmlFor="greeting-instructions" className="font-bold text-[#2b1b14] text-[13px]">
                  რა უნდა ახსენოს {creator.shortName}მ ვიდეოში?
                </label>
                <textarea
                  id="greeting-instructions"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="მაგ. 25 წლის ხდება, ძალიან უყვარს შენი სტრიმები და ხინკალი..."
                  className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] h-[84px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none resize-none focus:border-[#c8312b]"
                />
              </div>

              <div className="rounded-[12px] bg-[#e3f2e7]/80 border border-[#3f7d4e]/25 px-[12px] py-[8px] text-[12px] text-[#2b1b14]">
                🔒 <strong>უსაფრთხო გადახდა (Escrow):</strong> ვიდეოს მიღების შემდეგ გექნება 12 საათი დასადასტურებლად — შემდეგ თანხა ავტომატურად გადაერიცხება ავტორს.
              </div>

              {error && <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>}

              <div data-support-cta className="w-full">
                <Button type="submit" fullWidth disabled={submitting}>
                  შეუკვეთე სადღეგრძელო · {greetingFinalGel} ₾
                  {greetingDiscountPct > 0 ? ` (-${greetingDiscountPct}%)` : ''}
                </Button>
              </div>
            </>
          ) : supportMode === 'club' ? (
            <>
              {user && myClubTier ? (
                <div className="flex flex-col gap-[12px] w-full">
                  <div className="w-full rounded-[18px] bg-[#fff6e9] border-2 border-[#d49617]/50 p-[16px] flex flex-col gap-[10px]">
                    <div className="flex items-center justify-between gap-[8px] flex-wrap">
                      <span
                        className={`inline-flex items-center rounded-[999px] px-[10px] py-[3px] text-[11px] font-black ${CLUB_TIER_META[myClubTier.level].badgeClass}`}
                      >
                        {CLUB_TIER_META[myClubTier.level].badge}
                      </span>
                      <span className="rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] px-[9px] py-[2px] text-[11px] font-bold">
                        აქტიური
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-[8px]">
                      <span className="font-black text-[#2b1b14] text-[17px]">
                        {myClubTier.tierTitle}
                      </span>
                      <span className="font-black text-[#c8312b] text-[15px] whitespace-nowrap tabular-nums">
                        {myClubTier.monthlyGel} ₾ / თვე
                      </span>
                    </div>
                    <p className="m-0 text-[13px] text-[#7a675b] leading-relaxed">
                      უკვე ხარ {creator.shortName}ს კლუბის აქტიური წევრი. გახსნილი გაქვს
                      {myClubTier.greetingDiscountPct > 0
                        ? ` -${myClubTier.greetingDiscountPct}% ფასდაკლება სადღეგრძელოზე,`
                        : ''}{' '}
                      ექსკლუზიური სტიკერები
                      {myClubTier.level === 'gold' ? ' და PRO GIF-ები.' : '.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-[8px] pt-[2px]">
                      <Link
                        to="/dashboard/sent"
                        className="inline-flex items-center rounded-[999px] bg-white border border-[#e6d3b8] px-[12px] py-[6px] text-[12px] font-bold text-[#2b1b14] no-underline hover:border-[#c8312b]/50"
                      >
                        ჩემი კლუბები →
                      </Link>
                      {myClubTier.membershipId && (
                        <button
                          type="button"
                          onClick={() => setCancelMembershipOpen(true)}
                          className="rounded-[999px] bg-transparent border border-[#e6d3b8] hover:border-[#c8312b]/50 px-[12px] py-[6px] text-[12px] font-bold text-[#7a675b] hover:text-[#c8312b] cursor-pointer"
                        >
                          გამოწერის გაუქმება
                        </button>
                      )}
                    </div>
                  </div>

                  {availableClubTiers.length > 0 ? (
                    <>
                      <span className="text-[12px] font-black text-[#7a675b] uppercase tracking-wide pt-[4px]">
                        დონის გაზრდა (Upgrade)
                      </span>
                      <div className="flex flex-col gap-[10px] w-full">
                        {availableClubTiers.map((tier) => {
                          const active = activeClubTier?.id === tier.id;
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              onClick={() => setSelectedClubTierId(tier.id)}
                              className={`w-full text-left rounded-[18px] p-[14px] flex flex-col gap-[4px] transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#fdecea] border-2 border-[#c8312b]'
                                  : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-[8px]">
                                <span className="font-extrabold text-[#2b1b14] text-[16px]">
                                  👑 {tier.title}
                                </span>
                                <span className="font-black text-[#c8312b] text-[16px] whitespace-nowrap tabular-nums">
                                  {tier.monthlyGel} ₾ / თვე
                                </span>
                              </div>
                              <span className="text-[13px] text-[#7a675b] leading-[20px]">
                                {tier.perk}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {error && <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>}
                      <div data-support-cta className="w-full">
                        <Button type="submit" fullWidth disabled={submitting || !activeClubTier}>
                          დონის გაზრდა · {activeClubTier?.monthlyGel} ₾ / თვე
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      {error && <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>}
                      <div className="rounded-[14px] bg-[#e3f2e7]/80 border border-[#3f7d4e]/25 px-[14px] py-[10px] text-[13px] font-bold text-[#2b1b14] text-center">
                        შენ უკვე მაქსიმალურ (VIP) დონეზე ხარ — ყველა პრივილეგია გახსნილია!
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-[10px] w-full">
                    {allClubTiers.map((tier) => {
                      const active = activeClubTier?.id === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setSelectedClubTierId(tier.id)}
                          className={`w-full text-left rounded-[18px] p-[14px] flex flex-col gap-[4px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#fdecea] border-2 border-[#c8312b]'
                              : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-[8px]">
                            <span className="font-extrabold text-[#2b1b14] text-[16px]">
                              👑 {tier.title}
                            </span>
                            <span className="font-black text-[#c8312b] text-[16px] whitespace-nowrap tabular-nums">
                              {tier.monthlyGel} ₾ / თვე
                            </span>
                          </div>
                          <span className="text-[13px] text-[#7a675b] leading-[20px]">
                            {tier.perk}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {user ? (
                    <div className="w-full rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[16px] py-[12px] flex items-center gap-[10px]">
                      <span className="size-[32px] rounded-full bg-[#c8312b] text-white font-black text-[13px] flex items-center justify-center shrink-0">
                        {(user.slug || user.email)[0]?.toUpperCase() || 'U'}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[12px] font-bold text-[#7a675b]">
                          მიებმება შენს ანგარიშს
                        </span>
                        <span className="text-[14px] font-extrabold text-[#2b1b14] truncate">
                          {user.email}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full rounded-[18px] bg-[#fff6e9] border border-[#e6d3b8] p-[18px] flex flex-col gap-[12px] text-center">
                      <div className="flex flex-col gap-[4px]">
                        <p className="m-0 font-extrabold text-[#2b1b14] text-[15px]">
                          კლუბში გასაწევრიანებლად საჭიროა ავტორიზაცია
                        </p>
                        <p className="m-0 text-[13px] text-[#7a675b] leading-relaxed">
                          შედი ან შექმენი ანგარიში, რომ ბეჯი, სტიკერები და ფასდაკლებები შენს პროფილს მიებას.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-[8px]">
                        <LinkButton
                          to={`/auth?mode=login&next=${encodeURIComponent(`/${creator.slug || slug}?mode=club`)}`}
                          fullWidth
                        >
                          შესვლა
                        </LinkButton>
                        <LinkButton
                          to={`/auth?mode=signup&next=${encodeURIComponent(`/${creator.slug || slug}?mode=club`)}`}
                          variant="secondary"
                          fullWidth
                        >
                          რეგისტრაცია
                        </LinkButton>
                      </div>
                    </div>
                  )}

                  {error && <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>}

                  {user && (
                    <div data-support-cta className="w-full">
                      <Button type="submit" fullWidth disabled={submitting || !activeClubTier}>
                        გაწევრიანება · {activeClubTier?.monthlyGel ?? 15} ₾ / თვე
                      </Button>
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <>
              {supportMode === 'qeifi' ? (
                <div className="flex flex-col gap-[14px] w-full">
                  <div className="rounded-[18px] bg-[#fff6e9] border border-[#e6d3b8] px-[14px] py-[12px] flex items-start gap-[10px]">
                    <span className="text-[22px] leading-none shrink-0">🎬</span>
                    <div className="flex flex-col gap-[2px]">
                      <span className="font-extrabold text-[#2b1b14] text-[14px]">
                        ვიდეო / რეკლამა / სიმღერა სტრიმზე
                      </span>
                      <span className="text-[12px] text-[#7a675b] leading-[18px]">
                        აირჩიე ქეიფის პაკეტი და ჩასვი YouTube ბმული — ვიდეო პირდაპირ სტრიმზე გაეშვება.
                      </span>
                    </div>
                  </div>

                  {/* Premium Qeifi tiers */}
                  <div className="grid grid-cols-3 gap-[8px] w-full">
                    {(
                      [
                        { mult: 1 as const, label: 'სტანდარტი' },
                        { mult: 2 as const, label: 'გაორმაგებული' },
                        { mult: 4 as const, label: 'VIP რეკლამა' },
                      ] as const
                    ).map((pkg) => {
                      const active = qeifiTier === pkg.mult;
                      const pkgGel = mediaMinGel * pkg.mult;
                      const pkgSec = Math.min(300, mediaBaseSeconds * pkg.mult);
                      return (
                        <button
                          key={pkg.mult}
                          type="button"
                          onClick={() => {
                            setQeifiTier(pkg.mult);
                            setQeifiCustomGel(String(pkgGel));
                            setError(null);
                          }}
                          className={`flex flex-col items-center justify-center gap-[4px] py-[12px] px-[8px] rounded-[18px] transition-colors text-center ${
                            active
                              ? 'bg-[#fdecea] border-2 border-[#c8312b]'
                              : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
                          }`}
                        >
                          <span className="text-[11px] font-bold text-[#7a675b]">{pkg.label}</span>
                          <span
                            className={`font-black text-[18px] leading-tight ${
                              active ? 'text-[#c8312b]' : 'text-[#2b1b14]'
                            }`}
                          >
                            {pkgGel} ₾
                          </span>
                          <span className="text-[12px] font-bold text-[#7a675b]">{pkgSec} წმ</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom higher amount input */}
                  <div className="flex items-center justify-between gap-[10px] rounded-[12px] bg-[#fffdf9] border border-[#e6d3b8] px-[14px] py-[10px]">
                    <div className="flex flex-col">
                      <span className="font-bold text-[#2b1b14] text-[13px]">
                        ან ჩაწერე სხვა თანხა (₾)
                      </span>
                      <span className="text-[12px] text-[#7a675b]">
                        მინ. {mediaMinGel} ₾ · გაეშვება {qeifiDurationSec} წმ
                      </span>
                    </div>
                    <input
                      type="number"
                      min={mediaMinGel}
                      max={5000}
                      inputMode="numeric"
                      aria-label="ქეიფის თანხა ლარში"
                      value={qeifiCustomGel}
                      onFocus={() => setQeifiTier('custom')}
                      onChange={(e) => {
                        setQeifiTier('custom');
                        setQeifiCustomGel(e.target.value);
                        setError(null);
                      }}
                      onBlur={() => {
                        const parsed = parseInt(qeifiCustomGel, 10);
                        const clamped =
                          Number.isNaN(parsed) || parsed < mediaMinGel
                            ? mediaMinGel
                            : Math.min(5000, parsed);
                        setQeifiCustomGel(String(clamped));
                      }}
                      className={`w-[86px] h-[36px] rounded-[12px] bg-white text-center font-extrabold text-[15px] outline-none px-[8px] ${
                        qeifiTier === 'custom'
                          ? 'border-2 border-[#c8312b] text-[#c8312b]'
                          : 'border border-[#e6d3b8] text-[#2b1b14] focus:border-[#c8312b]'
                      }`}
                    />
                  </div>

                  {/* Required YouTube URL field */}
                  <div className="flex flex-col gap-[8px] w-full">
                    <div className="flex items-center justify-between gap-[8px]">
                      <label htmlFor="supporter-yt" className="font-bold text-[#2b1b14] text-[14px]">
                        🎬 YouTube ბმული (სავალდებულო)
                      </label>
                      <span className="text-[12px] font-bold text-[#c8312b] whitespace-nowrap">
                        {qeifiDurationSec} წმ სტრიმზე
                      </span>
                    </div>
                    <input
                      id="supporter-yt"
                      type="url"
                      required
                      value={youtubeUrl}
                      onChange={(e) => {
                        setYoutubeUrl(e.target.value);
                        setError(null);
                      }}
                      placeholder="https://youtu.be/... ან youtube.com/watch?v=..."
                      className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
                    />

                    {ytId && (
                      <div className="flex items-center gap-[12px] rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] p-[10px]">
                        <img
                          src={getYouTubeThumb(ytId)}
                          alt="YouTube preview"
                          className="w-[84px] h-[48px] rounded-[8px] object-cover shrink-0 bg-black"
                        />
                        <div className="min-w-0 flex-1 flex flex-col gap-[2px]">
                          <span className="text-[13px] font-bold text-[#2b1b14]">
                            ვიდეო მზადაა ({qeifiDurationSec} წმ)
                          </span>
                          <span className="text-[12px] text-[#3f7d4e] font-bold">
                            ✓ გადახდის შემდეგ გაიგზავნება სტრიმზე
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <p className="hidden lg:block m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
                    1 ხინკალი = {creator.khinkaliPrice} ₾
                  </p>

          {/* Equal-height Amounts */}
          <div className="flex gap-[8px] lg:gap-[10px] items-stretch w-full">
            {PRESET_AMOUNTS.map((num) => {
              const active = selectedPreset === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSelectedPreset(num)}
                  className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-[4px] py-[12px] lg:py-[14px] rounded-[12px] lg:rounded-[18px] transition-all duration-200 hover:-translate-y-[2px] hover:shadow-[0_10px_24px_rgba(43,27,20,0.08)] active:scale-[0.97] ${
                    active
                      ? 'bg-[#fdecea] border-2 border-[#c8312b] scale-[1.02] shadow-[0_8px_20px_rgba(200,49,43,0.14)]'
                      : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
                  }`}
                >
                  <img
                    src="/assets/khinkali-amount-30.svg"
                    alt=""
                    className="size-[24px] lg:size-[30px] block shrink-0"
                  />
                  <span
                    className={`font-bold text-[16px] lg:text-[20px] leading-normal tabular-nums ${
                      active ? 'text-[#c8312b]' : 'text-[#2b1b14]'
                    }`}
                  >
                    {num}
                  </span>
                  <span className="hidden lg:inline font-normal text-[#7a675b] text-[13px] leading-normal tabular-nums">
                    {num * creator.khinkaliPrice} ₾
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedPreset('custom')}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-[4px] py-[12px] lg:py-[14px] rounded-[12px] lg:rounded-[18px] transition-all duration-200 hover:-translate-y-[2px] hover:shadow-[0_10px_24px_rgba(43,27,20,0.08)] active:scale-[0.97] ${
                selectedPreset === 'custom'
                  ? 'bg-[#fdecea] border-2 border-[#c8312b] scale-[1.02] shadow-[0_8px_20px_rgba(200,49,43,0.14)]'
                  : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
              }`}
            >
              <img
                src="/assets/khinkali-amount-30.svg"
                alt=""
                className="size-[24px] lg:size-[30px] block shrink-0"
              />
              <span
                className={`font-bold text-[16px] lg:text-[20px] leading-normal ${
                  selectedPreset === 'custom' ? 'text-[#c8312b]' : 'text-[#2b1b14]'
                }`}
              >
                სხვა
              </span>
              <span className="hidden lg:inline font-normal text-[#7a675b] text-[13px] leading-normal">
                რაოდ.
              </span>
            </button>
          </div>

          {selectedPreset === 'custom' && (
            <div className="flex flex-col gap-[8px] w-full">
              <label className="font-bold text-[#2b1b14] text-[14px]">ხინკლის რაოდენობა</label>
              <input
                type="number"
                min={1}
                value={customCount}
                onChange={(e) => setCustomCount(e.target.value)}
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[16px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
            </div>
          )}

          {/* Illustrated Georgian Supra Menu */}
          {creator.customTiers && creator.customTiers.length > 0 && (
            <div className="flex flex-col gap-[8px] w-full">
              <span className="font-bold text-[#7a675b] text-[13px]">
                {creator.shortName}ს მენიუ
              </span>
              <div className="grid grid-cols-2 gap-[8px]">
                {creator.customTiers.map((tier) => {
                  const active =
                    selectedPreset === 'customTier' && selectedCustomTierId === tier.id;
                  const matched = findSupraDish(tier.title);
                  const tierPrice = tier.khinkaliCount * creator.khinkaliPrice;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        setSelectedPreset('customTier');
                        setSelectedCustomTierId(tier.id);
                      }}
                      className={`flex items-start gap-[8px] p-[11px] rounded-[14px] text-left transition-all duration-200 hover:-translate-y-[2px] hover:shadow-[0_10px_24px_rgba(43,27,20,0.08)] active:scale-[0.98] cursor-pointer ${
                        active
                          ? 'bg-[#fdecea] border-2 border-[#c8312b] scale-[1.02] shadow-[0_8px_20px_rgba(200,49,43,0.14)]'
                          : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
                      }`}
                    >
                      {matched ? (
                        <SupraIllustration id={matched.id} size={28} />
                      ) : (
                        <span className="text-[20px] shrink-0">{tier.emoji}</span>
                      )}
                      <div className="min-w-0 flex-1 flex flex-col gap-[4px]">
                        <p className="m-0 font-bold text-[#2b1b14] text-[12px] leading-snug line-clamp-2">
                          {tier.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-[5px]">
                          <span
                            className={`text-[12px] font-black tabular-nums ${
                              active ? 'text-[#c8312b]' : 'text-[#2b1b14]'
                            }`}
                          >
                            {tierPrice} ₾
                          </span>
                          <span className="rounded-[999px] bg-[#fbe9cf] px-[6px] py-[1px] text-[10px] font-bold text-[#7a675b] tabular-nums whitespace-nowrap">
                            {tier.khinkaliCount} ცალი
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-[10px] w-full">
            <span className="font-bold text-[#7a675b] text-[13px]">ან აირჩიე სუფრიდან</span>
            <div className="flex flex-wrap gap-[6px]">
              {SUPRA_CATEGORIES.map((cat) => {
                const active = supraCategory === cat.id;
                const shortLabel = cat.id === 'ritual' ? 'რიტუალი' : cat.label;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSupraCategory(cat.id)}
                    className={`rounded-[999px] px-[10px] py-[4px] text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#c8312b] text-white'
                        : 'bg-[#fff6e9] text-[#7a675b] border border-[#e6d3b8] hover:border-[#c8312b]/50'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-[8px] max-h-[280px] overflow-y-auto pr-[2px]">
              {(supraCategory === 'all'
                ? SUPRA_DISHES
                : SUPRA_DISHES.filter((d) => d.category === supraCategory)
              ).map((dish) => {
                const active = selectedPreset === 'supra' && selectedDishId === dish.id;
                const dishPrice = dish.defaultKhinkali * creator.khinkaliPrice;
                return (
                  <button
                    key={dish.id}
                    type="button"
                    onClick={() => {
                      setSelectedPreset('supra');
                      setSelectedDishId(dish.id);
                    }}
                    className={`relative flex flex-col items-center gap-[5px] p-[8px] rounded-[18px] transition-all duration-200 hover:-translate-y-[2px] hover:shadow-[0_10px_22px_rgba(43,27,20,0.09)] active:scale-[0.97] text-center ${
                      dish.isVip
                        ? active
                          ? 'bg-gradient-to-b from-[#fffaf0] to-[#fde4b0] border-2 border-[#d49617] scale-[1.02] shadow-[0_8px_20px_rgba(212,150,23,0.24)]'
                          : 'bg-gradient-to-b from-[#fffdf7] to-[#fef3da] border border-[#d49617]/70 hover:border-[#d49617]'
                        : active
                          ? 'bg-[#fdecea] border-2 border-[#c8312b] scale-[1.02] shadow-[0_8px_20px_rgba(200,49,43,0.14)]'
                          : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5]'
                    }`}
                  >
                    {dish.badge && (
                      <span className="absolute -top-[5px] right-[4px] rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[6px] py-[1px] text-[9px] font-black z-10">
                        VIP
                      </span>
                    )}
                    <div
                      className={`rounded-[12px] size-[64px] flex items-center justify-center shrink-0 ${
                        dish.isVip ? 'bg-white/85' : 'bg-[#fbe9cf]'
                      }`}
                    >
                      <SupraIllustration id={dish.id} size={56} />
                    </div>
                    <span className="font-bold text-[#2b1b14] text-[12px] leading-tight line-clamp-2 min-h-[28px] flex items-center">
                      {dish.name}
                    </span>
                    <span
                      className={`text-[12px] font-black tabular-nums ${
                        dish.isVip ? 'text-[#b57909]' : active ? 'text-[#c8312b]' : 'text-[#7a675b]'
                      }`}
                    >
                      {dishPrice} ₾
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedPreset === 'supra' && selectedDish.isVip && selectedDish.benefits && (
              <div className="rounded-[18px] bg-gradient-to-br from-[#fffaf0] via-[#fff2d6] to-[#fde8b6] border-2 border-[#d49617]/80 px-[14px] py-[12px] flex flex-col gap-[8px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="inline-flex items-center gap-[5px] rounded-[999px] bg-[#2b1b14] text-[#ffd166] px-[10px] py-[2px] text-[11px] font-black">
                    👑 VIP პაკეტის ბენეფიტები
                  </span>
                  <span className="text-[12px] font-black text-[#b57909]">
                    {selectedDish.defaultKhinkali * creator.khinkaliPrice} ₾
                  </span>
                </div>
                <ul className="m-0 pl-[18px] flex flex-col gap-[4px] text-[12px] font-semibold text-[#4e3415] leading-snug">
                  {selectedDish.benefits.map((benefit, idx) => (
                    <li key={idx}>{benefit}</li>
                  ))}
                </ul>
              </div>
            )}

            {selectedPreset === 'supra' && (
              <div className="flex items-center justify-between gap-[10px] rounded-[12px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[10px]">
                <div className="flex items-center gap-[8px] min-w-0">
                  <SupraIllustration id={selectedDish.id} size={34} />
                  <div className="min-w-0">
                    <p className="m-0 font-bold text-[#2b1b14] text-[13px] truncate">
                      {selectedDish.name}
                    </p>
                    <p className="m-0 text-[12px] text-[#7a675b]">
                      {selectedDish.defaultKhinkali * creator.khinkaliPrice} ₾ / ცალი
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-[5px] shrink-0">
                  {[1, 2, 3].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setDishQty(q);
                        setDishQtyInput(String(q));
                      }}
                      className={`size-[30px] rounded-full font-bold text-[12px] transition-colors ${
                        dishQty === q
                          ? 'bg-[#c8312b] text-white'
                          : 'bg-white border border-[#e6d3b8] text-[#2b1b14]'
                      }`}
                    >
                      {q}×
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={999}
                    inputMode="numeric"
                    aria-label="სუფრის კერძის რაოდენობა"
                    value={dishQtyInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDishQtyInput(raw);
                      const parsed = parseInt(raw, 10);
                      if (!Number.isNaN(parsed) && parsed >= 1) {
                        setDishQty(Math.min(999, parsed));
                      }
                    }}
                    onBlur={() => {
                      const parsed = parseInt(dishQtyInput, 10);
                      const clamped =
                        Number.isNaN(parsed) || parsed < 1 ? 1 : Math.min(999, parsed);
                      setDishQty(clamped);
                      setDishQtyInput(String(clamped));
                    }}
                    placeholder="სხვა"
                    className={`w-[54px] h-[30px] rounded-full bg-white text-center font-bold text-[12px] text-[#2b1b14] outline-none transition-colors px-[6px] ${
                      ![1, 2, 3].includes(dishQty)
                        ? 'border-2 border-[#c8312b] text-[#c8312b]'
                        : 'border border-[#e6d3b8] focus:border-[#c8312b]'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>
                </>
              )}

          {/* Digital Reward teaser */}
          {creator.hasReward && creator.rewardTitle && (
            <div className="w-full rounded-[18px] bg-[#e3f2e7]/80 border border-[#3f7d4e]/25 px-[14px] py-[10px] flex items-center gap-[10px] text-[13px] text-[#2b1b14]">
              <span className="text-[18px] shrink-0">🎁</span>
              <span>
                <strong>{creator.rewardMinKhinkali}+ ხინკალზე</strong> გაიხსნება ბონუსი:{' '}
                <strong>{creator.rewardTitle}</strong>
              </span>
            </div>
          )}

          <div className="flex flex-col gap-[8px] w-full">
            <div className="flex items-center justify-between gap-[8px] flex-wrap">
              <label htmlFor="supporter-name" className="font-bold text-[#2b1b14] text-[14px]">
                {user ? 'გაგზავნა სახელით' : 'სახელი (არასავალდებულო)'}
              </label>
              <label className="inline-flex items-center gap-[6px] text-[12px] font-bold text-[#7a675b] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sendAnonymous}
                  onChange={(e) => setSendAnonymous(e.target.checked)}
                  className="size-[15px] accent-[#c8312b] cursor-pointer"
                />
                <span>ანონიმურად გაგზავნა</span>
              </label>
            </div>
            {sendAnonymous ? (
              <div className="rounded-[12px] bg-[#f5eee4] border border-[#e6d3b8] px-[14px] py-[11px] text-[13px] text-[#7a675b]">
                სტრიმსა და გვერდზე გამოჩნდება როგორც <strong className="text-[#2b1b14]">ანონიმური</strong>.
                {user ? ' შენს „გაცემულ თანხებში“ მაინც შეინახება.' : ''}
              </div>
            ) : (
              <>
                <input
                  id="supporter-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    user
                      ? dashboard?.creator?.name?.trim() ||
                        user.slug ||
                        user.email.split('@')[0]
                      : 'მაგ. გიო'
                  }
                  className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
                />
                {user && !name.trim() && (
                  <span className="text-[11px] text-[#7a675b]">
                    ცარიელზე ავტომატურად გაიგზავნება როგორც{' '}
                    <strong className="text-[#2b1b14]">
                      {dashboard?.creator?.name?.trim() ||
                        user.slug ||
                        user.email.split('@')[0]}
                    </strong>
                    {myClubTier ? ` (${CLUB_TIER_META[myClubTier.level].badge})` : ''}.
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex flex-col gap-[8px] w-full">
            <div className="flex items-center justify-between gap-[8px]">
              <label htmlFor="supporter-message" className="font-bold text-[#2b1b14] text-[14px]">
                შეტყობინება
              </label>
              <span className="text-[11px] font-bold text-[#8e7a6c] tabular-nums">
                {message.length}/{getMessageMaxLength(myClubTier?.level ?? null)}
                {myClubTier?.level !== 'gold' ? ' · VIP: 400' : ''}
              </span>
            </div>
            <textarea
              id="supporter-message"
              maxLength={getMessageMaxLength(myClubTier?.level ?? null)}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="დაწერე რამე სასიამოვნო... (მაგ. გაუმარჯოს :gaumarjos:)"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] h-[80px] lg:h-[96px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none resize-none focus:border-[#c8312b]"
            />
            <div className="flex items-center gap-[5px] overflow-x-auto pb-[2px] pt-[2px]">
              {BRAND_EMOJIS.map((em) => {
                const level = myClubTier?.level ?? null;
                const isProEmoji = Boolean(em.proOnly);
                const isClubEmoji = Boolean(em.clubOnly && !em.proOnly);
                const locked = isProEmoji
                  ? level !== 'gold'
                  : isClubEmoji
                    ? !level
                    : false;
                return (
                  <button
                    key={em.id}
                    type="button"
                    title={
                      locked
                        ? isProEmoji
                          ? `${em.label} — მხოლოდ ამ ავტორის PRO/VIP გამომწერებისთვის`
                          : `${em.label} — მხოლოდ ამ ავტორის კლუბის წევრებისთვის`
                        : `${em.label} (${em.shortcode})`
                    }
                    onClick={() => {
                      if (locked) {
                        setError(
                          isProEmoji
                            ? `სტიკერი „${em.label}“ ხელმისაწვდომია მხოლოდ ამ ავტორის PRO/VIP გამომწერებისთვის.`
                            : `სტიკერი „${em.label}“ ხელმისაწვდომია მხოლოდ ამ ავტორის ხინკლის კლუბის წევრებისთვის.`
                        );
                        setSupportMode('club');
                        return;
                      }
                      setError(null);
                      setMessage((prev) =>
                        prev && !prev.endsWith(' ')
                          ? `${prev} ${em.shortcode} `
                          : `${prev}${em.shortcode} `
                      );
                    }}
                    className={`relative size-[36px] rounded-[10px] flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 ${
                      locked
                        ? isProEmoji
                          ? 'bg-[#fff8e6] border border-[#d49617]/70 opacity-75 grayscale-[30%]'
                          : 'bg-[#fff6e9] border border-[#e6d3b8] opacity-65 grayscale-[40%]'
                        : isProEmoji
                          ? 'bg-gradient-to-br from-[#fff6d6] to-[#ffe19c] border border-[#d49617]'
                          : 'bg-[#fff6e9] hover:bg-[#fbe9cf] border border-[#e6d3b8]'
                    }`}
                  >
                    <img
                      src={em.webp}
                      alt={em.label}
                      className="size-[24px] object-contain"
                      loading="lazy"
                    />
                    {locked && (
                      <span
                        className={`absolute -top-[4px] -right-[4px] rounded-[999px] px-[3px] py-[1px] text-[7px] font-black leading-none ${
                          isProEmoji ? 'bg-[#2b1b14] text-[#ffd166]' : 'bg-[#7a675b] text-white'
                        }`}
                      >
                        {isProEmoji ? 'PRO' : '🔒'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional GIF Picker */}
          <GifPicker
            open={gifPickerOpen}
            setOpen={setGifPickerOpen}
            selectedGif={selectedGif}
            setSelectedGif={setSelectedGif}
            customGifUrl={customGifUrl}
            setCustomGifUrl={setCustomGifUrl}
            allowExternalGifs={creator.allowExternalGifs !== false}
            isClubMember={Boolean(myClubTier)}
            clubLevel={myClubTier?.level ?? null}
            onClubLockedClick={(tier) => {
              setError(
                tier === 'pro'
                  ? 'ეს PRO GIF ხელმისაწვდომია მხოლოდ ამ ავტორის VIP გამომწერებისთვის.'
                  : 'ეს სტიკერი ხელმისაწვდომია მხოლოდ ამ ავტორის ხინკლის კლუბის წევრებისთვის.'
              );
              setSupportMode('club');
            }}
          />

          <p className="m-0 text-[11px] text-[#7a675b] text-center">
            🛡️ უზრდელობა, ბმულები და საავტორო უფლებებით დაცული მასალა ავტომატურად იფილტრება.
          </p>

          {error && <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>}

          <div data-support-cta className="w-full">
            <Button type="submit" fullWidth disabled={submitting}>
              {supportMode === 'qeifi'
                ? `გაგზავნა · 🎉 ქეიფი (${qeifiDurationSec} წმ) · ${total} ₾`
                : selectedPreset === 'supra' || (selectedPreset === 'customTier' && activeTierLabel)
                  ? `გაგზავნა · ${activeTierLabel} · ${total} ₾`
                  : `გაგზავნა · ${total} ₾`}
            </Button>
          </div>
            </>
          )}

          <p className="hidden lg:block m-0 font-normal text-[#7a675b] text-[14px] text-center">
            ბარათი · Apple Pay · Google Pay
          </p>
        </form>
      </div>

      <CheckoutModal
        open={checkoutOpen}
        creatorName={creator.name}
        khinkaliCount={checkoutKhinkaliCount}
        totalGel={checkoutTotal}
        itemLabel={
          supportMode === 'club' && activeClubTier
            ? `👑 ${activeClubTier.title} (${activeClubTier.monthlyGel} ₾/თვე)`
            : supportMode === 'greeting'
              ? greetingRush && creator.greetingRushEnabled
                ? `🥂 სადღეგრძელო ⚡ 24სთ · ${greetingOccasion}`
                : `🥂 სადღეგრძელო · ${greetingOccasion}`
              : activeTierLabel || undefined
        }
        submitting={submitting}
        onConfirm={handleConfirmPayment}
        onClose={() => setCheckoutOpen(false)}
      />

      <ConfirmModal
        open={cancelMembershipOpen}
        title="კლუბის გამოწერის გაუქმება?"
        description={
          myClubTier
            ? `ნამდვილად გინდა ${creator.name}ს „${myClubTier.tierTitle}“ გამოწერის გაუქმება? სტიკერები, PRO GIF-ები და ფასდაკლება ამ ავტორზე გაითიშება.`
            : ''
        }
        confirmLabel={cancellingMembership ? 'უქმდება...' : 'დიახ, გაუქმება'}
        cancelLabel="დარჩენა"
        onConfirm={handleCancelMembership}
        onCancel={() => setCancelMembershipOpen(false)}
      />

      <div className="pb-[84px] lg:pb-0">
        <PublicFooter />
      </div>

      {/* Mobile sticky bottom CTA (hidden when inline submit is visible or Club tab has no purchasable tier) */}
      <div
        aria-hidden={submitVisible || (supportMode === 'club' && !canPurchaseClub)}
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#e6d3b8] px-[16px] py-[12px] shadow-[0_-8px_24px_rgba(43,27,20,0.08)] transition-all duration-200 ${
          submitVisible || (supportMode === 'club' && !canPurchaseClub)
            ? 'opacity-0 translate-y-full pointer-events-none'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <button
          type="button"
          tabIndex={submitVisible || (supportMode === 'club' && !canPurchaseClub) ? -1 : 0}
          onClick={() => {
            document.getElementById('support-card')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="w-full rounded-[999px] bg-[#c8312b] hover:bg-[#b22a24] active:scale-[0.98] text-white font-bold text-[15px] py-[13px] px-[20px] transition-all cursor-pointer tabular-nums flex items-center justify-center gap-[8px]"
        >
          {supportMode === 'club' ? (
            <>
              <BrandEmoji id="tamada" size={20} />
              <span>
                {myClubTier ? 'დონის გაზრდა' : 'გაწევრიანება'} · {activeClubTier?.monthlyGel ?? 15} ₾ / თვე
              </span>
            </>
          ) : supportMode === 'greeting' ? (
            <>
              <BrandEmoji id="gaumarjos" size={20} />
              <span>სადღეგრძელოს შეკვეთა · {checkoutTotal} ₾</span>
            </>
          ) : supportMode === 'qeifi' ? (
            <>
              <BrandEmoji id="supra" size={20} />
              <span>ქეიფის გაშვება · {checkoutTotal} ₾</span>
            </>
          ) : (selectedPreset === 'supra' || selectedPreset === 'customTier') && activeTierLabel ? (
            <>
              <BrandEmoji id={matchBrandEmojiForLabel(activeTierLabel)?.id ?? 'khinkali'} size={20} />
              <span className="truncate">გაგზავნა · {activeTierLabel} · {checkoutTotal} ₾</span>
            </>
          ) : (
            <>
              <BrandEmoji id="khinkali" size={20} />
              <span>გაუგზავნე ხინკალი · {checkoutTotal} ₾</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
