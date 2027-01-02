import { SupraIllustration } from '../SupraIllustration';
import {
  findSupraDish,
  SUPRA_CATEGORIES,
  SUPRA_DISHES,
  type SupraCategory,
  type SupraDish,
  type SupraDishId,
} from '../../data/supraCatalog';
import { computeMinDishQty } from '../../utils/donationLimits';
import type { ApiCreator } from '../../lib/api';

interface OnceTabContentProps {
  creator: ApiCreator;
  minDonationGel: number;
  minKhinkaliCount: number;
  presetCounts: number[];
  selectedPreset: number | 'custom' | 'supra' | 'customTier';
  onSelectPreset: (preset: number | 'custom' | 'supra' | 'customTier') => void;
  customCount: string;
  onCustomCountChange: (value: string) => void;
  selectedCustomTierId: string | null;
  onSelectCustomTierId: (id: string) => void;
  supraCategory: 'all' | SupraCategory;
  onSelectSupraCategory: (cat: 'all' | SupraCategory) => void;
  selectedDishId: SupraDishId;
  onSelectDishId: (id: SupraDishId) => void;
  selectedDish: SupraDish;
  selectedDishUnitGel: number;
  selectedDishMinQty: number;
  dishQtyPresets: number[];
  dishQty: number;
  dishQtyInput: string;
  onSetDishQty: (qty: number) => void;
  onSetDishQtyInput: (value: string) => void;
}

export function OnceTabContent({
  creator,
  minDonationGel,
  minKhinkaliCount,
  presetCounts,
  selectedPreset,
  onSelectPreset,
  customCount,
  onCustomCountChange,
  selectedCustomTierId,
  onSelectCustomTierId,
  supraCategory,
  onSelectSupraCategory,
  selectedDishId,
  onSelectDishId,
  selectedDish,
  selectedDishUnitGel,
  selectedDishMinQty,
  dishQtyPresets,
  dishQty,
  dishQtyInput,
  onSetDishQty,
  onSetDishQtyInput,
}: OnceTabContentProps) {
  return (
    <>
      <p className="hidden lg:block m-0 font-normal text-[#7a675b] text-[16px] leading-normal tabular-nums">
        1 ხინკალი = {creator.khinkaliPrice} ₾
        {minDonationGel > creator.khinkaliPrice && (
          <span className="text-[#c8312b] font-bold">
            {' '}
            · მინიმუმ {minDonationGel} ₾ ({minKhinkaliCount} ცალი)
          </span>
        )}
      </p>
      {minDonationGel > creator.khinkaliPrice && (
        <p className="lg:hidden m-0 font-bold text-[#c8312b] text-[13px] leading-normal tabular-nums">
          მინიმალური მხარდაჭერა: {minDonationGel} ₾ ({minKhinkaliCount} ხინკალი)
        </p>
      )}

      {/* Equal-height Amounts */}
      <div className="flex gap-[8px] lg:gap-[10px] items-stretch w-full">
        {presetCounts.map((num) => {
          const active = selectedPreset === num;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onSelectPreset(num)}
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
          onClick={() => onSelectPreset('custom')}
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
          <label className="font-bold text-[#2b1b14] text-[14px] tabular-nums">
            ხინკლის რაოდენობა
            {minKhinkaliCount > 1 && (
              <span className="font-normal text-[#7a675b]"> (მინ. {minKhinkaliCount})</span>
            )}
          </label>
          <input
            type="number"
            min={minKhinkaliCount}
            value={customCount}
            onChange={(e) => onCustomCountChange(e.target.value)}
            onBlur={() => {
              const parsed = parseInt(customCount, 10);
              if (Number.isNaN(parsed) || parsed < minKhinkaliCount) {
                onCustomCountChange(String(minKhinkaliCount));
              }
            }}
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[16px] text-[#2b1b14] outline-none focus:border-[#c8312b] tabular-nums"
          />
        </div>
      )}

      {/* Creator Custom Menu */}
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
              const belowMin = tierPrice < minDonationGel;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={belowMin}
                  onClick={() => {
                    if (belowMin) return;
                    onSelectPreset('customTier');
                    onSelectCustomTierId(tier.id);
                  }}
                  className={`flex items-start gap-[8px] p-[11px] rounded-[14px] text-left transition-all duration-200 ${
                    belowMin
                      ? 'bg-[#f5eee4]/70 border border-[#e6d3b8] opacity-60 cursor-not-allowed'
                      : active
                        ? 'bg-[#fdecea] border-2 border-[#c8312b] scale-[1.02] shadow-[0_8px_20px_rgba(200,49,43,0.14)] cursor-pointer'
                        : 'bg-[#fffdf9] border border-[#e6d3b8] hover:border-[#d9c3a5] hover:-translate-y-[2px] hover:shadow-[0_10px_24px_rgba(43,27,20,0.08)] active:scale-[0.98] cursor-pointer'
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
                        {belowMin ? `მინ. ${minDonationGel} ₾` : `${tier.khinkaliCount} ცალი`}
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
                onClick={() => onSelectSupraCategory(cat.id)}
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
            const dishMinQty = computeMinDishQty(minDonationGel, dishPrice);
            return (
              <button
                key={dish.id}
                type="button"
                onClick={() => {
                  onSelectPreset('supra');
                  onSelectDishId(dish.id);
                  const nextQty = Math.max(
                    dishMinQty,
                    selectedDishId === dish.id ? dishQty : dishMinQty
                  );
                  onSetDishQty(nextQty);
                  onSetDishQtyInput(String(nextQty));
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
                  {dishMinQty > 1 ? `${dishMinQty}× · ${dishPrice * dishMinQty} ₾` : `${dishPrice} ₾`}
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
                <p className="m-0 text-[12px] text-[#7a675b] tabular-nums">
                  {selectedDishUnitGel} ₾ / ცალი
                  {selectedDishMinQty > 1 ? ` · მინ. ${selectedDishMinQty}×` : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-[5px] shrink-0">
              {dishQtyPresets.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    onSetDishQty(q);
                    onSetDishQtyInput(String(q));
                  }}
                  className={`size-[30px] rounded-full font-bold text-[12px] transition-colors tabular-nums ${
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
                min={selectedDishMinQty}
                max={999}
                inputMode="numeric"
                aria-label="სუფრის კერძის რაოდენობა"
                value={dishQtyInput}
                onChange={(e) => {
                  const raw = e.target.value;
                  onSetDishQtyInput(raw);
                  const parsed = parseInt(raw, 10);
                  if (!Number.isNaN(parsed) && parsed >= selectedDishMinQty) {
                    onSetDishQty(Math.min(999, parsed));
                  }
                }}
                onBlur={() => {
                  const parsed = parseInt(dishQtyInput, 10);
                  const clamped =
                    Number.isNaN(parsed) || parsed < selectedDishMinQty
                      ? selectedDishMinQty
                      : Math.min(999, parsed);
                  onSetDishQty(clamped);
                  onSetDishQtyInput(String(clamped));
                }}
                placeholder="სხვა"
                className={`w-[54px] h-[30px] rounded-full bg-white text-center font-bold text-[12px] text-[#2b1b14] outline-none transition-colors px-[6px] tabular-nums ${
                  !dishQtyPresets.includes(dishQty)
                    ? 'border-2 border-[#c8312b] text-[#c8312b]'
                    : 'border border-[#e6d3b8] focus:border-[#c8312b]'
                }`}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
