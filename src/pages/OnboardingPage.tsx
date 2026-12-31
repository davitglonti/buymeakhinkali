import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import {
  CREATOR_PRESETS,
  resolveModulesFromPresets,
  type CreatorPresetId,
} from '../utils/creatorModules';

export function OnboardingPage() {
  const { user, authLoading, refreshDashboard } = useApp();
  const navigate = useNavigate();

  const [selected, setSelected] = useState<CreatorPresetId[]>(['minimal']);
  const [greetingPrice, setGreetingPrice] = useState('50');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'პროფილის მოწყობა — BuyMeAKhinkali';
  }, []);

  if (authLoading) {
    return <div className="min-h-screen w-full bg-[#fff6e9]" />;
  }

  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  if (user.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const togglePreset = (id: CreatorPresetId) => {
    setSelected((prev) => {
      if (id === 'minimal') return ['minimal'];
      const withoutMinimal = prev.filter((p) => p !== 'minimal');
      if (withoutMinimal.includes(id)) {
        const next = withoutMinimal.filter((p) => p !== id);
        return next.length > 0 ? next : ['minimal'];
      }
      return [...withoutMinimal, id];
    });
  };

  const previewModules = resolveModulesFromPresets(selected);
  const hasInfluencer = selected.includes('influencer');

  const handleContinue = async () => {
    setSaving(true);
    setError(null);
    try {
      const priceNum = Math.max(5, parseInt(greetingPrice, 10) || 50);
      await api.completeOnboarding({
        presets: selected,
        ...(hasInfluencer ? { greetingPriceGel: priceNum } : {}),
      });
      await refreshDashboard();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა');
    } finally {
      setSaving(false);
    }
  };

  const activeTags = [
    'ხინკალი და ქართული სუფრა',
    previewModules.obsEnabled && 'OBS ლაივ ალერტები',
    previewModules.mediaShareEnabled && 'ქეიფი (Media Share)',
    previewModules.goalsEnabled && 'მიზნები',
    previewModules.membershipEnabled && 'ხინკლის კლუბი',
    previewModules.greetingEnabled && 'ვიდეო-სადღეგრძელოები',
  ].filter(Boolean) as string[];

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col items-center justify-center px-[16px] py-[32px]">
      <div className="w-full max-w-[680px] flex flex-col gap-[24px] bmak-pop-in">
        <div className="flex flex-col items-center text-center gap-[12px]">
          <Logo size="lg" />
          <h1 className="m-0 font-black text-[#2b1b14] text-[26px] sm:text-[34px] leading-tight">
            რა ტიპის ავტორი ხარ?
          </h1>
          <p className="m-0 text-[#7a675b] text-[15px] sm:text-[17px] max-w-[520px]">
            ავტომატურად ჩავრთავთ მხოლოდ იმ ფუნქციებს, რაც რეალურად გჭირდება. ნებისმიერ დროს შეგიძლია შეცვალო „მოდულებში“.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
          {CREATOR_PRESETS.map((preset) => {
            const active = selected.includes(preset.id);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => togglePreset(preset.id)}
                className={`text-left rounded-[24px] p-[20px] flex flex-col gap-[8px] border-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-white border-[#c8312b] shadow-[0_10px_28px_rgba(200,49,43,0.12)]'
                    : 'bg-white/85 border-[#e6d3b8] hover:border-[#c8312b]/50'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[28px] leading-none">{preset.emoji}</span>
                  <span
                    className={`size-[22px] rounded-full border-2 flex items-center justify-center text-[12px] font-black transition-colors ${
                      active
                        ? 'bg-[#c8312b] border-[#c8312b] text-white'
                        : 'border-[#d9c3a5] text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                </div>
                <span className="font-extrabold text-[#2b1b14] text-[16px] leading-snug">
                  {preset.title}
                </span>
                <span className="text-[13px] text-[#7a675b] leading-relaxed">
                  {preset.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {hasInfluencer && (
          <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[18px] flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
            <div>
              <p className="m-0 font-bold text-[#2b1b14] text-[15px]">
                ვიდეო-სადღეგრძელოს საწყისი ფასი (₾)
              </p>
              <p className="m-0 text-[12px] text-[#7a675b]">
                მოგვიანებით ნებისმიერ დროს შეცვლი „სადღეგრძელოების“ განყოფილებაში.
              </p>
            </div>
            <input
              type="number"
              min={5}
              max={5000}
              value={greetingPrice}
              onChange={(e) => setGreetingPrice(e.target.value)}
              className="w-full sm:w-[120px] bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[14px] py-[10px] text-[16px] font-bold text-[#2b1b14] text-center outline-none focus:border-[#c8312b]"
            />
          </div>
        )}

        <div className="bg-white border border-[#e6d3b8] rounded-[18px] p-[16px] flex flex-col gap-[8px]">
          <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#7a675b]">
            შენს გვერდზე ჩაირთვება:
          </span>
          <div className="flex flex-wrap gap-[6px]">
            {activeTags.map((tag) => (
              <span
                key={tag}
                className="rounded-[999px] bg-[#e3f2e7] text-[#3f7d4e] px-[12px] py-[4px] text-[12px] font-bold"
              >
                ✓ {tag}
              </span>
            ))}
          </div>
        </div>

        {error && (
          <p className="m-0 text-center text-[14px] font-bold text-[#c8312b]">{error}</p>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-[12px]">
          <button
            type="button"
            disabled={saving}
            onClick={() => navigate('/dashboard', { replace: true })}
            className="text-[14px] font-bold text-[#7a675b] hover:text-[#2b1b14] bg-transparent border-0 py-[8px] cursor-pointer"
          >
            მოგვიანებით დავაყენებ
          </button>
          <Button onClick={handleContinue} disabled={saving} className="sm:min-w-[240px]">
            {saving ? 'ინახება...' : 'გაგრძელება დეშბორდზე →'}
          </Button>
        </div>
      </div>
    </div>
  );
}
