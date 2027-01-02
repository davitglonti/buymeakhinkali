import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { NotFoundPage } from './NotFoundPage';
import { Button, LinkButton } from '../components/Button';
import { CheckoutModal } from '../components/CheckoutModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { GifPicker } from '../components/creator/GifPicker';
import { ClubTabContent } from '../components/creator/ClubTabContent';
import { CreatorProfileHeader } from '../components/creator/CreatorProfileHeader';
import { CreatorCommunitySection } from '../components/creator/CreatorCommunitySection';
import { GreetingTabContent } from '../components/creator/GreetingTabContent';
import { QeifiTabContent } from '../components/creator/QeifiTabContent';
import { OnceTabContent } from '../components/creator/OnceTabContent';
import {
  BRAND_EMOJIS,
  BrandEmoji,
  matchBrandEmojiForLabel,
  renderMessageWithEmojis,
} from '../utils/brandEmojis';
import {
  SUPRA_BY_ID,
  SUPRA_DISHES,
  type SupraCategory,
  type SupraDishId,
} from '../data/supraCatalog';
import { extractYouTubeId } from '../utils/youtube';
import { applyClubDiscount, CLUB_TIER_META, getClubTierLevel, type ClubTierLevel } from '../utils/clubTier';
import { getMessageMaxLength } from '../utils/alertTiming';
import {
  computeMinDishQty,
  computeMinKhinkaliCount,
  computePresetCounts,
} from '../utils/donationLimits';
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
  minDonationGel: 1,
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
  const [weeklyTopDonors, setWeeklyTopDonors] = useState<ApiTopDonor[]>([]);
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
        setWeeklyTopDonors(res.weeklyTopDonors ?? []);
        setMembers(res.members ?? []);
        setMyClubTier(res.myClubTier ?? null);
        setActiveTamada(res.activeTamada ?? null);
        if (res.creator.membershipTiers?.length) {
          setSelectedClubTierId(
            res.creator.membershipTiers[1]?.id || res.creator.membershipTiers[0].id
          );
        }
        const loadedMinGel = Math.max(1, res.creator.minDonationGel ?? 1);
        const loadedPrice = Math.max(1, res.creator.khinkaliPrice ?? 1);
        const loadedPresets = computePresetCounts(loadedMinGel, loadedPrice);
        const loadedMinCount = computeMinKhinkaliCount(loadedMinGel, loadedPrice);
        setCustomCount((prev) => {
          const parsed = parseInt(prev, 10);
          return String(Number.isNaN(parsed) || parsed < loadedMinCount ? Math.max(10, loadedMinCount) : parsed);
        });
        if (!hasValidInitialDish) {
          setSelectedPreset(loadedMinCount <= 1 ? 3 : loadedPresets[0]);
        } else if (initialDishParam && SUPRA_BY_ID[initialDishParam]) {
          const initDishUnit = SUPRA_BY_ID[initialDishParam].defaultKhinkali * loadedPrice;
          const initDishMinQty = computeMinDishQty(loadedMinGel, initDishUnit);
          setDishQty(initDishMinQty);
          setDishQtyInput(String(initDishMinQty));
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

  const minDonationGel = Math.max(1, creator.minDonationGel ?? 1);
  const minKhinkaliCount = computeMinKhinkaliCount(minDonationGel, creator.khinkaliPrice);
  const presetCounts = computePresetCounts(minDonationGel, creator.khinkaliPrice);

  const selectedDish = SUPRA_BY_ID[selectedDishId] ?? SUPRA_DISHES[0];
  const selectedDishUnitGel = selectedDish.defaultKhinkali * creator.khinkaliPrice;
  const selectedDishMinQty = computeMinDishQty(minDonationGel, selectedDishUnitGel);
  const dishQtyPresets = [selectedDishMinQty, selectedDishMinQty + 1, selectedDishMinQty + 2];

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
          ? selectedDish.defaultKhinkali * Math.max(selectedDishMinQty, dishQty)
          : selectedPreset === 'custom'
            ? Math.max(minKhinkaliCount, parseInt(customCount, 10) || minKhinkaliCount)
            : typeof selectedPreset === 'number'
              ? Math.max(minKhinkaliCount, selectedPreset)
              : presetCounts[0];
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
    if (supportMode === 'once' && total < minDonationGel) {
      setError(`მინიმალური დონაციაა ${minDonationGel} ₾ (${minKhinkaliCount} ხინკალი)`);
      return;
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
    { label: 'Twitch', url: creator.socialTwitch || '' },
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
        <CreatorProfileHeader
          creator={creator}
          copiedLink={copiedLink}
          onShare={handleShare}
          variant="mobile"
        />

        {/* Left column (Desktop profile + about + goal + supporters) */}
        <div className="flex-1 flex flex-col gap-[20px] lg:gap-[28px] min-w-0 order-2 lg:order-1">
          {/* Desktop Profile Header */}
          <CreatorProfileHeader
            creator={creator}
            copiedLink={copiedLink}
            onShare={handleShare}
            variant="desktop"
          />

          <CreatorCommunitySection
            creator={creator}
            socialLinks={socialLinks}
            creatorGoals={creatorGoals}
            hasGoal={hasGoal}
            activeTamada={activeTamada}
            supporters={supporters}
            topDonors={topDonors}
            weeklyTopDonors={weeklyTopDonors}
            members={members}
          />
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
            <GreetingTabContent
              creatorShortName={creator.shortName}
              greetingTurnaround={greetingTurnaround}
              greetingTurnaroundDays={creator.greetingTurnaroundDays}
              greetingRushEnabled={creator.greetingRushEnabled}
              greetingOccasions={GREETING_OCCASIONS}
              greetingOccasion={greetingOccasion}
              onSelectOccasion={setGreetingOccasion}
              greetingRush={greetingRush}
              onSelectRush={setGreetingRush}
              greetingBasePrice={greetingBasePrice}
              greetingRushPrice={greetingRushPrice}
              greetingFinalGel={greetingFinalGel}
              greetingDiscountPct={greetingDiscountPct}
              greetingRecipient={greetingRecipient}
              onRecipientChange={setGreetingRecipient}
              name={name}
              onNameChange={setName}
              greetingContact={greetingContact}
              onContactChange={setGreetingContact}
              message={message}
              onMessageChange={setMessage}
              error={error}
              submitting={submitting}
            />
          ) : supportMode === 'club' ? (
            <ClubTabContent
              user={user}
              creatorSlug={creator.slug || slug}
              creatorShortName={creator.shortName}
              myClubTier={myClubTier}
              allClubTiers={allClubTiers}
              availableClubTiers={availableClubTiers}
              activeClubTier={activeClubTier}
              onSelectTier={setSelectedClubTierId}
              onOpenCancelModal={() => setCancelMembershipOpen(true)}
              error={error}
              submitting={submitting}
            />
          ) : (
            <>
              {supportMode === 'qeifi' ? (
                <QeifiTabContent
                  mediaMinGel={mediaMinGel}
                  mediaBaseSeconds={mediaBaseSeconds}
                  qeifiTier={qeifiTier}
                  qeifiCustomGel={qeifiCustomGel}
                  qeifiDurationSec={qeifiDurationSec}
                  youtubeUrl={youtubeUrl}
                  ytId={ytId}
                  onSelectTier={setQeifiTier}
                  onCustomGelChange={setQeifiCustomGel}
                  onYoutubeUrlChange={setYoutubeUrl}
                  onClearError={() => setError(null)}
                />
              ) : (
                <OnceTabContent
                  creator={creator}
                  minDonationGel={minDonationGel}
                  minKhinkaliCount={minKhinkaliCount}
                  presetCounts={presetCounts}
                  selectedPreset={selectedPreset}
                  onSelectPreset={setSelectedPreset}
                  customCount={customCount}
                  onCustomCountChange={setCustomCount}
                  selectedCustomTierId={selectedCustomTierId}
                  onSelectCustomTierId={setSelectedCustomTierId}
                  supraCategory={supraCategory}
                  onSelectSupraCategory={setSupraCategory}
                  selectedDishId={selectedDishId}
                  onSelectDishId={setSelectedDishId}
                  selectedDish={selectedDish}
                  selectedDishUnitGel={selectedDishUnitGel}
                  selectedDishMinQty={selectedDishMinQty}
                  dishQtyPresets={dishQtyPresets}
                  dishQty={dishQty}
                  dishQtyInput={dishQtyInput}
                  onSetDishQty={setDishQty}
                  onSetDishQtyInput={setDishQtyInput}
                />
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
