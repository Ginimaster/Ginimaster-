import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Gauge,
  Globe,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Type as TypeIcon,
  Users,
} from 'lucide-react';
import { MarqueeSpeed, SiteSettings } from '../types/siteSettings';
import { HeaderMarquee } from './HeaderMarquee';

interface AdminPanelProps {
  settings: SiteSettings;
  adminPin: string;
  onSaveSettings: (next: SiteSettings) => Promise<boolean>;
  onResetSettings: () => Promise<SiteSettings | null>;
  onBack: () => void;
}

const SPEED_OPTIONS: Array<{ value: MarqueeSpeed; label: string }> = [
  { value: '0.5', label: 'x0.5' },
  { value: '1', label: 'x1' },
  { value: '2', label: 'x2' },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  settings,
  onSaveSettings,
  onResetSettings,
  onBack,
}) => {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSavedNotice(false);
    const ok = await onSaveSettings(draft);
    setSaving(false);
    if (ok) {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } else {
      setErrorMsg('ცვლილებების შენახვა ვერ მოხერხდა.');
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setErrorMsg(null);
    const resetVal = await onResetSettings();
    setSaving(false);
    if (resetVal) {
      setDraft(resetVal);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } else {
      setErrorMsg('სტანდარტულზე დაბრუნება ვერ მოხერხდა.');
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#090B14] text-slate-100">
      {/* Sticky Top Action Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090B14]/90 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="უკან დაბრუნება"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-white truncate">
                ადმინ პანელი
              </h1>
              <p className="text-xs text-slate-400 truncate">
                საიტის ტექსტების, სტრიქონისა და კონტაქტის მართვა
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="min-h-[44px] px-3 sm:px-4 rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">აღდგენა</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="min-h-[44px] px-4 sm:px-5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-xs sm:text-sm font-semibold text-white flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {savedNotice ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>შენახულია</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 shrink-0" />
                  <span>{saving ? 'ინახება...' : 'შენახვა'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <form
        onSubmit={handleSave}
        className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-16"
      >
        {errorMsg && (
          <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* Section 1: Running Header Marquee */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Gauge className="w-4 h-4 text-indigo-300 shrink-0" />
              <h2 className="font-display text-lg font-semibold text-white">
                მორბენალი სტრიქონი ჰედერში
              </h2>
            </div>

            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  marqueeEnabled: !prev.marqueeEnabled,
                }))
              }
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                draft.marqueeEnabled
                  ? 'bg-emerald-500/20 border-emerald-400/35 text-emerald-200'
                  : 'bg-white/[0.04] border-white/12 text-slate-400'
              }`}
            >
              {draft.marqueeEnabled ? 'ჩართულია' : 'გამორთულია'}
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              სასურველი ტექსტი
            </label>
            <textarea
              rows={2}
              value={draft.marqueeText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, marqueeText: e.target.value }))
              }
              placeholder="შეიყვანეთ მორბენალი სტრიქონის ტექსტი..."
              className="w-full rounded-2xl border border-white/12 bg-slate-950/60 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-300">
              მოძრაობის სისწრაფე
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-slate-950/70 self-start">
              {SPEED_OPTIONS.map((opt) => {
                const active = draft.marqueeSpeed === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, marqueeSpeed: opt.value }))
                    }
                    className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold tabular-nums transition-colors ${
                      active
                        ? 'bg-indigo-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Marquee Preview */}
          {draft.marqueeEnabled && draft.marqueeText.trim() && (
            <div className="pt-2 space-y-1.5">
              <span className="block text-[11px] text-slate-400">
                ცოცხალი პრევიუ
              </span>
              <div className="rounded-xl overflow-hidden border border-white/10">
                <HeaderMarquee
                  text={draft.marqueeText}
                  speed={draft.marqueeSpeed}
                />
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Site Header & Hero Description */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <TypeIcon className="w-4 h-4 text-amber-300 shrink-0" />
            <h2 className="font-display text-lg font-semibold text-white">
              საიტის აღწერა და მთავარი ტექსტები
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                ბრენდის სახელი (ჰედერი)
              </label>
              <input
                type="text"
                value={draft.brandName}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, brandName: e.target.value }))
                }
                className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                ჰედერის ქვესათაური
              </label>
              <input
                type="text"
                value={draft.headerTagline}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    headerTagline: e.target.value,
                  }))
                }
                className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              ზედა მცირე წარწერა (Eyebrow)
            </label>
            <input
              type="text"
              value={draft.heroEyebrow}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, heroEyebrow: e.target.value }))
              }
              className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              მთავარი სათაური
            </label>
            <input
              type="text"
              value={draft.heroTitle}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, heroTitle: e.target.value }))
              }
              className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              საიტის აღწერა
            </label>
            <textarea
              rows={3}
              value={draft.heroDescription}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  heroDescription: e.target.value,
                }))
              }
              className="w-full rounded-2xl border border-white/12 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
        </section>

        {/* Section 3: Tutors Copy */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-rose-300 shrink-0" />
            <h2 className="font-display text-lg font-semibold text-white">
              მასწავლებლების ბარათები
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(['gini', 'gina'] as const).map((tid) => {
              const t = draft.tutors[tid];
              return (
                <div
                  key={tid}
                  className="space-y-3 pt-3 border-t border-white/[0.08] md:border-t-0 md:pt-0"
                >
                  <p className="text-xs font-semibold text-indigo-300">
                    {tid === 'gini' ? 'ჯინი (კაცის პროფილი)' : 'ჯინა (ქალის პროფილი)'}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={t.nameKa}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tutors: {
                            ...prev.tutors,
                            [tid]: { ...prev.tutors[tid], nameKa: e.target.value },
                          },
                        }))
                      }
                      placeholder="სახელი (ქარ)"
                      className="min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <input
                      type="text"
                      value={t.nameEn}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tutors: {
                            ...prev.tutors,
                            [tid]: { ...prev.tutors[tid], nameEn: e.target.value },
                          },
                        }))
                      }
                      placeholder="Name (EN)"
                      className="min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={t.styleKa}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        tutors: {
                          ...prev.tutors,
                          [tid]: { ...prev.tutors[tid], styleKa: e.target.value },
                        },
                      }))
                    }
                    placeholder="სტილის აღწერა"
                    className="w-full rounded-xl border border-white/12 bg-slate-950/60 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <input
                    type="text"
                    value={t.greetingPreviewKa}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        tutors: {
                          ...prev.tutors,
                          [tid]: {
                            ...prev.tutors[tid],
                            greetingPreviewKa: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="მისალმების ტექსტი"
                    className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4: Contact & Footer */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-emerald-300 shrink-0" />
              <h2 className="font-display text-lg font-semibold text-white">
                კონტაქტი და ფუტერი
              </h2>
            </div>

            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    showContact: !prev.contact.showContact,
                  },
                }))
              }
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                draft.contact.showContact
                  ? 'bg-emerald-500/20 border-emerald-400/35 text-emerald-200'
                  : 'bg-white/[0.04] border-white/12 text-slate-400'
              }`}
            >
              {draft.contact.showContact ? 'ნაჩვენებია' : 'დამალულია'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>ტელეფონი</span>
              </label>
              <input
                type="text"
                value={draft.contact.phone}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, phone: e.target.value },
                  }))
                }
                className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>ელ. ფოსტა</span>
              </label>
              <input
                type="text"
                value={draft.contact.email}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, email: e.target.value },
                  }))
                }
                className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>მისამართი</span>
              </label>
              <input
                type="text"
                value={draft.contact.address}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, address: e.target.value },
                  }))
                }
                className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>სოციალური ქსელი / ბმული</span>
              </label>
              <input
                type="text"
                value={draft.contact.websiteOrSocial}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, websiteOrSocial: e.target.value },
                  }))
                }
                className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              ფუტერის ტექსტი
            </label>
            <input
              type="text"
              value={draft.footerNote}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, footerNote: e.target.value }))
              }
              className="w-full min-h-[44px] rounded-xl border border-white/12 bg-slate-950/60 px-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
        </section>
      </form>
    </div>
  );
};
