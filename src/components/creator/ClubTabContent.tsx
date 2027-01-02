import { Link } from 'react-router-dom';
import { Button, LinkButton } from '../Button';
import { CLUB_TIER_META, type ClubTierLevel } from '../../utils/clubTier';
import type { ApiMembershipTier, ApiUser } from '../../lib/api';

export interface ActiveClubTierInfo {
  membershipId?: string;
  tierId?: string;
  level: ClubTierLevel;
  tierTitle: string;
  monthlyGel: number;
  greetingDiscountPct: number;
  qeifiPriority: number;
}

interface ClubTabContentProps {
  user: ApiUser | null;
  creatorSlug: string;
  creatorShortName: string;
  myClubTier: ActiveClubTierInfo | null;
  allClubTiers: ApiMembershipTier[];
  availableClubTiers: ApiMembershipTier[];
  activeClubTier: ApiMembershipTier | null;
  onSelectTier: (tierId: string) => void;
  onOpenCancelModal: () => void;
  error: string | null;
  submitting: boolean;
}

export function ClubTabContent({
  user,
  creatorSlug,
  creatorShortName,
  myClubTier,
  allClubTiers,
  availableClubTiers,
  activeClubTier,
  onSelectTier,
  onOpenCancelModal,
  error,
  submitting,
}: ClubTabContentProps) {
  if (user && myClubTier) {
    return (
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
            უკვე ხარ {creatorShortName}ს კლუბის აქტიური წევრი. გახსნილი გაქვს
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
                onClick={onOpenCancelModal}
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
                    onClick={() => onSelectTier(tier.id)}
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
    );
  }

  return (
    <>
      <div className="flex flex-col gap-[10px] w-full">
        {allClubTiers.map((tier) => {
          const active = activeClubTier?.id === tier.id;
          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => onSelectTier(tier.id)}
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
              to={`/auth?mode=login&next=${encodeURIComponent(`/${creatorSlug}?mode=club`)}`}
              fullWidth
            >
              შესვლა
            </LinkButton>
            <LinkButton
              to={`/auth?mode=signup&next=${encodeURIComponent(`/${creatorSlug}?mode=club`)}`}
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
  );
}
