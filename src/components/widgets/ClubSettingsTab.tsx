import type { Dispatch, SetStateAction } from 'react';
import type { ApiMembershipTier } from '../../lib/api';

interface ClubSettingsTabProps {
  membershipEnabled: boolean;
  onMembershipEnabledChange: (checked: boolean) => void;
  membershipTiers: ApiMembershipTier[];
  setMembershipTiers: Dispatch<SetStateAction<ApiMembershipTier[]>>;
  membershipPriceInputs: Record<string, string>;
  setMembershipPriceInputs: Dispatch<SetStateAction<Record<string, string>>>;
}

export function ClubSettingsTab({
  membershipEnabled,
  onMembershipEnabledChange,
  membershipTiers,
  setMembershipTiers,
  membershipPriceInputs,
  setMembershipPriceInputs,
}: ClubSettingsTabProps) {
  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[22px] sm:p-[28px] flex flex-col gap-[18px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
        <div>
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            👑 ხინკლის კლუბი (ყოველთვიური გამოწერა)
          </h2>
          <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
            სტაბილური ყოველთვიური მხარდაჭერა (
            {membershipTiers
              .map((t) => `${membershipPriceInputs[t.id] || t.monthlyGel} ₾`)
              .join(' / ') || '5 ₾ / 15 ₾ / 30 ₾'}{' '}
            თვეში) „კლუბის წევრის“ ბეჯით.
          </p>
        </div>
        <label className="inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
          <input
            type="checkbox"
            checked={membershipEnabled}
            onChange={(e) => onMembershipEnabledChange(e.target.checked)}
            className="size-[16px] accent-[#c8312b]"
          />
          კლუბი ჩართულია
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-[14px]">
        {membershipTiers.map((tier, idx) => (
          <div
            key={tier.id}
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[16px] flex flex-col gap-[10px]"
          >
            <input
              type="text"
              value={tier.title}
              onChange={(e) =>
                setMembershipTiers((prev) =>
                  prev.map((t, i) => (i === idx ? { ...t, title: e.target.value } : t))
                )
              }
              className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[8px] font-bold text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
            <div className="flex items-center gap-[8px]">
              <input
                type="text"
                inputMode="numeric"
                aria-label={`${tier.title} ფასი ლარში`}
                value={membershipPriceInputs[tier.id] ?? String(tier.monthlyGel)}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 4);
                  setMembershipPriceInputs((prev) => ({ ...prev, [tier.id]: digits }));
                  const num = parseInt(digits, 10);
                  if (num >= 1 && num <= 1000) {
                    setMembershipTiers((prev) =>
                      prev.map((t, i) => (i === idx ? { ...t, monthlyGel: num } : t))
                    );
                  }
                }}
                onBlur={() => {
                  const raw = membershipPriceInputs[tier.id] ?? '';
                  const num = parseInt(raw, 10);
                  const safe =
                    Number.isFinite(num) && num >= 1 ? Math.min(1000, num) : tier.monthlyGel;
                  setMembershipPriceInputs((prev) => ({ ...prev, [tier.id]: String(safe) }));
                  setMembershipTiers((prev) =>
                    prev.map((t, i) => (i === idx ? { ...t, monthlyGel: safe } : t))
                  );
                }}
                placeholder="მაგ. 15"
                className="w-[100px] bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[8px] font-bold text-[15px] text-[#c8312b] outline-none focus:border-[#c8312b]"
              />
              <span className="text-[13px] font-bold text-[#7a675b]">₾ / თვეში</span>
            </div>
            <textarea
              value={tier.perk}
              onChange={(e) =>
                setMembershipTiers((prev) =>
                  prev.map((t, i) => (i === idx ? { ...t, perk: e.target.value } : t))
                )
              }
              rows={2}
              className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[8px] text-[13px] text-[#7a675b] outline-none resize-none focus:border-[#c8312b]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
