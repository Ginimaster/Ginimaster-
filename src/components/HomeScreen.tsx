import React, { useRef } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Globe,
  Mail,
  MapPin,
  Mic,
  Phone,
  Volume2,
  X,
} from 'lucide-react';
import { CURRICULUM_BOOKS, TEACHING_METHODS } from '../data/curriculum';
import { CEFR_DESCRIPTIONS_KA, TEACHER_PROFILES } from '../data/teachers';
import {
  CurriculumBookId,
  LessonSummary,
  TeacherId,
  TeachingMethodId,
} from '../types/lesson';
import { SiteSettings } from '../types/siteSettings';
import { HeaderMarquee } from './HeaderMarquee';

interface HomeScreenProps {
  siteSettings: SiteSettings;
  selectedMethod: TeachingMethodId;
  selectedBook: CurriculumBookId;
  onChangeMethod: (methodId: TeachingMethodId) => void;
  onChangeBook: (bookId: CurriculumBookId) => void;
  onSelectTeacher: (teacherId: TeacherId) => void;
  onSecretAdminTrigger: () => void;
  lastSummary: LessonSummary | null;
  onDismissSummary: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  siteSettings,
  selectedMethod,
  selectedBook,
  onChangeMethod,
  onChangeBook,
  onSelectTeacher,
  onSecretAdminTrigger,
  lastSummary,
  onDismissSummary,
}) => {
  const tapTimestampsRef = useRef<number[]>([]);

  const handleBrandTap = (e: React.MouseEvent) => {
    e.preventDefault();
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t <= 2500);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 5) {
      tapTimestampsRef.current = [];
      onSecretAdminTrigger();
    }
  };

  const teachers = (['gini', 'gina'] as const).map((id) => {
    const base = TEACHER_PROFILES[id];
    const custom = siteSettings.tutors[id];
    return {
      ...base,
      nameKa: custom?.nameKa || base.nameKa,
      nameEn: custom?.nameEn || base.nameEn,
      genderLabelKa: custom?.genderLabelKa || base.genderLabelKa,
      genderLabelEn: custom?.genderLabelEn || base.genderLabelEn,
      styleKa: custom?.styleKa || base.styleKa,
      greetingPreviewKa: custom?.greetingPreviewKa || base.greetingPreviewKa,
    };
  });

  const { contact } = siteSettings;
  const hasContactInfo =
    contact.showContact &&
    Boolean(
      contact.phone.trim() ||
        contact.email.trim() ||
        contact.address.trim() ||
        contact.websiteOrSocial.trim()
    );

  return (
    <div className="min-h-dvh flex flex-col bg-[#090B14] text-slate-100 relative overflow-x-hidden">
      {/* Subtle ambient background gradients */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-32 left-1/4 w-96 h-96 rounded-full bg-indigo-600/15 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-amber-500/10 blur-[120px]" />
      </div>

      {/* Header with Brand Wordmark & Optional Running Marquee */}
      <header className="relative z-10 w-full">
        <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 pt-5 pb-3.5 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={handleBrandTap}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 select-none text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-lg"
          >
            {siteSettings.brandName}
          </button>
          <span className="text-xs sm:text-sm text-slate-400 whitespace-nowrap shrink-0 truncate">
            {siteSettings.headerTagline}
          </span>
        </div>

        {siteSettings.marqueeEnabled && siteSettings.marqueeText.trim() && (
          <HeaderMarquee
            text={siteSettings.marqueeText}
            speed={siteSettings.marqueeSpeed}
          />
        )}
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-6 sm:pt-8 pb-10 flex flex-col justify-center">
        {/* Hero Intro */}
        <section className="max-w-2xl mb-8 sm:mb-10">
          <p className="text-xs sm:text-sm text-indigo-300/90 font-medium mb-2.5">
            {siteSettings.heroEyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.15] text-balance mb-3.5">
            {siteSettings.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-300/90 leading-relaxed max-w-xl">
            {siteSettings.heroDescription}
          </p>
        </section>

        {/* Teacher Selection Cards */}
        <section
          aria-label="Choose your AI English teacher"
          className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-stretch"
        >
          {teachers.map((teacher) => {
            const isMale = teacher.id === 'gini';
            return (
              <button
                key={teacher.id}
                type="button"
                onClick={() => onSelectTeacher(teacher.id)}
                className="group relative text-left rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-xl p-5 sm:p-6 transition-all duration-200 hover:bg-white/[0.06] hover:border-white/20 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 flex flex-col justify-between overflow-hidden"
              >
                {/* Soft hover accent glow */}
                <div
                  className="pointer-events-none absolute -top-24 -right-24 w-52 h-52 rounded-full blur-3xl opacity-20 group-hover:opacity-35 transition-opacity duration-200"
                  style={{ backgroundColor: teacher.accentHex }}
                  aria-hidden="true"
                />

                <div className="relative flex items-start gap-4 sm:gap-5 mb-5">
                  <div
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 bg-slate-900 border border-white/10"
                    style={{
                      boxShadow: `0 10px 30px -12px ${teacher.accentHex}55`,
                    }}
                  >
                    <img
                      src={teacher.portraitUrl}
                      alt={`${teacher.nameKa} (${teacher.nameEn})`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>

                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white tracking-tight">
                        {teacher.nameKa}{' '}
                        <span className="text-base sm:text-lg font-medium text-slate-400">
                          {teacher.nameEn}
                        </span>
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 mt-1">
                      <Volume2
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: teacher.accentHex }}
                      />
                      <span>{teacher.genderLabelKa}</span>
                      <span aria-hidden="true">·</span>
                      <span>{teacher.genderLabelEn}</span>
                    </div>

                    <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                      {teacher.styleKa}
                    </p>
                  </div>
                </div>

                {/* Preview quote & action row */}
                <div className="relative pt-4 border-t border-white/[0.08] flex flex-col gap-4">
                  <p className="text-xs sm:text-sm text-slate-400 italic leading-relaxed">
                    {teacher.greetingPreviewKa}
                  </p>

                  <div
                    className={`w-full min-h-[48px] px-5 py-3 rounded-2xl font-medium text-sm sm:text-base flex items-center justify-between transition-colors duration-200 ${
                      isMale
                        ? 'bg-amber-400/15 text-amber-200 border border-amber-400/25 group-hover:bg-amber-400 group-hover:text-slate-950'
                        : 'bg-rose-400/15 text-rose-200 border border-rose-400/25 group-hover:bg-rose-400 group-hover:text-slate-950'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <Mic className="w-4 h-4 shrink-0" />
                      <span>საუბრის დაწყება · {teacher.nameKa}</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* Interactive Learning Method & Textbook Curriculum Focus */}
        <section
          aria-label="სწავლების მეთოდი და წიგნების პროგრამა"
          className="mt-7 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-sm sm:text-base font-semibold text-white">
                სწავლის მეთოდი
              </h2>
              <span className="text-xs text-slate-400">
                {TEACHING_METHODS.find((m) => m.id === selectedMethod)?.label}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TEACHING_METHODS.map((method) => {
                const active = selectedMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => onChangeMethod(method.id)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      active
                        ? 'bg-indigo-500 text-white border-indigo-400/60'
                        : 'bg-white/[0.03] text-slate-300 border-white/10 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    {method.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {TEACHING_METHODS.find((m) => m.id === selectedMethod)?.descriptionKa}
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-sm sm:text-base font-semibold text-white">
                სასწავლო წიგნები
              </h2>
              <span className="text-xs text-slate-400">
                {CURRICULUM_BOOKS.find((b) => b.id === selectedBook)?.label}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CURRICULUM_BOOKS.map((book) => {
                const active = selectedBook === book.id;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => onChangeBook(book.id)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      active
                        ? 'bg-amber-400/20 text-amber-200 border-amber-400/40'
                        : 'bg-white/[0.03] text-slate-300 border-white/10 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    {book.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {CURRICULUM_BOOKS.find((b) => b.id === selectedBook)?.descriptionKa}
            </p>
          </div>
        </section>

        {/* Last Lesson Recap (if present in localStorage) */}
        {lastSummary && (
          <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex items-center gap-2.5 text-sm font-medium text-slate-200">
                <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>ბოლო გაკვეთილის შეჯამება</span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="text-indigo-300 tabular-nums">
                  {lastSummary.level}
                  {CEFR_DESCRIPTIONS_KA[lastSummary.level]
                    ? ` (${CEFR_DESCRIPTIONS_KA[lastSummary.level]})`
                    : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={onDismissSummary}
                aria-label="დახურვა"
                className="min-h-[40px] min-w-[40px] -m-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-3">
              {lastSummary.summaryKa}
            </p>
            <p className="text-xs sm:text-sm text-amber-200/90 font-medium">
              „{lastSummary.encouragementKa}“
            </p>
          </section>
        )}
      </main>

      {/* Contact & Footer */}
      {(hasContactInfo || siteSettings.footerNote.trim()) && (
        <footer className="relative z-10 w-full border-t border-white/[0.06] bg-white/[0.015]">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm text-slate-400">
            {hasContactInfo && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {contact.phone.trim() && (
                  <a
                    href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 hover:text-slate-200 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="tabular-nums">{contact.phone}</span>
                  </a>
                )}
                {contact.email.trim() && (
                  <a
                    href={`mailto:${contact.email.trim()}`}
                    className="inline-flex items-center gap-1.5 hover:text-slate-200 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{contact.email}</span>
                  </a>
                )}
                {contact.address.trim() && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{contact.address}</span>
                  </span>
                )}
                {contact.websiteOrSocial.trim() && (
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{contact.websiteOrSocial}</span>
                  </span>
                )}
              </div>
            )}

            {siteSettings.footerNote.trim() && (
              <p className="text-xs text-slate-500">{siteSettings.footerNote}</p>
            )}
          </div>
        </footer>
      )}
    </div>
  );
};
