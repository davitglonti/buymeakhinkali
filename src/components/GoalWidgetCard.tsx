import { SupraIllustration } from './SupraIllustration';
import { BrandEmoji, matchBrandEmojiForLabel } from '../utils/brandEmojis';
import { findSupraDish } from '../data/supraCatalog';
import type { GoalTheme } from '../lib/api';

export const GOAL_THEME_OPTIONS: {
  id: GoalTheme;
  label: string;
  description: string;
}[] = [
  { id: 'classic', label: 'კლასიკური', description: 'თბილი სუფრის ბარათი' },
  { id: 'dark', label: 'სტრიმერული Dark', description: 'მუქი ნეონ-გრაფით' },
  { id: 'gold', label: 'ოქროსფერი VIP', description: 'თამადის ოქროს სტილი' },
  { id: 'minimal', label: 'მინიმალური', description: 'გამჭვირვალე სუფთა ბარი' },
];

export function getGoalThemeLabel(theme: GoalTheme): string {
  return GOAL_THEME_OPTIONS.find((t) => t.id === theme)?.label ?? 'კლასიკური';
}

interface GoalWidgetCardProps {
  title: string;
  description?: string;
  currentAmount: number;
  targetAmount: number;
  unit: string;
  theme?: GoalTheme;
  compact?: boolean;
  showPercent?: boolean;
  isOverlay?: boolean;
}

export function GoalWidgetCard({
  title,
  description,
  currentAmount,
  targetAmount,
  unit,
  theme = 'classic',
  compact = false,
  showPercent = false,
  isOverlay = false,
}: GoalWidgetCardProps) {
  const safeTarget = Math.max(1, targetAmount);
  const safeCurrent = Math.max(0, currentAmount);
  const pct =
    safeCurrent > 0 ? Math.min(100, Math.max(4, Math.round((safeCurrent / safeTarget) * 100))) : 0;
  const unitLabel = unit?.trim() || 'ხინკალი';
  const dishIcon = unitLabel !== '₾' ? findSupraDish(unitLabel) : undefined;
  const reached = safeCurrent >= safeTarget;
  const cleanDescription = (description || '').trim();

  const styles =
    theme === 'dark'
      ? {
          card: `bg-[#1b1614]/95 border-2 border-[#3c2f29] text-white ${isOverlay ? 'shadow-[0_14px_36px_rgba(0,0,0,0.45)]' : ''}`,
          title: 'text-[#fff6e9]',
          amount: 'text-[#ffbe5c]',
          sub: 'text-[#c9b7a6]',
          track: 'bg-white/12',
          fill: reached
            ? 'bg-gradient-to-r from-[#3f9e5e] to-[#6be596]'
            : 'bg-gradient-to-r from-[#c8312b] via-[#e65c2f] to-[#f2a93b]',
        }
      : theme === 'gold'
        ? {
            card: `bg-gradient-to-br from-[#fffaf0] via-[#fff2d6] to-[#fde5ae] border-2 border-[#d49617] text-[#2b1b14] ${isOverlay ? 'shadow-[0_14px_36px_rgba(212,150,23,0.35)]' : ''}`,
            title: 'text-[#3d2608]',
            amount: 'text-[#b57909]',
            sub: 'text-[#7a5a24]',
            track: 'bg-[#e9cfa0]/75',
            fill: 'bg-gradient-to-r from-[#c98412] via-[#e6ab28] to-[#ffd166]',
          }
        : theme === 'minimal'
          ? {
              card: `bg-white/80 backdrop-blur-md border border-[#e6d3b8]/80 text-[#2b1b14] ${isOverlay ? 'shadow-[0_8px_24px_rgba(43,27,20,0.14)]' : ''}`,
              title: 'text-[#2b1b14]',
              amount: 'text-[#c8312b]',
              sub: 'text-[#7a675b]',
              track: 'bg-[#2b1b14]/10',
              fill: reached ? 'bg-[#3f7d4e]' : 'bg-[#c8312b]',
            }
          : {
              card: `bg-white/95 border-2 border-[#e6d3b8] text-[#2b1b14] ${isOverlay ? 'shadow-[0_12px_32px_rgba(43,27,20,0.22)]' : ''}`,
              title: 'text-[#2b1b14]',
              amount: 'text-[#c8312b]',
              sub: 'text-[#7a675b]',
              track: 'bg-[#fbe9cf]',
              fill: reached ? 'bg-[#3f7d4e]' : 'bg-[#c8312b]',
            };

  return (
    <div
      className={`w-full rounded-[18px] flex flex-col ${
        compact ? 'px-[16px] py-[12px] gap-[8px]' : 'px-[22px] py-[16px] gap-[10px]'
      } ${styles.card}`}
    >
      <div className="flex items-center justify-between gap-[12px]">
        <div className="flex items-center gap-[8px] min-w-0">
          {(() => {
            const matched = matchBrandEmojiForLabel(unitLabel) || matchBrandEmojiForLabel(title);
            if (matched) {
              return <BrandEmoji id={matched.id} size={compact ? 24 : 30} />;
            }
            if (dishIcon) {
              return <SupraIllustration id={dishIcon.id} size={compact ? 24 : 28} />;
            }
            return <BrandEmoji id="khinkali" size={compact ? 24 : 28} />;
          })()}
          <span
            className={`font-black truncate ${compact ? 'text-[14px]' : 'text-[17px]'} ${styles.title}`}
          >
            {title || 'ამ კვირის მიზანი'}
          </span>
          {reached && (
            <span className="shrink-0 rounded-[999px] bg-[#3f7d4e] text-white px-[7px] py-[1px] text-[10px] font-black">
              ✓
            </span>
          )}
        </div>
        <span
          className={`font-black whitespace-nowrap tabular-nums ${compact ? 'text-[14px]' : 'text-[17px]'} ${styles.amount}`}
        >
          {unitLabel === '₾'
            ? `${safeCurrent} / ${safeTarget} ₾`
            : `${safeCurrent} / ${safeTarget} ${unitLabel}`}
        </span>
      </div>

      {cleanDescription && !isOverlay && (
        <p className={`m-0 text-[12px] leading-relaxed line-clamp-2 ${styles.sub}`}>
          {cleanDescription}
        </p>
      )}

      <div className={`w-full rounded-[999px] overflow-hidden ${compact ? 'h-[10px]' : 'h-[16px]'} ${styles.track}`}>
        <div
          className={`h-full rounded-[999px] transition-all duration-500 ${styles.fill}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {showPercent && (
        <div className={`flex items-center justify-between text-[11px] font-bold tabular-nums ${styles.sub}`}>
          <span>{reached ? 'მიზანი შესრულებულია! 🎉' : `${pct}% შესრულებული`}</span>
          <span>
            {reached
              ? `+${safeCurrent - safeTarget} ${unitLabel}`
              : `დარჩა ${Math.max(0, safeTarget - safeCurrent)} ${unitLabel}`}
          </span>
        </div>
      )}
    </div>
  );
}
