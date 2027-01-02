import { GoalWidgetCard } from '../GoalWidgetCard';
import { SupraIllustration } from '../SupraIllustration';
import { SharedSupraTable } from '../SharedSupraTable';
import { TopDonorsCard } from '../TopDonorsCard';
import { renderMessageWithEmojis } from '../../utils/brandEmojis';
import { CLUB_TIER_META, getClubTierLevel } from '../../utils/clubTier';
import type {
  ApiCreator,
  ApiGoal,
  ApiPublicMember,
  ApiSupporter,
  ApiTopDonor,
} from '../../lib/api';

interface CreatorCommunitySectionProps {
  creator: ApiCreator;
  socialLinks: Array<{ label: string; url: string }>;
  creatorGoals: ApiGoal[];
  hasGoal: boolean;
  activeTamada: {
    id: string;
    name: string;
    amountGel: number;
    message: string;
    tierLabel: string;
    createdAt: string;
  } | null;
  supporters: ApiSupporter[];
  topDonors: ApiTopDonor[];
  weeklyTopDonors: ApiTopDonor[];
  members: ApiPublicMember[];
}

export function CreatorCommunitySection({
  creator,
  socialLinks,
  creatorGoals,
  hasGoal,
  activeTamada,
  supporters,
  topDonors,
  weeklyTopDonors,
  members,
}: CreatorCommunitySectionProps) {
  return (
    <>
      {/* About + Weekly Goal Card */}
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

      {/* Shared Supra Table */}
      <SharedSupraTable supporters={supporters} tableSize={10} />

      {/* Top Donors / Weekly Tamada Throne Leaderboard */}
      <TopDonorsCard donors={topDonors} weeklyDonors={weeklyTopDonors} limit={5} />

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
    </>
  );
}
