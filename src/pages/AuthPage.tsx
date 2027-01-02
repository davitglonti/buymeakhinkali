import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { previewSlug } from '../utils/slug';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'login' ? 'login' : 'signup';
  const rawNext = searchParams.get('next') || '';
  const safeNextPath =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/auth')
      ? rawNext
      : null;
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [slug, setSlug] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { user, authLoading, refreshAuth } = useApp();
  const navigate = useNavigate();

  if (authLoading) {
    return <div className="min-h-screen w-full bg-[#fff6e9]" />;
  }

  if (user) {
    return (
      <Navigate
        to={safeNextPath || (user.role === 'admin' ? '/admin' : '/dashboard')}
        replace
      />
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'signup') {
        await api.signup({ email, password, slug });
      } else {
        await api.login({ email, password });
      }
      const loggedIn = await refreshAuth();
      navigate(safeNextPath || (loggedIn?.role === 'admin' ? '/admin' : '/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ავტორიზაცია ვერ შესრულდა');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await api.loginWithGoogle(false);
      await refreshAuth();
      navigate(safeNextPath || '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google-ით შესვლა ვერ შესრულდა');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="bg-[#c8312b] w-full lg:w-[560px] shrink-0 px-[28px] py-[32px] lg:p-[64px] flex flex-col gap-[22px] items-start justify-center">
        <Link
          to="/"
          className="inline-flex items-center gap-[6px] text-[#ffe3df] hover:text-white text-[14px] font-bold no-underline transition-colors"
        >
          ← მთავარზე დაბრუნება
        </Link>

        <Link to="/" className="inline-flex items-center gap-[12px] no-underline">
          <img
            src="/assets/khinkali-card-120.svg"
            alt="BuyMeAKhinkali"
            className="size-[84px] lg:size-[112px] block"
          />
          <span className="lg:hidden font-black text-white text-[22px]">BuyMeAKhinkali</span>
        </Link>

        <h1 className="m-0 font-extrabold text-white text-[26px] leading-[36px] lg:text-[36px] lg:leading-[46px]">
          {mode === 'login'
            ? 'კეთილი იყოს შენი დაბრუნება!'
            : 'შექმენი გვერდი და მიიღე პირველი ხინკალი'}
        </h1>
        <p className="m-0 font-normal text-[#ffe3df] text-[15px] lg:text-[18px] leading-relaxed">
          {mode === 'login'
            ? 'შედი შენს ანგარიშში და მართე მხარდამჭერები, მიზნები და სტრიმის ვიჯეტები.'
            : 'რეგისტრაცია უფასოა და 2 წუთი სჭირდება.'}
        </p>
      </div>

      {/* Right Form */}
      <div className="flex-1 flex items-center justify-center px-[20px] py-[36px] md:px-[64px] lg:px-[100px] lg:py-[64px]">
        <form onSubmit={handleSubmit} className="w-full max-w-[520px] flex flex-col gap-[18px]">
          {/* Mode Tabs */}
          <div className="flex gap-[8px] w-full">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`flex-1 py-[12px] rounded-[12px] font-bold text-[16px] leading-normal transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#c8312b] text-white'
                  : 'bg-[#fbe9cf] text-[#2b1b14] hover:bg-[#f6dec0]'
              }`}
            >
              რეგისტრაცია
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-[12px] rounded-[12px] font-bold text-[16px] leading-normal transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#c8312b] text-white'
                  : 'bg-[#fbe9cf] text-[#2b1b14] hover:bg-[#f6dec0]'
              }`}
            >
              შესვლა
            </button>
          </div>

          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={handleGoogle}
            disabled={submitting}
            className="inline-flex items-center justify-center gap-[10px]"
          >
            <GoogleIcon />
            <span>გაგრძელება Google-ით</span>
          </Button>

          <p className="m-0 text-center text-[#7a675b] text-[15px] leading-normal">ან</p>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="auth-email" className="font-bold text-[#2b1b14] text-[14px]">
              ელფოსტა
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <div className="flex items-center justify-between">
              <label htmlFor="auth-password" className="font-bold text-[#2b1b14] text-[14px]">
                პაროლი
              </label>
              {mode === 'login' && (
                <Link
                  to="/forgot-password"
                  className="text-[13px] font-bold text-[#c8312b] no-underline hover:underline"
                >
                  დაგავიწყდა პაროლი?
                </Link>
              )}
            </div>
            <div className="relative flex items-center">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'signup' ? 10 : undefined}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] pl-[16px] pr-[48px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'პაროლის დამალვა' : 'პაროლის ჩვენება'}
                className="absolute right-[10px] size-[34px] rounded-[10px] flex items-center justify-center text-[#7a675b] hover:text-[#2b1b14] hover:bg-[#fbe9cf]/60 bg-transparent border-0 cursor-pointer transition-colors"
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
            {mode === 'signup' && (
              <span className="text-[12px] text-[#7a675b]">
                პაროლის წესი: მინიმუმ 10 სიმბოლო (რეკომენდებულია ასოები, ციფრები და სიმბოლოები).
              </span>
            )}
          </div>

          {mode === 'signup' && (
            <div className="flex flex-col gap-[8px]">
              <label htmlFor="auth-slug" className="font-bold text-[#2b1b14] text-[14px]">
                პირადი ბმული
              </label>
              <input
                id="auth-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="მაგ. sheni-saxeli"
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
              />
              {slug.trim().length > 0 && (
                <p className="m-0 text-[13px] text-[#7a675b]">
                  შენი ბმული იქნება:{' '}
                  <strong className="text-[#2b1b14]">
                    buymeakhinkali.ge/{previewSlug(slug) || '...'}
                  </strong>
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>
          )}

          <Button type="submit" fullWidth disabled={submitting}>
            {submitting
              ? 'იტვირთება...'
              : mode === 'signup'
                ? 'შექმენი გვერდი'
                : 'შესვლა'}
          </Button>

          {mode === 'signup' && (
            <p className="m-0 text-center text-[12px] text-[#7a675b] leading-relaxed">
              რეგისტრაციით ეთანხმები{' '}
              <Link to="/terms" className="text-[#c8312b] font-bold no-underline hover:underline">
                წესებსა და პირობებს
              </Link>{' '}
              და{' '}
              <Link to="/privacy" className="text-[#c8312b] font-bold no-underline hover:underline">
                კონფიდენციალურობის პოლიტიკას
              </Link>
              .
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
