import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarShell } from '../components/SidebarShell';
import { Button } from '../components/Button';
import { QrCode, downloadQrSvg } from '../components/QrCode';
import { QrPosterBuilder } from '../components/QrPosterBuilder';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

export function ProfileEditPage() {
  const { user, authLoading, dashboard, refreshDashboard } = useApp();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [about, setAbout] = useState('');
  const [price, setPrice] = useState('1');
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
    setAvatarUrl(dashboard.creator.avatarUrl);
  }, [dashboard]);

  const slug = dashboard?.creator.slug || 'nika';

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.updateProfile({
        name: name.trim(),
        tagline: tagline.trim(),
        about: about.trim(),
        khinkaliPrice: Math.max(1, parseInt(price, 10) || 1),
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

  const sidebarItems = [
    { label: 'მთავარი', to: '/dashboard' },
    { label: 'მხარდამჭერები', to: '/dashboard/supporters' },
    { label: '🥂 სადღეგრძელოები', to: '/dashboard/greetings' },
    { label: 'მიზნები', to: '/dashboard/goal' },
    { label: 'ანალიტიკა', to: '/dashboard/analytics' },
    { label: 'სტრიმი და ბონუსები', to: '/dashboard/widgets' },
    { label: 'გადახდები', to: '/dashboard/payments' },
    { label: 'გვერდის რედაქტირება', to: '/dashboard/profile', active: true },
    { label: 'პარამეტრები', to: '/dashboard/settings' },
  ];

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

      {error && (
        <div className="bg-[#fdecea] border border-[#c8312b]/20 text-[#c8312b] rounded-[16px] px-[20px] py-[12px] text-[15px] font-bold">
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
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
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] h-[120px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none resize-none focus:border-[#c8312b]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <label htmlFor="edit-price" className="font-bold text-[#2b1b14] text-[14px]">
              ხინკლის ფასი (₾)
            </label>
            <input
              id="edit-price"
              type="number"
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="bg-[#fffdf9] border border-[#e6d3b8] rounded-[14px] px-[16px] py-[14px] text-[16px] text-[#2b1b14] placeholder:text-[#a89686] outline-none focus:border-[#c8312b]"
            />
          </div>
        </div>

        {/* QR Card */}
        <div className="w-full xl:w-[360px] bg-white border border-[#e6d3b8] rounded-[24px] p-[28px] flex flex-col gap-[16px] items-center shrink-0">
          <h2 className="m-0 font-bold text-[#2b1b14] text-[20px] leading-normal">შენი QR კოდი</h2>
          <QrCode slug={slug} />
          <p className="m-0 font-normal text-[#7a675b] text-[15px] leading-normal">
            buymeakhinkali.ge/{slug}
          </p>
          <Button variant="secondary" fullWidth onClick={() => downloadQrSvg(slug)}>
            ჩამოტვირთვა
          </Button>
        </div>
      </div>

      {/* Printable Offline Counter Stand / Poster Builder */}
      <QrPosterBuilder
        creatorName={name || dashboard?.creator.name || 'ნიკა მელაძე'}
        tagline={tagline || dashboard?.creator.tagline || ''}
        slug={slug}
        khinkaliPrice={Math.max(1, parseInt(price, 10) || dashboard?.creator.khinkaliPrice || 1)}
        verified={dashboard?.creator.verified}
      />
    </SidebarShell>
  );
}
