import type { Dispatch, SetStateAction } from 'react';
import { api, type AlertTier, type AlertTierSound, type AlertTierStyle } from '../../lib/api';

const ALERT_STYLE_OPTIONS: { id: AlertTierStyle; label: string; swatch: string }[] = [
  { id: 'classic', label: 'კლასიკური', swatch: 'bg-[#c8312b]' },
  { id: 'emerald', label: 'მწვანე', swatch: 'bg-[#3f7d4e]' },
  { id: 'ember', label: 'ცეცხლი', swatch: 'bg-[#e65c2f]' },
  { id: 'purple', label: 'იისფერი', swatch: 'bg-[#7c3aed]' },
  { id: 'dark', label: 'Dark', swatch: 'bg-[#1b1614]' },
  { id: 'gold', label: 'ოქროსფერი', swatch: 'bg-[#d49617]' },
];

const ALERT_SOUND_OPTIONS: { id: AlertTierSound; label: string }[] = [
  { id: 'soft', label: 'მშვიდი' },
  { id: 'chime', label: 'ზარი' },
  { id: 'fanfare', label: 'ფანფარა' },
  { id: 'epic', label: 'ეპიკური' },
];

interface AlertTiersCardProps {
  alertTiers: AlertTier[];
  setAlertTiers: Dispatch<SetStateAction<AlertTier[]>>;
  onToast: (msg: string) => void;
}

export function AlertTiersCard({ alertTiers, setAlertTiers, onToast }: AlertTiersCardProps) {
  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] sm:p-[28px] flex flex-col gap-[18px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
        <div>
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px]">
            🎨 დონაციის დიზაინის დიაპაზონები (Alert Tiers)
          </h2>
          <p className="m-0 text-[#7a675b] text-[14px] mt-[4px]">
            სხვადასხვა თანხაზე განსხვავებული ფერი, ხმა, ბეჯი და ხანგრძლივობა სტრიმის ალერტზე.
          </p>
        </div>
        {alertTiers.length < 8 && (
          <button
            type="button"
            onClick={() => {
              const last = alertTiers[alertTiers.length - 1];
              const nextMin = last ? (last.maxGel ?? last.minGel) + 10 : 1;
              setAlertTiers((prev) => [
                ...prev,
                {
                  id: `tier-${Date.now()}`,
                  minGel: nextMin,
                  maxGel: null,
                  label: 'ახალი დიაპაზონი',
                  style: 'ember',
                  sound: 'fanfare',
                  durationSec: 8,
                },
              ]);
            }}
            className="self-start rounded-[999px] bg-[#fbe9cf] px-[14px] py-[8px] text-[13px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer"
          >
            + დიაპაზონის დამატება
          </button>
        )}
      </div>

      <div className="flex flex-col gap-[12px]">
        {alertTiers.map((tier, idx) => {
          const styleInfo =
            ALERT_STYLE_OPTIONS.find((o) => o.id === tier.style) ?? ALERT_STYLE_OPTIONS[0];
          return (
            <div
              key={tier.id}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[18px] p-[16px] flex flex-col gap-[12px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-[10px]">
                <div className="flex items-center gap-[8px]">
                  <span className={`size-[14px] rounded-full shrink-0 ${styleInfo.swatch}`} />
                  <span className="font-black text-[#2b1b14] text-[14px]">
                    {tier.minGel} ₾ {tier.maxGel ? `– ${tier.maxGel} ₾` : '+'}
                  </span>
                </div>
                <div className="flex items-center gap-[8px]">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.triggerTestAlert({ amountGel: tier.minGel });
                      onToast(`გაიგზავნა სატესტო ალერტი: ${tier.minGel} ₾ (${styleInfo.label})`);
                    }}
                    className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] px-[12px] py-[5px] text-[12px] font-bold text-[#2b1b14] cursor-pointer hover:border-[#c8312b]"
                  >
                    🧪 ტესტი
                  </button>
                  {alertTiers.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setAlertTiers((prev) => prev.filter((item) => item.id !== tier.id))
                      }
                      className="rounded-[999px] bg-[#fdecea] px-[12px] py-[5px] text-[12px] font-bold text-[#c8312b] cursor-pointer"
                    >
                      წაშლა
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-[10px]">
                <div className="flex flex-col gap-[4px]">
                  <span className="text-[11px] font-bold text-[#7a675b]">მინ. ₾</span>
                  <input
                    type="number"
                    min={1}
                    value={tier.minGel}
                    onChange={(e) => {
                      const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                      setAlertTiers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, minGel: val } : item))
                      );
                    }}
                    className="bg-white border border-[#e6d3b8] rounded-[12px] px-[10px] py-[7px] text-[13px] font-bold text-[#2b1b14] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-[4px]">
                  <span className="text-[11px] font-bold text-[#7a675b]">მაქს. ₾ (ცარიელი = +)</span>
                  <input
                    type="number"
                    min={tier.minGel}
                    value={tier.maxGel ?? ''}
                    placeholder="+"
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      const val = raw ? Math.max(tier.minGel, parseInt(raw, 10) || tier.minGel) : null;
                      setAlertTiers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, maxGel: val } : item))
                      );
                    }}
                    className="bg-white border border-[#e6d3b8] rounded-[12px] px-[10px] py-[7px] text-[13px] font-bold text-[#2b1b14] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-[4px] col-span-2 sm:col-span-1">
                  <span className="text-[11px] font-bold text-[#7a675b]">ბეჯი / სათაური</span>
                  <input
                    type="text"
                    maxLength={40}
                    value={tier.label}
                    onChange={(e) =>
                      setAlertTiers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    className="bg-white border border-[#e6d3b8] rounded-[12px] px-[10px] py-[7px] text-[13px] text-[#2b1b14] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-[4px]">
                  <span className="text-[11px] font-bold text-[#7a675b]">ხმა</span>
                  <select
                    value={tier.sound}
                    onChange={(e) =>
                      setAlertTiers((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, sound: e.target.value as AlertTierSound } : item
                        )
                      )
                    }
                    className="bg-white border border-[#e6d3b8] rounded-[12px] px-[10px] py-[7px] text-[13px] text-[#2b1b14] outline-none"
                  >
                    {ALERT_SOUND_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-[4px]">
                  <span className="text-[11px] font-bold text-[#7a675b]">დრო (წმ)</span>
                  <input
                    type="number"
                    min={3}
                    max={20}
                    value={tier.durationSec}
                    onChange={(e) => {
                      const val = Math.max(3, Math.min(20, parseInt(e.target.value, 10) || 6));
                      setAlertTiers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, durationSec: val } : item))
                      );
                    }}
                    className="bg-white border border-[#e6d3b8] rounded-[12px] px-[10px] py-[7px] text-[13px] font-bold text-[#2b1b14] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-[6px]">
                {ALERT_STYLE_OPTIONS.map((opt) => {
                  const active = tier.style === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setAlertTiers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, style: opt.id } : item))
                        )
                      }
                      className={`inline-flex items-center gap-[6px] rounded-[999px] px-[10px] py-[4px] text-[12px] font-bold cursor-pointer ${
                        active
                          ? 'bg-[#2b1b14] text-white'
                          : 'bg-white border border-[#e6d3b8] text-[#2b1b14]'
                      }`}
                    >
                      <span className={`size-[10px] rounded-full ${opt.swatch}`} />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
