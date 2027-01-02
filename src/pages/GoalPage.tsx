import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { getDashboardNav } from '../constants/dashboardNav';
import { Button } from '../components/Button';
import { ConfirmModal } from '../components/ConfirmModal';
import { GoalFormPanel } from '../components/goals/GoalFormPanel';
import { GoalManageCard } from '../components/goals/GoalManageCard';
import { useApp } from '../context/AppContext';
import { api, type ApiGoal, type GoalTheme } from '../lib/api';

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
          startingAmount: 0,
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
          startingAmount: 0,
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
  const previewCurrent = editingGoalId
    ? (goals.find((g) => g.id === editingGoalId)?.currentAmount ?? 0)
    : 0;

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
          <GoalFormPanel
            editingGoalId={editingGoalId}
            title={title}
            onTitleChange={setTitle}
            description={description}
            onDescriptionChange={setDescription}
            targetInput={targetInput}
            onTargetInputChange={setTargetInput}
            unit={unit}
            onUnitChange={setUnit}
            theme={theme}
            onThemeChange={setTheme}
            isPrimary={isPrimary}
            onIsPrimaryChange={setIsPrimary}
            showAdvanced={showAdvanced}
            onToggleAdvanced={() => setShowAdvanced((prev) => !prev)}
            previewCurrent={previewCurrent}
            previewTarget={previewTarget}
            saving={saving}
            onSubmit={handleSave}
            onCancel={() => {
              setFormOpen(false);
              setEditingGoalId(null);
              setError(null);
            }}
          />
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
                {visibleGoals.map((g) => (
                  <GoalManageCard
                    key={g.id}
                    goal={g}
                    obsUrl={getGoalObsUrl(g.id)}
                    isBusy={busyId === g.id}
                    copied={copiedId === g.id}
                    onCopy={copyText}
                    onEdit={openEdit}
                    onSetPrimary={handleSetPrimary}
                    onReset={handleReset}
                    onToggleActive={handleToggleActive}
                    onDelete={handleDelete}
                  />
                ))}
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
