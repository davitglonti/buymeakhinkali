import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CLUB_TIER_META, type ClubTierLevel } from '../utils/clubTier';

interface CreditMember {
  id: string;
  name: string;
  tierTitle: string;
  monthlyGel: number;
  level: ClubTierLevel;
  badge: string;
}

const PREVIEW_MEMBERS: CreditMember[] = [
  { id: 'p1', name: 'დავითი', tierTitle: 'VIP სუფრის წევრი', monthlyGel: 30, level: 'gold', badge: CLUB_TIER_META.gold.badge },
  { id: 'p2', name: 'მარიამი', tierTitle: 'VIP სუფრის წევრი', monthlyGel: 30, level: 'gold', badge: CLUB_TIER_META.gold.badge },
  { id: 'p3', name: 'გიორგი', tierTitle: 'ფანი', monthlyGel: 15, level: 'silver', badge: CLUB_TIER_META.silver.badge },
  { id: 'p4', name: 'ნინო', tierTitle: 'ფანი', monthlyGel: 15, level: 'silver', badge: CLUB_TIER_META.silver.badge },
  { id: 'p5', name: 'ლუკა', tierTitle: 'მეგობარი', monthlyGel: 5, level: 'bronze', badge: CLUB_TIER_META.bronze.badge },
  { id: 'p6', name: 'ანა', tierTitle: 'მეგობარი', monthlyGel: 5, level: 'bronze', badge: CLUB_TIER_META.bronze.badge },
];

export function OverlayCreditsPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const key = searchParams.get('key') || '';
  const preview = searchParams.get('preview') === '1';

  const [creatorName, setCreatorName] = useState(preview ? 'სტრიმერი' : '');
  const [members, setMembers] = useState<CreditMember[]>(preview ? PREVIEW_MEMBERS : []);

  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'transparent';
    return () => {
      document.body.style.backgroundColor = prevBg;
    };
  }, []);

  useEffect(() => {
    if (preview || !slug) return;
    const load = () => {
      fetch(
        `/api/overlay/${encodeURIComponent(slug)}/credits?key=${encodeURIComponent(key)}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data) return;
          setCreatorName(data.creatorName || slug);
          setMembers(Array.isArray(data.members) ? data.members : []);
        })
        .catch(() => {});
    };
    load();
    const id = window.setInterval(load, 30000);
    return () => window.clearInterval(id);
  }, [slug, key, preview]);

  const gold = members.filter((m) => m.level === 'gold');
  const silver = members.filter((m) => m.level === 'silver');
  const bronze = members.filter((m) => m.level === 'bronze');

  const durationSec = Math.max(14, members.length * 2.2);

  if (members.length === 0 && !preview) {
    return (
      <div className="w-screen h-screen bg-transparent flex items-center justify-center p-[24px]">
        <div className="rounded-[24px] bg-[#2b1b14]/85 border border-[#e6d3b8]/40 px-[28px] py-[18px] text-center text-white">
          <p className="m-0 font-black text-[18px]">ხინკლის კლუბის ტიტრები</p>
          <p className="m-0 mt-[4px] text-[13px] text-[#ffe3df]">
            ჯერ აქტიური წევრები არ არიან
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-transparent overflow-hidden relative flex items-center justify-center">
      <div
        className="w-full max-w-[520px] px-[24px] flex flex-col items-center gap-[28px] text-center bmak-credits-roll"
        style={{ animationDuration: `${durationSec}s` }}
      >
        <div className="flex flex-col items-center gap-[6px]">
          <img src="/assets/khinkali-hero-150.svg" alt="" className="size-[72px]" />
          <h1 className="m-0 font-black text-[30px] text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.65)]">
            მადლობა მხარდაჭერისთვის!
          </h1>
          <p className="m-0 text-[16px] font-bold text-[#ffd166] drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
            {creatorName ? `${creatorName} · ხინკლის კლუბი` : 'ხინკლის კლუბი'}
          </p>
        </div>

        {gold.length > 0 && (
          <div className="w-full flex flex-col items-center gap-[10px]">
            <span className="inline-flex items-center rounded-[999px] bg-gradient-to-r from-[#fff3d6] to-[#ffd166] text-[#6e4803] px-[14px] py-[4px] text-[13px] font-black shadow">
              🥇 VIP სუფრის წევრები
            </span>
            {gold.map((m) => (
              <p
                key={m.id}
                className="m-0 font-black text-[26px] text-[#ffd166] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
              >
                {m.name}
              </p>
            ))}
          </div>
        )}

        {silver.length > 0 && (
          <div className="w-full flex flex-col items-center gap-[8px]">
            <span className="inline-flex items-center rounded-[999px] bg-[#eef2f6] text-[#334155] px-[14px] py-[4px] text-[13px] font-black shadow">
              🥈 ფანები
            </span>
            {silver.map((m) => (
              <p
                key={m.id}
                className="m-0 font-extrabold text-[22px] text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
              >
                {m.name}
              </p>
            ))}
          </div>
        )}

        {bronze.length > 0 && (
          <div className="w-full flex flex-col items-center gap-[6px]">
            <span className="inline-flex items-center rounded-[999px] bg-[#f7ebe1] text-[#8a4f1f] px-[14px] py-[4px] text-[13px] font-black shadow">
              🥉 მეგობრები
            </span>
            {bronze.map((m) => (
              <p
                key={m.id}
                className="m-0 font-bold text-[19px] text-[#fbe9cf] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
              >
                {m.name}
              </p>
            ))}
          </div>
        )}

        <p className="m-0 pt-[16px] text-[14px] font-bold text-white/80 drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
          buymeakhinkali.ge/{slug || 'stream'}
        </p>
      </div>
    </div>
  );
}
