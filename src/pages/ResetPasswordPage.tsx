import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { Button, LinkButton } from '../components/Button';
import { api } from '../lib/api';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 10) {
      setError('პაროლი უნდა შედგებოდეს მინიმუმ 10 სიმბოლოსგან');
      return;
    }
    if (password !== confirm) {
      setError('პაროლები არ ემთხვევა');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.resetPassword({ token, newPassword: password });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'პაროლის შეცვლა ვერ მოხერხდა');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col gap-[32px] items-center justify-center px-[20px] py-[40px]">
      <Logo size="lg" />

      <div className="w-full max-w-[480px] bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] sm:p-[40px] flex flex-col gap-[18px]">
        <h1 className="m-0 font-black text-[#2b1b14] text-[26px] leading-tight">
          ახალი პაროლის დაყენება
        </h1>

        {!token ? (
          <div className="flex flex-col gap-[14px]">
            <p className="m-0 text-[#c8312b] font-bold text-[15px]">
              აღდგენის ბმული არასწორია ან დაზიანებულია.
            </p>
            <LinkButton to="/forgot-password" fullWidth>
              თავიდან მოთხოვნა
            </LinkButton>
          </div>
        ) : done ? (
          <div className="flex flex-col gap-[14px]">
            <div className="bg-[#e3f2e7] border border-[#3f7d4e]/25 text-[#3f7d4e] rounded-[18px] p-[16px] text-[15px] font-bold">
              პაროლი წარმატებით განახლდა! ახლა შეგიძლია შეხვიდე ახალი პაროლით.
            </div>
            <LinkButton to="/auth?mode=login" fullWidth>
              შესვლა ანგარიშზე
            </LinkButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[8px]">
              <label htmlFor="reset-pass" className="font-bold text-[#2b1b14] text-[14px]">
                ახალი პაროლი
              </label>
              <input
                id="reset-pass"
                type="password"
                required
                minLength={10}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="მინიმუმ 10 სიმბოლო"
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
              />
            </div>

            <div className="flex flex-col gap-[8px]">
              <label htmlFor="reset-confirm" className="font-bold text-[#2b1b14] text-[14px]">
                გაიმეორე პაროლი
              </label>
              <input
                id="reset-confirm"
                type="password"
                required
                minLength={10}
                maxLength={128}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
              />
            </div>

            {error && <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>}

            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? 'ინახება...' : 'პაროლის შეცვლა'}
            </Button>

            <Link
              to="/auth?mode=login"
              className="text-center text-[14px] font-bold text-[#7a675b] hover:text-[#2b1b14] no-underline"
            >
              ← უკან შესვლაზე
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
