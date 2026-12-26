import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SupraIllustration } from '../components/SupraIllustration';
import { findSupraDish } from '../data/supraCatalog';

interface GoalState {
  goalTitle: string;
  goalUnit: string;
  weeklyCurrent: number;
  weeklyGoal: number;
  khinkaliPrice: number;
  creatorName: string;
}

export function OverlayGoalPage() {
  const { slug = 'nika' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const key = searchParams.get('key') || '';

  const [state, setState] = useState<GoalState>({
    goalTitle: 'ამ კვირის მიზანი',
    goalUnit: 'ხინკალი',
    weeklyCurrent: 0,
    weeklyGoal: 0,
    khinkaliPrice: 1,
    creatorName: '',
  });

  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'transparent';
    return () => {
      document.body.style.backgroundColor = prevBg;
    };
  }, []);

  useEffect(() => {
    fetch(`/api/overlay/${encodeURIComponent(slug)}/state?key=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setState((prev) => ({ ...prev, ...data }));
      })
      .catch(() => {});

    const es = new EventSource(
      `/api/overlay/${encodeURIComponent(slug)}/stream?key=${encodeURIComponent(key)}`
    );
    es.addEventListener('donation', (e) => {
      try {
        const evt = JSON.parse((e as MessageEvent).data) as {
          weeklyCurrent: number;
          weeklyGoal: number;
          khinkaliPrice?: number;
          goalTitle: string;
          goalUnit?: string;
        };
        setState((prev) => ({
          ...prev,
          weeklyCurrent: evt.weeklyCurrent,
          weeklyGoal: evt.weeklyGoal,
          khinkaliPrice: evt.khinkaliPrice ?? prev.khinkaliPrice,
          goalTitle: evt.goalTitle || prev.goalTitle,
          goalUnit: evt.goalUnit || prev.goalUnit,
        }));
      } catch {
        // Ignore
      }
    });

    return () => {
      es.close();
    };
  }, [slug, key]);

  if (state.weeklyGoal <= 0) {
    return null;
  }

  const pct =
    state.weeklyCurrent > 0
      ? Math.min(100, Math.max(4, Math.round((state.weeklyCurrent / state.weeklyGoal) * 100)))
      : 0;
  const unit = state.goalUnit?.trim() || 'ხინკალი';
  const unitPrice = Math.max(1, state.khinkaliPrice || 1);
  const dishIcon = unit !== '₾' ? findSupraDish(unit) : undefined;

  return (
    <div className="min-h-screen w-full bg-transparent flex items-center justify-center p-[16px]">
      <div className="w-full max-w-[560px] bg-white/95 border-2 border-[#e6d3b8] rounded-[22px] px-[22px] py-[16px] shadow-[0_12px_32px_rgba(43,27,20,0.22)] flex flex-col gap-[10px]">
        <div className="flex items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[8px] min-w-0">
            {dishIcon ? (
              <SupraIllustration id={dishIcon.id} size={28} />
            ) : (
              <img src="/assets/khinkali-logo-32.svg" alt="" className="size-[26px] shrink-0" />
            )}
            <span className="font-black text-[#2b1b14] text-[17px] truncate">
              {state.goalTitle}
            </span>
          </div>
          <span className="font-black text-[#c8312b] text-[17px] whitespace-nowrap">
            {unit === '₾'
              ? `${state.weeklyCurrent * unitPrice} / ${state.weeklyGoal * unitPrice} ₾`
              : `${state.weeklyCurrent} / ${state.weeklyGoal} ${unit}`}
          </span>
        </div>

        <div className="bg-[#fbe9cf] h-[16px] rounded-[999px] w-full overflow-hidden">
          <div
            className="bg-[#c8312b] h-[16px] rounded-[999px] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
