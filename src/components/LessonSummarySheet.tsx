import React from 'react';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import { CEFR_DESCRIPTIONS_KA, TEACHER_PROFILES } from '../data/teachers';
import { LessonSummary } from '../types/lesson';

interface LessonSummarySheetProps {
  summary: LessonSummary | null;
  isLoading: boolean;
  onPracticeAgain: () => void;
  onGoHome: () => void;
}

export const LessonSummarySheet: React.FC<LessonSummarySheetProps> = ({
  summary,
  isLoading,
  onPracticeAgain,
  onGoHome,
}) => {
  const teacher = summary
    ? TEACHER_PROFILES[summary.teacherId]
    : TEACHER_PROFILES.gini;

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[#090B14] text-slate-100 px-5 py-8">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 sm:p-8 space-y-6">
        {isLoading || !summary ? (
          <div className="py-12 flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-indigo-300 animate-pulse" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                ვამზადებთ დღევანდელ შეჯამებას...
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                ვაჯამებთ ნასწავლ სიტყვებსა და პროგრესს
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={teacher.portraitUrl}
                  alt={teacher.nameKa}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-2xl object-cover object-top border border-white/10 shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                    გაკვეთილი დასრულდა
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    მასწავლებელი: {teacher.nameKa} ·{' '}
                    <span className="tabular-nums">
                      {Math.max(1, Math.round(summary.durationSeconds / 60))} წთ
                    </span>
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="block text-[11px] text-slate-400">დონე</span>
                <span className="font-display text-2xl font-bold text-indigo-300 tabular-nums">
                  {summary.level}
                </span>
                {CEFR_DESCRIPTIONS_KA[summary.level] && (
                  <span className="block text-[11px] text-slate-400">
                    {CEFR_DESCRIPTIONS_KA[summary.level]}
                  </span>
                )}
              </div>
            </div>

            {/* Summary Prose */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-400">
                რა ვისწავლეთ დღეს
              </h3>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {summary.summaryKa}
              </p>
            </div>

            {/* Key Vocabulary & Phrases */}
            {summary.keyPhrases.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-300" />
                  <span>მთავარი ფრაზები</span>
                </div>
                <div className="divide-y divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-white/[0.025]">
                  {summary.keyPhrases.map((item, idx) => (
                    <div
                      key={idx}
                      className="px-4 py-3 flex items-baseline justify-between gap-4 text-sm"
                    >
                      <span className="font-medium text-white">
                        {item.english}
                      </span>
                      <span className="text-slate-400 text-right">
                        {item.georgian}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Signature Encouragement */}
            <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.07] px-4 py-3.5 text-center">
              <p className="text-sm sm:text-base font-medium text-amber-200 leading-relaxed">
                „{summary.encouragementKa}“
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={onPracticeAgain}
                className="flex-1 min-h-[48px] px-5 py-3 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white font-medium text-sm sm:text-base flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>ახალი გაკვეთილი</span>
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[48px] px-5 py-3 rounded-2xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 font-medium text-sm sm:text-base transition-colors whitespace-nowrap"
              >
                მთავარი ეკრანი
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
