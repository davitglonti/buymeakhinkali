import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { Button, LinkButton } from '../components/Button';
import { api } from '../lib/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.forgotPassword(email);
      setMessage(res.message);
      setDevResetUrl(res.devResetUrl ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შეცდომა მოთხოვნის გაგზავნისას');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#fff6e9] flex flex-col gap-[32px] items-center justify-center px-[20px] py-[40px]">
      <Logo size="lg" />

      <div className="w-full max-w-[480px] bg-white border border-[#e6d3b8] rounded-[28px] p-[28px] sm:p-[40px] flex flex-col gap-[18px]">
        <div className="flex flex-col gap-[6px]">
          <h1 className="m-0 font-black text-[#2b1b14] text-[26px] leading-tight">
            პაროლის აღდგენა
          </h1>
          <p className="m-0 text-[#7a675b] text-[15px] leading-[24px]">
            მიუთითე შენი ელფოსტა და გამოგიგზავნით პაროლის შეცვლის ბმულს (ძალაშია 30 წუთი).
          </p>
        </div>

        {message ? (
          <div className="flex flex-col gap-[14px]">
            <div className="bg-[#e3f2e7] border border-[#3f7d4e]/25 text-[#3f7d4e] rounded-[16px] p-[16px] text-[15px] font-bold leading-[22px]">
              {message}
            </div>

            {devResetUrl && (
              <div className="bg-[#fff6e9] border border-[#e6d3b8] rounded-[16px] p-[16px] flex flex-col gap-[10px]">
                <span className="text-[13px] font-bold text-[#7a675b]">
                  ლოკალური რეჟიმი (ელფოსტის ნაცვლად):
                </span>
                <LinkButton to={devResetUrl} fullWidth>
                  გადასვლა პაროლის შეცვლაზე →
                </LinkButton>
              </div>
            )}

            <Link
              to="/auth?mode=login"
              className="text-center text-[14px] font-bold text-[#7a675b] hover:text-[#2b1b14] no-underline"
            >
              ← შესვლაზე დაბრუნება
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[8px]">
              <label htmlFor="forgot-email" className="font-bold text-[#2b1b14] text-[14px]">
                ელფოსტა
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nika@example.com"
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
              />
            </div>

            {error && <p className="m-0 text-[#c8312b] text-[14px] font-bold">{error}</p>}

            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? 'იგზავნება...' : 'აღდგენის ბმულის გაგზავნა'}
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
