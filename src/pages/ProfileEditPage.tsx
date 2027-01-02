import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { ACCOUNT_SETTINGS_SUB_TABS, SubNavTabs } from '../components/SubNavTabs';
import { getDashboardNav } from '../constants/dashboardNav';
import { Button } from '../components/Button';
import { QrCode, downloadQrSvg } from '../components/QrCode';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { computeMinKhinkaliCount, computePresetCounts } from '../utils/donationLimits';

const QrPosterBuilder = lazy(() =>
  import('../components/QrPosterBuilder').then((m) => ({ default: m.QrPosterBuilder }))
);

export function ProfileEditPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [about, setAbout] = useState('');
  const [price, setPrice] = useState('1');
  const [minDonation, setMinDonation] = useState('1');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    refreshDashboard();
  }, [user, authLoading, navigate, refreshDashboard]);

  useEffect(() => {
    if (!dashboard?.creator) return;
    setName(dashboard.creator.name);
    setTagline(dashboard.creator.tagline);
    setAbout(dashboard.creator.about);
    setPrice(String(dashboard.creator.khinkaliPrice));
    setMinDonation(String(Math.max(1, dashboard.creator.minDonationGel ?? 1)));
    setAvatarUrl(dashboard.creator.avatarUrl);
  }, [dashboard]);

  const slug = dashboard?.creator.slug || '';

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.updateProfile({
        name: name.trim(),
        tagline: tagline.trim(),
        about: about.trim(),
        khinkaliPrice: Math.max(1, parseInt(price, 10) || 1),
        minDonationGel: Math.max(1, Math.min(1000, parseInt(minDonation, 10) || 1)),
      });
      await refreshDashboard();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const res = await api.uploadAvatar(file);
      setAvatarUrl(res.avatarUrl);
      await refreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ფოტოს ატვირთვა ვერ მოხერხდა');
    }
  };

  const sidebarItems = getDashboardNav('/dashboard/profile');

  return (
    <SidebarShell items={sidebarItems}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px] w-full">
        <div className="flex flex-col gap-[4px]">
          <h1 className="m-0 font-extrabold text-[#2b1b14] text-[28px] lg:text-[32px] leading-normal">
            გვერდის რედაქტირება
          </h1>
          <p className="m-0 font-normal text-[#7a675b] text-[16px] leading-normal">
            შეცვალე ის, რასაც მხარდამჭერები ნახავენ.
          </p>
        </div>

        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'ინახება...' : saved ? 'შენახულია' : 'შენახვა'}
        </Button>
      </div>

      <SubNavTabs tabs={ACCOUNT_SETTINGS_SUB_TABS} />

      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/20 text-[#c8312b] rounded-[18px] px-[20px] py-[12px] text-[15px] font-bold">
          {error}
        </div>
      )}

      {/* Content */}
      <div className="flex flex-col xl:flex-row gap-[24px] items-stretch xl:items-start w-full">
        {/* Form Card */}
        <div className="flex-1 bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px] min-w-0">
          <div className="flex items-center gap-[18px]">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className="size-[88px] rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="size-[88px] rounded-full bg-[#f2a93b] flex items-center justify-center shrink-0">
                <span className="font-bold text-white text-[36.96px] leading-none">
                  {(name.trim() || 'ნ')[0]}
                </span>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleAvatarChange}
            />
            <Button
              variant="secondary"
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              ფოტოს შეცვლა
            </Button>
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="edit-name" className="font-bold text-[#2b1b14] text-[14px]">
              სახელი
            </label>
            <input
              id="edit-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="edit-tagline" className="font-bold text-[#2b1b14] text-[14px]">
              მოკლე აღწერა
            </label>
            <input
              id="edit-tagline"
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="edit-about" className="font-bold text-[#2b1b14] text-[14px]">
              ჩემს შესახებ
            </label>
            <textarea
              id="edit-about"
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] h-[120px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none resize-none focus:border-[#c8312b]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[16px] w-full">
            <div className="flex flex-col gap-[8px]">
              <label htmlFor="edit-price" className="font-bold text-[#2b1b14] text-[14px]">
                ხინკლის ფასი (₾)
              </label>
              <input
                id="edit-price"
                type="number"
                min={1}
                max={500}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b] tabular-nums"
              />
            </div>

            <div className="flex flex-col gap-[8px]">
              <label htmlFor="edit-min-donation" className="font-bold text-[#2b1b14] text-[14px]">
                მინიმალური დონაცია (₾)
              </label>
              <input
                id="edit-min-donation"
                type="number"
                min={1}
                max={1000}
                value={minDonation}
                onChange={(e) => setMinDonation(e.target.value)}
                className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[12px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#8e7a6c] outline-none focus:border-[#c8312b] tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col gap-[8px] -mt-[6px]">
            <div className="flex flex-wrap items-center gap-[6px]">
              <span className="text-[12px] font-bold text-[#7a675b]">სწრაფი არჩევა:</span>
              {[1, 3, 5, 10, 20].map((val) => {
                const active = (parseInt(minDonation, 10) || 1) === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setMinDonation(String(val))}
                    className={`rounded-[999px] px-[10px] py-[3px] text-[12px] font-bold border cursor-pointer transition-colors tabular-nums ${
                      active
                        ? 'bg-[#c8312b] border-[#c8312b] text-white'
                        : 'bg-[#fff6e9] border-[#e6d3b8] text-[#2b1b14] hover:border-[#c8312b]/60'
                    }`}
                  >
                    {val} ₾
                  </button>
                );
              })}
            </div>
            {(() => {
              const p = Math.max(1, parseInt(price, 10) || 1);
              const m = Math.max(1, parseInt(minDonation, 10) || 1);
              const minCnt = computeMinKhinkaliCount(m, p);
              const presets = computePresetCounts(m, p);
              return (
                <p className="m-0 text-[12.5px] text-[#7a675b] tabular-nums">
                  პირველი ოფცია შენს გვერდზე:{' '}
                  <strong className="text-[#2b1b14]">
                    {minCnt} ხინკალი ({minCnt * p} ₾)
                  </strong>{' '}
                  · სწრაფი ღილაკები: {presets.join(' / ')}
                </p>
              );
            })()}
          </div>
        </div>

        {/* QR Card */}
        <div className="w-full xl:w-[360px] bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px] items-center shrink-0">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px] leading-normal">შენი QR კოდი</h2>
          <QrCode slug={slug} />
          <p className="m-0 font-normal text-[#7a675b] text-[15px] leading-normal">
            buymeakhinkali.ge/{slug || '...'}
          </p>
          <Button variant="secondary" fullWidth onClick={() => slug && downloadQrSvg(slug)} disabled={!slug}>
            ჩამოტვირთვა
          </Button>
        </div>
      </div>

      {/* Printable Offline Counter Stand / Poster Builder */}
      <Suspense
        fallback={
          <div className="w-full h-[180px] rounded-[24px] bg-white border border-[#e6d3b8] animate-pulse" />
        }
      >
        <QrPosterBuilder
          creatorName={name || dashboard?.creator.name || 'ავტორი'}
          tagline={tagline || dashboard?.creator.tagline || ''}
          slug={slug}
          khinkaliPrice={Math.max(1, parseInt(price, 10) || dashboard?.creator.khinkaliPrice || 1)}
          verified={dashboard?.creator.verified}
        />
      </Suspense>
    </SidebarShell>
  );
}
