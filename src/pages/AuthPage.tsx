import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { previewSlug } from '../utils/slug';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'login' ? 'login' : 'signup';
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { user, authLoading, refreshAuth } = useApp();
  const navigate = useNavigate();

  if (authLoading) {
    return <div className="min-h-screen w-full bg-[#fff6e9]" />;
  }

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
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
      if (mode === 'signup' && loggedIn?.role !== 'admin') {
        navigate('/onboarding');
      } else {
        navigate(loggedIn?.role === 'admin' ? '/admin' : '/dashboard');
      }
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
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google-ით შესვლა ვერ შესრულდა');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="bg-[#c8312b] w-full lg:w-[560px] shrink-0 px-[28px] py-[40px] lg:p-[64px] flex flex-col gap-[24px] items-start justify-center">
        <Link to="/" className="inline-block">
          <img
            src="/assets/khinkali-card-120.svg"
            alt="BuyMeAKhinkali"
            className="size-[96px] lg:size-[120px] block"
          />
        </Link>
        <h1 className="m-0 font-extrabold text-white text-[28px] leading-[38px] lg:text-[36px] lg:leading-[46px]">
          შექმენი გვერდი და მიიღე პირველი ხინკალი
        </h1>
        <p className="m-0 font-normal text-[#ffe3df] text-[16px] lg:text-[18px] leading-normal">
          რეგისტრაცია უფასოა და 2 წუთს გრჩება.
        </p>
      </div>

      {/* Right Form */}
      <div className="flex-1 flex items-center justify-center px-[20px] py-[40px] md:px-[64px] lg:px-[120px] lg:py-[64px]">
        <form onSubmit={handleSubmit} className="w-full max-w-[640px] flex flex-col gap-[20px]">
          {/* Mode Tabs */}
          <div className="flex gap-[8px] w-full">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`flex-1 py-[12px] rounded-[12px] font-bold text-[16px] leading-normal transition-colors ${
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
              className={`flex-1 py-[12px] rounded-[12px] font-bold text-[16px] leading-normal transition-colors ${
                mode === 'login'
                  ? 'bg-[#c8312b] text-white'
                  : 'bg-[#fbe9cf] text-[#2b1b14] hover:bg-[#f6dec0]'
              }`}
            >
              შესვლა
            </button>
          </div>

          <Button type="button" variant="secondary" fullWidth onClick={handleGoogle} disabled={submitting}>
            გაგრძელება Google-ით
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
              placeholder="nika@example.com"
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
            <input
              id="auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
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
                placeholder="buymeakhinkali.ge/შენი-სახელი"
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
        </form>
      </div>
    </div>
  );
}
