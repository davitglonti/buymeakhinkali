import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { GoalWidgetCard } from '../components/GoalWidgetCard';
import type { GoalTheme } from '../lib/api';

interface GoalOverlayState {
  title: string;
  unit: string;
  theme: GoalTheme;
  currentAmount: number;
  targetAmount: number;
  isActive: boolean;
}

interface StreamGoalItem {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  unit: string;
  theme: GoalTheme;
  isPrimary: boolean;
  isActive: boolean;
}

export function OverlayGoalPage() {
  const { slug = '', goalId } = useParams<{ slug: string; goalId?: string }>();
  const [searchParams] = useSearchParams();
  const key = searchParams.get('key') || '';

  const [goal, setGoal] = useState<GoalOverlayState | null>(null);

  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'transparent';
    return () => {
      document.body.style.backgroundColor = prevBg;
    };
  }, []);

  useEffect(() => {
    if (!slug) return;
    const applyGoalList = (list?: StreamGoalItem[]) => {
      if (!Array.isArray(list)) return;
      const match = goalId
        ? list.find((g) => g.id === goalId && g.isActive)
        : list.find((g) => g.isPrimary && g.isActive) ?? list.find((g) => g.isActive);
      if (match) {
        setGoal({
          title: match.title,
          unit: match.unit,
          theme: match.theme,
          currentAmount: match.currentAmount,
          targetAmount: match.targetAmount,
          isActive: match.isActive,
        });
      } else {
        setGoal(null);
      }
    };

    const stateUrl = goalId
      ? `/api/overlay/${encodeURIComponent(slug)}/goal/${encodeURIComponent(goalId)}/state?key=${encodeURIComponent(key)}`
      : `/api/overlay/${encodeURIComponent(slug)}/state?key=${encodeURIComponent(key)}`;

    fetch(stateUrl)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (goalId) {
          if (data.goal && data.goal.isActive) {
            setGoal({
              title: data.goal.title,
              unit: data.goal.unit,
              theme: data.goal.theme || 'classic',
              currentAmount: data.goal.currentAmount,
              targetAmount: data.goal.targetAmount,
              isActive: true,
            });
          } else {
            setGoal(null);
          }
        } else if (Array.isArray(data.goals) && data.goals.length > 0) {
          applyGoalList(data.goals);
        } else if (data.weeklyGoal > 0) {
          setGoal({
            title: data.goalTitle || 'ამ კვირის მიზანი',
            unit: data.goalUnit || 'ხინკალი',
            theme: data.goalTheme || 'classic',
            currentAmount: data.weeklyCurrent || 0,
            targetAmount: data.weeklyGoal,
            isActive: true,
          });
        } else {
          setGoal(null);
        }
      })
      .catch(() => {});

    const es = new EventSource(
      `/api/overlay/${encodeURIComponent(slug)}/stream?key=${encodeURIComponent(key)}`
    );

    es.addEventListener('donation', (e) => {
      try {
        const evt = JSON.parse((e as MessageEvent).data) as {
          goals?: StreamGoalItem[];
          weeklyCurrent: number;
          weeklyGoal: number;
          goalTitle: string;
          goalUnit?: string;
        };
        if (Array.isArray(evt.goals)) {
          applyGoalList(evt.goals);
        } else if (!goalId && evt.weeklyGoal > 0) {
          setGoal((prev) => ({
            title: evt.goalTitle || prev?.title || 'ამ კვირის მიზანი',
            unit: evt.goalUnit || prev?.unit || 'ხინკალი',
            theme: prev?.theme || 'classic',
            currentAmount: evt.weeklyCurrent,
            targetAmount: evt.weeklyGoal,
            isActive: true,
          }));
        }
      } catch {
        // Ignore
      }
    });

    es.addEventListener('goals_updated', (e) => {
      try {
        const evt = JSON.parse((e as MessageEvent).data) as { goals?: StreamGoalItem[] };
        applyGoalList(evt.goals);
      } catch {
        // Ignore
      }
    });

    return () => {
      es.close();
    };
  }, [slug, goalId, key]);

  if (!goal || !goal.isActive || goal.targetAmount <= 0) {
    return null;
  }

  return (
    <div className="min-h-screen w-full bg-transparent flex items-center justify-center p-[16px]">
      <div className="w-full max-w-[560px]">
        <GoalWidgetCard
          title={goal.title}
          currentAmount={goal.currentAmount}
          targetAmount={goal.targetAmount}
          unit={goal.unit}
          theme={goal.theme}
          isOverlay
        />
      </div>
    </div>
  );
}
