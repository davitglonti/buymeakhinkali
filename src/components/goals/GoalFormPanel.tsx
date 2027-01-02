import React from 'react';
import { Button } from '../Button';
import {
  GOAL_THEME_OPTIONS,
  GoalWidgetCard,
  getGoalThemeLabel,
} from '../GoalWidgetCard';
import type { GoalTheme } from '../../lib/api';

const UNIT_PRESETS = ['ხინკალი', 'ხაჭაპური', 'ლობიანი', 'მწვადი', 'ჭაჭა', '₾'] as const;
const AMOUNT_PRESETS = ['20', '40', '100', '250', '500'] as const;
const TITLE_PRESETS = [
  'ახალი მიკროფონისთვის',
  'სტრიმის კამერისთვის',
  'ამ კვირის მიზანი',
  'ახალი ვიდეოს ბიუჯეტი',
] as const;

interface GoalFormPanelProps {
  editingGoalId: string | null;
  title: string;
  onTitleChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  targetInput: string;
  onTargetInputChange: (value: string) => void;
  unit: string;
  onUnitChange: (value: string) => void;
  theme: GoalTheme;
  onThemeChange: (theme: GoalTheme) => void;
  isPrimary: boolean;
  onIsPrimaryChange: (checked: boolean) => void;
  showAdvanced: boolean;
  onToggleAdvanced: () => void;
  previewCurrent: number;
  previewTarget: number;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export function GoalFormPanel({
  editingGoalId,
  title,
  onTitleChange,
  description,
  onDescriptionChange,
  targetInput,
  onTargetInputChange,
  unit,
  onUnitChange,
  theme,
  onThemeChange,
  isPrimary,
  onIsPrimaryChange,
  showAdvanced,
  onToggleAdvanced,
  previewCurrent,
  previewTarget,
  saving,
  onSubmit,
  onCancel,
}: GoalFormPanelProps) {
  return (
    <>
      <form
        onSubmit={onSubmit}
        className="xl:col-span-3 bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] md:p-[28px] flex flex-col gap-[18px]"
      >
        <div className="flex items-center justify-between gap-[12px]">
          <h2 className="m-0 font-black text-[#2b1b14] text-[20px]">
            {editingGoalId ? 'მიზნის რედაქტირება' : 'ახალი მიზნის შექმნა'}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-[4px] whitespace-nowrap shrink-0 text-[13px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0 cursor-pointer"
          >
            <span>დახურვა</span>
            <svg
              className="size-[13px] shrink-0"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        {/* Title */}
        <div className="flex flex-col gap-[8px]">
          <label htmlFor="goal-title" className="font-bold text-[#2b1b14] text-[14px]">
            მიზნის სათაური
          </label>
          <input
            id="goal-title"
            type="text"
            maxLength={80}
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="მაგ. ახალი მიკროფონისთვის"
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
          />
          <div className="flex flex-wrap gap-[6px]">
            {TITLE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onTitleChange(preset)}
                className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] hover:border-[#c8312b]/60 px-[10px] py-[4px] text-[12px] font-bold text-[#7a675b] hover:text-[#2b1b14] cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Description */}
        <div className="flex flex-col gap-[6px]">
          <div className="flex items-center justify-between gap-[8px]">
            <label htmlFor="goal-description" className="font-bold text-[#2b1b14] text-[14px]">
              მოკლე აღწერა <span className="font-normal text-[#8e7a6c]">(არასავალდებულო)</span>
            </label>
            <span className="text-[11px] font-bold text-[#8e7a6c] tabular-nums">
              {description.length}/160
            </span>
          </div>
          <textarea
            id="goal-description"
            rows={2}
            maxLength={160}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="მაგ. შეგროვებული თანხა მოხმარდება უკეთეს ხმას და ახალ ვიდეოებს!"
            className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[10px] text-[14px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none resize-none focus:border-[#c8312b]"
          />
          <span className="text-[11px] text-[#8e7a6c]">
            გამოჩნდება შენს გვერდზე და ავტორების ბარათზე (თუ ცარიელია — გამოჩნდება შენი ბიო).
          </span>
        </div>

        {/* Amount & Unit side by side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
          <div className="flex flex-col gap-[8px]">
            <label htmlFor="goal-target" className="font-bold text-[#2b1b14] text-[14px]">
              სამიზნე რაოდენობა ({unit.trim() || 'ხინკალი'})
            </label>
            <input
              id="goal-target"
              type="text"
              inputMode="numeric"
              value={targetInput}
              onChange={(e) =>
                onTargetInputChange(e.target.value.replace(/[^\d]/g, '').slice(0, 6))
              }
              placeholder="40"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[18px] font-black text-[#c8312b] outline-none focus:border-[#c8312b]"
            />
            <div className="flex flex-wrap gap-[5px]">
              {AMOUNT_PRESETS.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => onTargetInputChange(num)}
                  className={`rounded-[999px] px-[10px] py-[4px] text-[12px] font-bold cursor-pointer ${
                    targetInput === num
                      ? 'bg-[#c8312b] text-white'
                      : 'bg-[#fff6e9] text-[#2b1b14] border border-[#e6d3b8]'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="goal-unit" className="font-bold text-[#2b1b14] text-[14px]">
              ერთეული
            </label>
            <input
              id="goal-unit"
              type="text"
              maxLength={30}
              value={unit}
              onChange={(e) => onUnitChange(e.target.value)}
              placeholder="ხინკალი"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
            />
            <div className="flex flex-wrap gap-[6px]">
              {UNIT_PRESETS.map((u) => {
                const active = unit.trim() === u;
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUnitChange(u)}
                    className={`rounded-[999px] px-[12px] py-[5px] text-[12px] font-bold cursor-pointer ${
                      active
                        ? 'bg-[#c8312b] text-white'
                        : 'bg-[#fff6e9] text-[#2b1b14] border border-[#e6d3b8] hover:border-[#c8312b]/60'
                    }`}
                  >
                    {u}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Collapsible advanced settings */}
        <button
          type="button"
          onClick={onToggleAdvanced}
          className="self-start inline-flex items-center gap-[6px] text-[13px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0 p-0 cursor-pointer"
        >
          <span>{showAdvanced ? '▾' : '▸'}</span>
          <span>დამატებითი პარამეტრები (დიზაინი)</span>
        </button>

        {showAdvanced && (
          <div className="flex flex-col gap-[16px] rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[16px]">
            <div className="flex flex-col gap-[6px]">
              <label htmlFor="goal-start" className="font-bold text-[#2b1b14] text-[14px]">
                საწყისი ნაშთი
              </label>
              <input
                id="goal-start"
                type="text"
                value="0"
                readOnly
                disabled
                className="bg-[#f5eee4] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[11px] text-[16px] font-bold text-[#7a675b] outline-none cursor-not-allowed tabular-nums"
              />
              <span className="text-[12px] text-[#7a675b]">
                🔒 მიზანი ყოველთვის 0-დან იწყება და საწყისი ნაშთი ხელით არ იცვლება.
              </span>
            </div>

            {/* Design Theme Picker */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-bold text-[#2b1b14] text-[14px]">OBS დიზაინის თემა</span>
              <div className="grid grid-cols-2 gap-[10px]">
                {GOAL_THEME_OPTIONS.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onThemeChange(opt.id)}
                      className={`flex flex-col items-start gap-[2px] rounded-[12px] p-[12px] text-left cursor-pointer transition-all ${
                        active
                          ? 'bg-[#fdecea] border-2 border-[#c8312b]'
                          : 'bg-white border border-[#e6d3b8] hover:border-[#c8312b]/50'
                      }`}
                    >
                      <span className="font-bold text-[#2b1b14] text-[13px]">{opt.label}</span>
                      <span className="text-[11px] text-[#7a675b]">{opt.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="inline-flex items-center gap-[8px] text-[14px] font-bold text-[#2b1b14] cursor-pointer">
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => onIsPrimaryChange(e.target.checked)}
                className="accent-[#c8312b] size-[16px]"
              />
              მთავარ მიზნად დაყენება (ჩანს ავტორების ბარათსა და მთავარ OBS ბმულზე)
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-[12px] pt-[4px]">
          <Button type="submit" disabled={saving}>
            {saving ? 'ინახება...' : editingGoalId ? 'ცვლილებების შენახვა' : 'მიზნის შექმნა'}
          </Button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-[999px] px-[16px] py-[10px] text-[14px] font-bold text-[#7a675b] hover:text-[#2b1b14] cursor-pointer bg-transparent border-0"
          >
            გაუქმება
          </button>
        </div>
      </form>

      {/* Live OBS Theme Preview */}
      <div className="xl:col-span-2 bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] flex flex-col gap-[14px]">
        <span className="font-bold text-[#2b1b14] text-[16px]">
          OBS ცოცხალი პრევიუ · {getGoalThemeLabel(theme)}
        </span>
        <div
          className={`rounded-[18px] p-[16px] ${
            theme === 'dark'
              ? 'bg-[repeating-conic-gradient(#26201e_0%_25%,#1e1917_0%_50%)] bg-[length:16px_16px]'
              : 'bg-[repeating-conic-gradient(#f3e7d5_0%_25%,#fbf3e7_0%_50%)] bg-[length:16px_16px]'
          }`}
        >
          <GoalWidgetCard
            title={title.trim() || 'ახალი მიკროფონისთვის'}
            currentAmount={previewCurrent}
            targetAmount={previewTarget}
            unit={unit.trim() || 'ხინკალი'}
            theme={theme}
            showPercent
            isOverlay
          />
        </div>
        <p className="m-0 text-[12px] text-[#7a675b]">
          🔒 უნიკალური <strong>OBS ბმული</strong> ამ მიზანს გაუჩნდება შენახვისთანავე.
        </p>
      </div>
    </>
  );
}
