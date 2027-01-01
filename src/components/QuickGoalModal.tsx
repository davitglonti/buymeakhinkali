import React, { useEffect, useState } from 'react';
import { Button } from './Button';
import { GOAL_THEME_OPTIONS, GoalWidgetCard } from './GoalWidgetCard';
import { api, type ApiGoal, type GoalTheme } from '../lib/api';

const UNIT_PRESETS = ['ხინკალი', 'ხაჭაპური', 'ლობიანი', 'მწვადი', 'ჭაჭა', '₾'] as const;
const AMOUNT_PRESETS = ['20', '40', '100', '250'] as const;
const TITLE_PRESETS = [
  'ახალი მიკროფონისთვის',
  'სტრიმის კამერისთვის',
  'ამ კვირის მიზანი',
] as const;

interface QuickGoalModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (goals: ApiGoal[], created: ApiGoal | null) => void;
  defaultIsPrimary?: boolean;
}

export function QuickGoalModal({
  open,
  onClose,
  onCreated,
  defaultIsPrimary = true,
}: QuickGoalModalProps) {
  const [title, setTitle] = useState('');
  const [targetInput, setTargetInput] = useState('40');
  const [unit, setUnit] = useState('ხინკალი');
  const [startingInput, setStartingInput] = useState('0');
  const [theme, setTheme] = useState<GoalTheme>('classic');
  const [isPrimary, setIsPrimary] = useState(defaultIsPrimary);
  const [showMore, setShowMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setTargetInput('40');
    setUnit('ხინკალი');
    setStartingInput('0');
    setTheme('classic');
    setIsPrimary(defaultIsPrimary);
    setShowMore(false);
    setError(null);
  }, [open, defaultIsPrimary]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const previewTarget = Math.max(1, parseInt(targetInput, 10) || 40);
  const previewStarting = Math.max(0, parseInt(startingInput, 10) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError('მიუთითე მიზნის სათაური (მინიმუმ 2 სიმბოლო)');
      return;
    }
    const targetAmount = parseInt(targetInput, 10);
    if (!Number.isFinite(targetAmount) || targetAmount < 1 || targetAmount > 100000) {
      setError('რაოდენობა უნდა იყოს 1-დან 100,000-მდე');
      return;
    }
    const startingAmount = Math.max(0, Math.min(100000, parseInt(startingInput, 10) || 0));

    setSaving(true);
    setError(null);
    try {
      const res = await api.createGoal({
        title: trimmedTitle,
        targetAmount,
        unit: unit.trim() || 'ხინკალი',
        theme,
        startingAmount,
        isPrimary,
      });
      const created = res.goals[res.goals.length - 1] ?? null;
      onCreated(res.goals, created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'მიზნის შექმნა ვერ მოხერხდა');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2b1b14]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-[16px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-goal-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[520px] max-h-[92dvh] overflow-y-auto bg-white border border-[#e6d3b8] rounded-t-[24px] sm:rounded-[24px] p-[20px] sm:p-[24px] flex flex-col gap-[16px] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-[12px]">
          <div>
            <h2 id="quick-goal-title" className="m-0 font-black text-[#2b1b14] text-[20px]">
              🎯 ახალი მიზანი
            </h2>
            <p className="m-0 text-[13px] text-[#7a675b]">
              შეავსე 2 ველი და მზადაა — გვერდიდან გასვლა არ გჭირდება.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="დახურვა"
            className="size-[34px] rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] text-[#2b1b14] font-bold text-[15px] cursor-pointer shrink-0 flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="bg-[#fdecea] border border-[#c8312b]/30 text-[#c8312b] rounded-[12px] px-[14px] py-[10px] text-[13px] font-bold">
            {error}
          </div>
        )}

        {/* 1. Title */}
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="quick-goal-name" className="font-bold text-[#2b1b14] text-[13px]">
            რისთვის აგროვებ?
          </label>
          <input
            id="quick-goal-name"
            type="text"
            autoFocus
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="მაგ. ახალი მიკროფონისთვის"
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[11px] text-[15px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
          />
          <div className="flex flex-wrap gap-[5px]">
            {TITLE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTitle(preset)}
                className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] hover:border-[#c8312b]/60 px-[10px] py-[3px] text-[12px] font-bold text-[#7a675b] hover:text-[#2b1b14] cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Target & Unit side by side */}
        <div className="grid grid-cols-5 gap-[10px] items-start">
          <div className="col-span-2 flex flex-col gap-[6px]">
            <label htmlFor="quick-goal-target" className="font-bold text-[#2b1b14] text-[13px]">
              რამდენი
            </label>
            <input
              id="quick-goal-target"
              type="text"
              inputMode="numeric"
              value={targetInput}
              onChange={(e) =>
                setTargetInput(e.target.value.replace(/[^\d]/g, '').slice(0, 6))
              }
              placeholder="40"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[10px] text-[18px] font-black text-[#c8312b] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="col-span-3 flex flex-col gap-[6px]">
            <label htmlFor="quick-goal-unit" className="font-bold text-[#2b1b14] text-[13px]">
              ერთეული
            </label>
            <select
              id="quick-goal-unit"
              value={UNIT_PRESETS.includes(unit as (typeof UNIT_PRESETS)[number]) ? unit : 'ხინკალი'}
              onChange={(e) => setUnit(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[12px] py-[12px] text-[15px] font-bold text-[#2b1b14] outline-none focus:border-[#c8312b]"
            >
              {UNIT_PRESETS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-[5px] -mt-[8px]">
          {AMOUNT_PRESETS.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setTargetInput(num)}
              className={`rounded-[999px] px-[10px] py-[3px] text-[12px] font-bold cursor-pointer ${
                targetInput === num
                  ? 'bg-[#c8312b] text-white'
                  : 'bg-[#fff6e9] text-[#2b1b14] border border-[#e6d3b8]'
              }`}
            >
              {num}
            </button>
          ))}
        </div>

        {/* Mini live preview */}
        <div className="rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[12px]">
          <GoalWidgetCard
            title={title.trim() || 'ახალი მიკროფონისთვის'}
            currentAmount={previewStarting}
            targetAmount={previewTarget}
            unit={unit.trim() || 'ხინკალი'}
            theme={theme}
            compact
            showPercent
          />
        </div>

        {/* Collapsible extra options */}
        <div className="flex flex-col gap-[10px]">
          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="self-start inline-flex items-center gap-[6px] text-[13px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0 p-0 cursor-pointer"
          >
            <span>{showMore ? '▾' : '▸'}</span>
            <span>დამატებითი პარამეტრები (თემა, საწყისი ნაშთი)</span>
          </button>

          {showMore && (
            <div className="flex flex-col gap-[12px] rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[14px]">
              <div className="flex flex-col gap-[6px]">
                <label htmlFor="quick-goal-start" className="font-bold text-[#2b1b14] text-[13px]">
                  საწყისი ნაშთი
                </label>
                <input
                  id="quick-goal-start"
                  type="text"
                  inputMode="numeric"
                  value={startingInput}
                  onChange={(e) =>
                    setStartingInput(e.target.value.replace(/[^\d]/g, '').slice(0, 6))
                  }
                  placeholder="0"
                  className="bg-white border border-[#e6d3b8] rounded-[12px] px-[12px] py-[9px] text-[14px] font-bold text-[#2b1b14] outline-none focus:border-[#c8312b]"
                />
              </div>

              <div className="flex flex-col gap-[6px]">
                <span className="font-bold text-[#2b1b14] text-[13px]">OBS დიზაინის თემა</span>
                <div className="grid grid-cols-2 gap-[8px]">
                  {GOAL_THEME_OPTIONS.map((opt) => {
                    const active = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTheme(opt.id)}
                        className={`rounded-[12px] px-[10px] py-[8px] text-left cursor-pointer text-[12px] font-bold ${
                          active
                            ? 'bg-[#fdecea] border-2 border-[#c8312b] text-[#c8312b]'
                            : 'bg-white border border-[#e6d3b8] text-[#2b1b14]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="inline-flex items-center gap-[8px] text-[13px] font-bold text-[#2b1b14] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                  className="accent-[#c8312b] size-[15px]"
                />
                მთავარ მიზნად დაყენება
              </label>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-[10px] pt-[2px]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[999px] px-[16px] py-[10px] text-[14px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0 cursor-pointer"
          >
            გაუქმება
          </button>
          <Button type="submit" disabled={saving}>
            {saving ? 'ინახება...' : 'მიზნის შექმნა'}
          </Button>
        </div>
      </form>
    </div>
  );
}
