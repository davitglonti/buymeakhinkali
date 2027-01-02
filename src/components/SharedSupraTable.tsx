import { useMemo, useState } from 'react';
import type { ApiSupporter } from '../lib/api';
import { SupraIllustration } from './SupraIllustration';
import { findSupraDish, type SupraDishId } from '../data/supraCatalog';

interface SharedSupraTableProps {
  supporters: ApiSupporter[];
  tableSize?: number;
}

interface SupraEntry {
  id: string;
  senderName: string;
  dishId: SupraDishId | null;
  label: string;
  amountGel: number;
}

function resolveSupraEntry(s: ApiSupporter): SupraEntry {
  const rawLabel = (s.tierLabel || '').trim();
  const isClub =
    rawLabel.startsWith('👑') ||
    rawLabel.includes('კლუბ') ||
    rawLabel.includes('სუფრის წევრი');
  const dish = !isClub && rawLabel ? findSupraDish(rawLabel) : undefined;
  const label = dish
    ? dish.name
    : rawLabel && !isClub
      ? rawLabel.replace(/\s*\([^)]*\)\s*$/u, '').trim()
      : `${s.count || 1} ხინკალი`;
  return {
    id: s.id,
    senderName: s.name || 'ანონიმური',
    dishId: dish ? dish.id : null,
    label,
    amountGel: s.amountGel,
  };
}

export function SharedSupraTable({ supporters, tableSize = 10 }: SharedSupraTableProps) {
  const entries = useMemo(
    () => supporters.slice(0, tableSize).map(resolveSupraEntry),
    [supporters, tableSize]
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (entries.length === 0) return null;

  const filled = entries.length;
  const progressPct = Math.min(100, Math.round((filled / tableSize) * 100));
  const isFull = filled >= tableSize;
  const activeEntry = entries.find((e) => e.id === selectedId) ?? entries[0];

  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[18px] sm:p-[20px] md:px-[32px] md:py-[24px] flex flex-col gap-[12px] w-full">
      <div className="flex flex-wrap items-center justify-between gap-[8px]">
        <div className="flex items-center gap-[8px]">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[18px] md:text-[20px] leading-normal">
            საერთო სუფრა
          </h2>
          {isFull && (
            <span className="inline-flex items-center rounded-[999px] bg-[#e3f2e7] text-[#2b5b36] px-[9px] py-[2px] text-[11px] font-black">
              გაიშალა!
            </span>
          )}
        </div>
        <span className="text-[12px] sm:text-[13px] font-bold text-[#7a675b] tabular-nums">
          {filled} / {tableSize} კერძი
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-[6px] rounded-[999px] bg-[#fbe9cf] overflow-hidden">
        <div
          className={`h-full rounded-[999px] transition-all duration-300 ${
            isFull
              ? 'bg-gradient-to-r from-[#3f7d4e] to-[#5aa36b]'
              : 'bg-gradient-to-r from-[#c8312b] to-[#f2a93b]'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Compact linen table strip */}
      <div className="w-full rounded-[18px] bg-[#fffaf0] border border-[#e6d3b8]/80 px-[10px] py-[10px] flex flex-wrap items-center justify-center sm:justify-start gap-[8px]">
        {entries.map((entry) => {
          const isSelected = activeEntry?.id === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelectedId(entry.id)}
              title={`${entry.senderName} · ${entry.label}`}
              aria-label={`${entry.senderName}: ${entry.label}`}
              className={`size-[44px] sm:size-[48px] rounded-[14px] flex items-center justify-center p-[5px] cursor-pointer transition-all border ${
                isSelected
                  ? 'bg-[#fbe9cf] border-[#c8312b] scale-[1.06] shadow-[0_4px_12px_rgba(200,49,43,0.16)]'
                  : 'bg-white border-[#e6d3b8] hover:border-[#d49617]/70 hover:-translate-y-[1px]'
              }`}
            >
              {entry.dishId ? (
                <SupraIllustration id={entry.dishId} size={34} />
              ) : (
                <img
                  src="/assets/khinkali-hero-150.svg"
                  alt=""
                  className="size-[30px] block object-contain"
                />
              )}
            </button>
          );
        })}

        {/* Remaining empty seats preview (subtle) */}
        {Array.from({ length: Math.max(0, tableSize - filled) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            aria-hidden="true"
            className="size-[44px] sm:size-[48px] rounded-[14px] border border-dashed border-[#e6d3b8] bg-[#fff6e9]/50"
          />
        ))}
      </div>

      {/* Active dish caption */}
      {activeEntry && (
        <div className="flex items-center justify-between gap-[10px] text-[12.5px] sm:text-[13px] text-[#7a675b] px-[2px]">
          <span className="truncate">
            <strong className="text-[#2b1b14]">{activeEntry.senderName}</strong> · {activeEntry.label}
          </span>
          <span className="shrink-0 font-black text-[#c8312b] tabular-nums">
            {activeEntry.amountGel} ₾
          </span>
        </div>
      )}
    </div>
  );
}
