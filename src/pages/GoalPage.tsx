import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { getDashboardNav } from '../constants/dashboardNav';
import { Button } from '../components/Button';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  GOAL_THEME_OPTIONS,
  GoalWidgetCard,
  getGoalThemeLabel,
} from '../components/GoalWidgetCard';
import { useApp } from '../context/AppContext';
import { api, type ApiGoal, type GoalTheme } from '../lib/api';

const UNIT_PRESETS = ['ხინკალი', 'ხაჭაპური', 'ლობიანი', 'მწვადი', 'ჭაჭა', '₾'] as const;
const AMOUNT_PRESETS = ['20', '40', '100', '250', '500'] as const;
const TITLE_PRESETS = [
  'ახალი მიკროფონისთვის',
  'სტრიმის კამერისთვის',
  'ამ კვირის მიზანი',
  'ახალი ვიდეოს ბიუჯეტი',
] as const;

export function GoalPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const shouldOpenCreate = searchParams.get('create') === '1';

  const [goals, setGoals] = useState<ApiGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'active' | 'completed'>('active');

  // Form state (create or edit)
  const [formOpen, setFormOpen] = useState(shouldOpenCreate);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [title, setTitle] = useState(shouldOpenCreate ? '' : 'ახალი მიკროფონისთვის');
  const [description, setDescription] = useState('');
  const [targetInput, setTargetInput] = useState('40');
  const [unit, setUnit] = useState('ხინკალი');
  const [startingInput, setStartingInput] = useState('0');
  const [theme, setTheme] = useState<GoalTheme>('classic');
  const [isPrimary, setIsPrimary] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiGoal | null>(null);

  const loadGoals = useCallback(async () => {
    try {
      const res = await api.getMyGoals();
      setGoals(res.goals);
      if (res.goals.length === 0 || shouldOpenCreate) {
        setTitle('');
        setDescription('');
        setIsPrimary(res.goals.filter((g) => g.isActive).length === 0);
        setShowAdvanced(false);
        setFormOpen(true);
        if (shouldOpenCreate) {
          setSearchParams({}, { replace: true });
        }
      }
    } catch {
      // ignore initial error
    } finally {
      setLoading(false);
    }
  }, [shouldOpenCreate, setSearchParams]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
    loadGoals();
  }, [user, authLoading, navigate, refreshDashboard, loadGoals]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const activeGoals = goals.filter((g) => g.isActive);
  const completedGoals = goals.filter((g) => !g.isActive);
  const visibleGoals = tab === 'active' ? activeGoals : completedGoals;
  const bestPct = activeGoals.reduce((max, g) => Math.max(max, g.progressPct), 0);

  const slug = dashboard?.creator.slug || '';
  const overlayKey = dashboard?.creator.overlayKey || '';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const getGoalObsUrl = (goalId: string) =>
    slug ? `${origin}/overlay/${slug}/goal/${goalId}?key=${overlayKey}` : '';

  const openCreate = () => {
    setEditingGoalId(null);
    setTitle('');
    setDescription('');
    setTargetInput('40');
    setUnit('ხინკალი');
    setStartingInput('0');
    setTheme('classic');
    setIsPrimary(activeGoals.length === 0);
    setShowAdvanced(false);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (g: ApiGoal) => {
    setEditingGoalId(g.id);
    setTitle(g.title);
    setDescription(g.description || '');
    setTargetInput(String(g.targetAmount));
    setUnit(g.unit || 'ხინკალი');
    setStartingInput(String(g.startingAmount || 0));
    setTheme(g.theme);
    setIsPrimary(g.isPrimary);
    setShowAdvanced(true);
    setError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError('მიუთითე მიზნის სათაური (მინიმუმ 2 სიმბოლო)');
      return;
    }
    const trimmedDescription = description.trim();
    const targetAmount = parseInt(targetInput, 10);
    if (!Number.isFinite(targetAmount) || targetAmount < 1 || targetAmount > 100000) {
      setError('რაოდენობა უნდა იყოს 1-დან 100,000-მდე');
      return;
    }
    const startingAmount = Math.max(0, Math.min(100000, parseInt(startingInput, 10) || 0));
    setSaving(true);
    setError(null);

    try {
      if (editingGoalId) {
        const res = await api.updateGoal(editingGoalId, {
          title: trimmedTitle,
          description: trimmedDescription,
          targetAmount,
          unit: unit.trim() || 'ხინკალი',
          theme,
          startingAmount,
          isPrimary,
        });
        setGoals(res.goals);
        showToast('მიზანი განახლდა და OBS-ზე ავტომატურად აისახა.');
      } else {
        const res = await api.createGoal({
          title: trimmedTitle,
          description: trimmedDescription,
          targetAmount,
          unit: unit.trim() || 'ხინკალი',
          theme,
          startingAmount,
          isPrimary,
        });
        setGoals(res.goals);
        setTab('active');
        showToast('ახალი მიზანი შეიქმნა! OBS ბმული მზადაა.');
      }
      await refreshDashboard();
      setFormOpen(false);
      setEditingGoalId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა');
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimary = async (id: string) => {
    setBusyId(id);
    try {
      const res = await api.updateGoal(id, { isPrimary: true, isActive: true });
      setGoals(res.goals);
      await refreshDashboard();
      showToast('მთავარი მიზანი შეიცვალა.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ვერ განახლდა');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (g: ApiGoal) => {
    setBusyId(g.id);
    try {
      const res = await api.updateGoal(g.id, { isActive: !g.isActive });
      setGoals(res.goals);
      await refreshDashboard();
      showToast(g.isActive ? 'მიზანი გადატანილია დასრულებულებში.' : 'მიზანი ისევ გააქტიურდა.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ვერ განახლდა');
    } finally {
      setBusyId(null);
    }
  };

  const handleReset = async (g: ApiGoal) => {
    setBusyId(g.id);
    try {
      const res = await api.resetGoal(g.id);
      setGoals(res.goals);
      await refreshDashboard();
      showToast('მიზნის ათვლა თავიდან დაიწყო.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'განულება ვერ მოხერხდა');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (g: ApiGoal) => {
    setDeleteTarget(g);
  };

  const confirmDeleteGoal = async () => {
    if (!deleteTarget) return;
    const g = deleteTarget;
    setBusyId(g.id);
    try {
      const res = await api.deleteGoal(g.id);
      setGoals(res.goals);
      await refreshDashboard();
      setDeleteTarget(null);
      showToast('მიზანი წაიშალა.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'წაშლა ვერ მოხერხდა');
    } finally {
      setBusyId(null);
    }
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const sidebarItems = getDashboardNav('/dashboard/goal');

  const previewTarget = Math.max(1, parseInt(targetInput, 10) || 40);
  const previewStarting = Math.max(0, parseInt(startingInput, 10) || 0);
  const previewCurrent = previewStarting > 0 ? previewStarting : Math.round(previewTarget * 0.45);

  return (
    <SidebarShell items={sidebarItems}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px]">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[30px] md:text-[36px] leading-normal">
            მიზნები
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[15px]">
            შექმენი რამდენიმე დამოუკიდებელი მიზანი დიზაინის თემით — თითოეულს ექნება საკუთარი OBS ბმული.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[10px]">
          {!formOpen && (
            <Button type="button" onClick={openCreate}>
              + ახალი მიზანი
            </Button>
          )}
        </div>
      </div>

      {/* Summary KPI strip */}
      {goals.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
          <div className="bg-white border border-[#e6d3b8] rounded-[18px] px-[20px] py-[16px]">
            <p className="m-0 text-[13px] font-bold text-[#7a675b]">აქტიური მიზნები</p>
            <p className="m-0 text-[28px] font-black text-[#2b1b14] mt-[2px]">
              {activeGoals.length}
            </p>
          </div>
          <div className="bg-white border border-[#e6d3b8] rounded-[18px] px-[20px] py-[16px]">
            <p className="m-0 text-[13px] font-bold text-[#7a675b]">საუკეთესო პროგრესი</p>
            <p className="m-0 text-[28px] font-black text-[#c8312b] mt-[2px]">{bestPct}%</p>
          </div>
          <div className="bg-white border border-[#e6d3b8] rounded-[18px] px-[20px] py-[16px]">
            <p className="m-0 text-[13px] font-bold text-[#7a675b]">დასრულებული</p>
            <p className="m-0 text-[28px] font-black text-[#3f7d4e] mt-[2px]">
              {completedGoals.length}
            </p>
          </div>
        </div>
      )}

      {toast && (
        <div className="bg-[#e3f2e7] border border-[#3f7d4e]/30 text-[#3f7d4e] rounded-[12px] px-[18px] py-[12px] text-[14px] font-bold">
          {toast}
        </div>
      )}
      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/30 text-[#c8312b] rounded-[12px] px-[18px] py-[12px] text-[14px] font-bold">
          {error}
        </div>
      )}

      {/* Create / Edit Goal Builder */}
      {formOpen && (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-[24px] items-start">
          <form
            onSubmit={handleSave}
            className="xl:col-span-3 bg-white border border-[#e6d3b8] rounded-[24px] p-[24px] md:p-[28px] flex flex-col gap-[18px]"
          >
            <div className="flex items-center justify-between gap-[12px]">
              <h2 className="m-0 font-black text-[#2b1b14] text-[20px]">
                {editingGoalId ? 'მიზნის რედაქტირება' : 'ახალი მიზნის შექმნა'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingGoalId(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-[4px] whitespace-nowrap shrink-0 text-[13px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0 cursor-pointer"
              >
                <span>დახურვა</span>
                <span aria-hidden="true">✕</span>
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
                onChange={(e) => setTitle(e.target.value)}
                placeholder="მაგ. ახალი მიკროფონისთვის"
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[15px] text-[#2b1b14] outline-none focus:border-[#c8312b]"
              />
              <div className="flex flex-wrap gap-[6px]">
                {TITLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTitle(preset)}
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
                onChange={(e) => setDescription(e.target.value)}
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
                    setTargetInput(e.target.value.replace(/[^\d]/g, '').slice(0, 6))
                  }
                  placeholder="40"
                  className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[12px] text-[18px] font-black text-[#c8312b] outline-none focus:border-[#c8312b]"
                />
                <div className="flex flex-wrap gap-[5px]">
                  {AMOUNT_PRESETS.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setTargetInput(num)}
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
                  onChange={(e) => setUnit(e.target.value)}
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
                        onClick={() => setUnit(u)}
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
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="self-start inline-flex items-center gap-[6px] text-[13px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0 p-0 cursor-pointer"
            >
              <span>{showAdvanced ? '▾' : '▸'}</span>
              <span>დამატებითი პარამეტრები (დიზაინი, საწყისი ნაშთი)</span>
            </button>

            {showAdvanced && (
              <div className="flex flex-col gap-[16px] rounded-[18px] bg-[#fffdf9] border border-[#e6d3b8] p-[16px]">
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="goal-start" className="font-bold text-[#2b1b14] text-[14px]">
                    საწყისი ნაშთი (არასავალდებულო)
                  </label>
                  <input
                    id="goal-start"
                    type="text"
                    inputMode="numeric"
                    value={startingInput}
                    onChange={(e) =>
                      setStartingInput(e.target.value.replace(/[^\d]/g, '').slice(0, 6))
                    }
                    placeholder="0"
                    className="bg-white border border-[#e6d3b8] rounded-[12px] px-[16px] py-[11px] text-[16px] font-bold text-[#2b1b14] outline-none focus:border-[#c8312b]"
                  />
                  <span className="text-[12px] text-[#7a675b]">
                    თუ უკვე შეგროვებული გაქვს ნაწილი სხვაგან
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
                          onClick={() => setTheme(opt.id)}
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
                    onChange={(e) => setIsPrimary(e.target.checked)}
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
                onClick={() => {
                  setFormOpen(false);
                  setEditingGoalId(null);
                }}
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
        </div>
      )}

      {/* Tabs + Goals List */}
      {!loading && goals.length === 0 && !formOpen ? (
        <div className="bg-white border border-[#e6d3b8] rounded-[24px] p-[36px] md:p-[48px] flex flex-col items-center text-center gap-[16px] max-w-[680px]">
          <div className="size-[64px] rounded-[18px] bg-[#fbe9cf] flex items-center justify-center text-[30px]">
            🎯
          </div>
          <div className="flex flex-col gap-[6px]">
            <h2 className="m-0 font-black text-[#2b1b14] text-[22px]">
              აქტიური მიზანი ჯერ არ გაქვს
            </h2>
            <p className="m-0 text-[#7a675b] text-[15px] max-w-[460px]">
              შექმენი შენი პირველი მიზანი Kisa.ge-ს სტილში — აირჩიე დიზაინის თემა და მიიღე
              ცალკე OBS ბმული. მანამდე პროგრეს-ბარი არსად არ გამოჩნდება.
            </p>
          </div>
          <Button type="button" onClick={openCreate}>
            + პირველი მიზნის შექმნა
          </Button>
        </div>
      ) : (
        goals.length > 0 && (
          <div className="flex flex-col gap-[16px]">
            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                onClick={() => setTab('active')}
                className={`rounded-[999px] px-[16px] py-[8px] text-[14px] font-bold cursor-pointer transition-colors ${
                  tab === 'active'
                    ? 'bg-[#c8312b] text-white'
                    : 'bg-white border border-[#e6d3b8] text-[#2b1b14]'
                }`}
              >
                აქტიური ({activeGoals.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('completed')}
                className={`rounded-[999px] px-[16px] py-[8px] text-[14px] font-bold cursor-pointer transition-colors ${
                  tab === 'completed'
                    ? 'bg-[#c8312b] text-white'
                    : 'bg-white border border-[#e6d3b8] text-[#2b1b14]'
                }`}
              >
                დასრულებული ({completedGoals.length})
              </button>
            </div>

            {visibleGoals.length === 0 ? (
              <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[28px] text-center text-[#7a675b] text-[14px]">
                {tab === 'active'
                  ? 'აქტიური მიზნები არ გაქვს — დააჭირე „+ ახალი მიზანი“.'
                  : 'დასრულებული მიზნები ჯერ არ არის.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-[18px]">
                {visibleGoals.map((g) => {
                  const obsUrl = getGoalObsUrl(g.id);
                  const isBusy = busyId === g.id;
                  return (
                    <div
                      key={g.id}
                      className="bg-white border border-[#e6d3b8] rounded-[24px] p-[20px] flex flex-col gap-[14px]"
                    >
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
                        <span className="text-[12px] font-bold text-[#7a675b]">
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
                              onClick={() => copyText(g.id, obsUrl)}
                              className="rounded-[999px] bg-[#fbe9cf] px-[12px] py-[7px] text-[12px] font-bold text-[#c8312b] whitespace-nowrap cursor-pointer shrink-0"
                            >
                              {copiedId === g.id ? 'დაკოპირდა ✓' : 'კოპირება'}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-[8px] pt-[2px]">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEdit(g)}
                          className="rounded-[999px] bg-[#fff6e9] border border-[#e6d3b8] hover:border-[#c8312b] px-[12px] py-[6px] text-[12px] font-bold text-[#2b1b14] cursor-pointer"
                        >
                          რედაქტირება
                        </button>
                        {g.isActive && !g.isPrimary && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSetPrimary(g.id)}
                            className="rounded-[999px] bg-[#fff3d6] border border-[#d49617]/50 px-[12px] py-[6px] text-[12px] font-bold text-[#9c6908] cursor-pointer"
                          >
                            ⭐ მთავარზე დაყენება
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReset(g)}
                          className="rounded-[999px] bg-white border border-[#e6d3b8] px-[12px] py-[6px] text-[12px] font-bold text-[#7a675b] hover:text-[#2b1b14] cursor-pointer"
                        >
                          განულება
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleActive(g)}
                          className="rounded-[999px] bg-white border border-[#e6d3b8] px-[12px] py-[6px] text-[12px] font-bold text-[#3f7d4e] cursor-pointer"
                        >
                          {g.isActive ? 'დასრულება' : 'აღდგენა'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(g)}
                          className="rounded-[999px] bg-[#fdecea] px-[12px] py-[6px] text-[12px] font-bold text-[#c8312b] cursor-pointer ml-auto"
                        >
                          წაშლა
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="მიზნის წაშლა"
        description={
          deleteTarget
            ? `ნამდვილად გინდა წაშალო მიზანი „${deleteTarget.title}“? OBS ბმულიც გაითიშება.`
            : ''
        }
        confirmLabel="წაშლა"
        busy={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={confirmDeleteGoal}
        onCancel={() => setDeleteTarget(null)}
      />
    </SidebarShell>
  );
}
