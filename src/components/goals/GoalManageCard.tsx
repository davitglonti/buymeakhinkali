import { GoalWidgetCard, getGoalThemeLabel } from '../GoalWidgetCard';
import type { ApiGoal } from '../../lib/api';

interface GoalManageCardProps {
  goal: ApiGoal;
  obsUrl: string;
  isBusy: boolean;
  copied: boolean;
  onCopy: (id: string, url: string) => void;
  onEdit: (goal: ApiGoal) => void;
  onSetPrimary: (id: string) => void;
  onReset: (goal: ApiGoal) => void;
  onToggleActive: (goal: ApiGoal) => void;
  onDelete: (goal: ApiGoal) => void;
}

export function GoalManageCard({
  goal: g,
  obsUrl,
  isBusy,
  copied,
  onCopy,
  onEdit,
  onSetPrimary,
  onReset,
  onToggleActive,
  onDelete,
}: GoalManageCardProps) {
  return (
    <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] flex flex-col gap-[14px]">
      <div className="flex flex-wrap items-center justify-between gap-[8px]">
        <div className="flex flex-wrap items-center gap-[6px]">
          {g.isPrimary && g.isActive && (
            <span className="rounded-[999px] bg-[#fff3d6] border border-[#d49617]/50 text-[#9c6908] px-[10px] py-[3px] text-[11px] font-black">
              ⭐ მთავარი
            </span>
          )}
          <span className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] text-[#7a675b] px-[10px] py-[3px] text-[11px] font-bold">
            {getGoalThemeLabel(g.theme)}
          </span>
          {!g.isActive && (
            <span className="rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] px-[10px] py-[3px] text-[11px] font-bold">
              დასრულებული
            </span>
          )}
        </div>
        <span className="text-[12px] font-bold text-[#7a675b] tabular-nums">
          {g.progressPct}%
        </span>
      </div>

      <GoalWidgetCard
        title={g.title}
        description={g.description}
        currentAmount={g.currentAmount}
        targetAmount={g.targetAmount}
        unit={g.unit}
        theme={g.theme}
        compact
        showPercent
      />

      {g.isActive && (
        <div className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] p-[12px] flex flex-col gap-[8px]">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="text-[12px] font-bold text-[#2b1b14]">
              OBS Goal ბმული (600 × 120)
            </span>
            <a
              href={obsUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[12px] font-bold text-[#c8312b] no-underline hover:underline"
            >
              გახსნა ↗
            </a>
          </div>
          <div className="flex items-center gap-[8px]">
            <input
              readOnly
              value={obsUrl}
              className="flex-1 bg-white border border-[#e6d3b8] rounded-[12px] px-[10px] py-[7px] text-[12px] text-[#7a675b] outline-none min-w-0"
            />
            <button
              type="button"
              onClick={() => onCopy(g.id, obsUrl)}
              className="rounded-[999px] bg-[#fbe9cf] px-[12px] py-[7px] text-[12px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer shrink-0"
            >
              {copied ? 'დაკოპირდა ✓' : 'კოპირება'}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-[8px] pt-[2px]">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onEdit(g)}
          className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] hover:border-[#c8312b] px-[12px] py-[6px] text-[12px] font-bold text-[#2b1b14] cursor-pointer"
        >
          რედაქტირება
        </button>
        {g.isActive && !g.isPrimary && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onSetPrimary(g.id)}
            className="rounded-[999px] bg-[#fff3d6] border border-[#d49617]/50 px-[12px] py-[6px] text-[12px] font-bold text-[#9c6908] cursor-pointer"
          >
            ⭐ მთავარზე დაყენება
          </button>
        )}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onReset(g)}
          className="rounded-[999px] bg-white border border-[#e6d3b8] px-[12px] py-[6px] text-[12px] font-bold text-[#7a675b] hover:text-[#2b1b14] cursor-pointer"
        >
          განულება
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onToggleActive(g)}
          className="rounded-[999px] bg-white border border-[#e6d3b8] px-[12px] py-[6px] text-[12px] font-bold text-[#3f7d4e] cursor-pointer"
        >
          {g.isActive ? 'დასრულება' : 'აღდგენა'}
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onDelete(g)}
          className="rounded-[999px] bg-[#fdecea] px-[12px] py-[6px] text-[12px] font-bold text-[#c8312b] cursor-pointer ml-auto"
        >
          წაშლა
        </button>
      </div>
    </div>
  );
}
