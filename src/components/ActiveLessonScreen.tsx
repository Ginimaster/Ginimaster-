import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Keyboard,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  X,
} from 'lucide-react';
import { CEFR_DESCRIPTIONS_KA, TEACHER_PROFILES } from '../data/teachers';
import { useGeminiLiveLesson } from '../hooks/useGeminiLiveLesson';
import {
  CefrLevel,
  CurriculumBookId,
  TeacherId,
  TeachingMethodId,
  TranscriptEntry,
} from '../types/lesson';
import { VoiceVisualizerOrb } from './VoiceVisualizerOrb';

interface ActiveLessonScreenProps {
  teacherId: TeacherId;
  methodId: TeachingMethodId;
  bookId: CurriculumBookId;
  onExitHome: () => void;
  onLessonComplete: (
    transcript: TranscriptEntry[],
    detectedLevel: CefrLevel | null,
    durationSeconds: number
  ) => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ActiveLessonScreen: React.FC<ActiveLessonScreenProps> = ({
  teacherId,
  methodId,
  bookId,
  onExitHome,
  onLessonComplete,
}) => {
  const teacher = TEACHER_PROFILES[teacherId];
  const {
    phase,
    errorMsg,
    micPermissionDenied,
    isMuted,
    isAiSpeaking,
    isUserSpeaking,
    aiLevel,
    micLevel,
    detectedLevel,
    transcript,
    elapsedSeconds,
    toggleMute,
    sendTextMessage,
    finishLesson,
    skipFarewellAndFinishNow,
  } = useGeminiLiveLesson({
    teacherId,
    methodId,
    bookId,
    onLessonComplete,
  });

  const [showTextInput, setShowTextInput] = useState(false);
  const [draftText, setDraftText] = useState('');
  const subtitleEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    subtitleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  useEffect(() => {
    if (micPermissionDenied) {
      setShowTextInput(true);
    }
  }, [micPermissionDenied]);

  const handleSendDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim()) return;
    sendTextMessage(draftText);
    setDraftText('');
  };

  const stateHintKa =
    phase === 'connecting'
      ? `${teacher.nameKa} შემოდის ხაზზე...`
      : phase === 'finishing'
        ? `${teacher.nameKa} აჯამებს გაკვეთილს...`
        : phase === 'error'
          ? 'კავშირის შეცდომა'
          : isAiSpeaking
            ? `${teacher.nameKa} საუბრობს`
            : isMuted
              ? 'მიკროფონი გამორთულია'
              : isUserSpeaking
                ? 'გისმენს...'
                : 'შენი ჯერია — ისაუბრე თავისუფლად';

  return (
    <div className="min-h-dvh h-dvh flex flex-col bg-[#090B14] text-slate-100 relative overflow-hidden">
      {/* Subtle ambient background */}
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
      >
        <div
          className="absolute top-12 left-1/2 -translate-x-1/2 w-[420px] h-[420px] rounded-full blur-[140px] opacity-20"
          style={{ backgroundColor: teacher.secondaryHex }}
        />
      </div>

      {/* Compact Sticky Top Bar (<= 56px) */}
      <header className="relative z-20 h-14 shrink-0 w-full max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-white/[0.06] bg-[#090B14]/80 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onExitHome}
            aria-label="მთავარ ეკრანზე დაბრუნება"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm sm:text-base font-semibold text-white truncate">
              <span>{teacher.nameKa}</span>
              <span className="text-slate-500 font-normal">·</span>
              <span className="text-slate-400 font-normal text-xs sm:text-sm tabular-nums">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>
          </div>
        </div>

        {/* Detected English Level Indicator */}
        <div className="shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-xs sm:text-sm whitespace-nowrap">
          <span className="text-slate-400">დონე:</span>
          {detectedLevel ? (
            <span className="font-display font-bold text-indigo-300 tabular-nums">
              {detectedLevel}
              {CEFR_DESCRIPTIONS_KA[detectedLevel]
                ? ` · ${CEFR_DESCRIPTIONS_KA[detectedLevel]}`
                : ''}
            </span>
          ) : (
            <span className="text-slate-200 font-medium">შეფასება</span>
          )}
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="relative z-10 flex-1 min-h-0 w-full max-w-4xl mx-auto px-4 sm:px-6 flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center py-3 sm:py-6">
        {/* Visualizer Orb Stage */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center shrink-0 py-1 sm:py-4">
          <VoiceVisualizerOrb
            teacher={teacher}
            aiLevel={aiLevel}
            micLevel={micLevel}
            isAiSpeaking={isAiSpeaking}
            isUserSpeaking={isUserSpeaking}
            isMuted={isMuted}
            isConnecting={phase === 'connecting'}
          />

          <p className="mt-2 sm:mt-3 text-xs sm:text-sm font-medium text-slate-300 text-center">
            {stateHintKa}
          </p>

          {phase === 'finishing' && (
            <button
              type="button"
              onClick={skipFarewellAndFinishNow}
              className="mt-2 text-xs text-indigo-300 hover:text-indigo-200 underline underline-offset-4 py-1 px-2"
            >
              შეჯამების ნახვა ახლავე
            </button>
          )}
        </div>

        {/* Live Synchronized Subtitles Panel */}
        <section
          aria-label="Live synchronized subtitles"
          aria-live="polite"
          className="lg:col-span-7 flex-1 min-h-0 w-full flex flex-col rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-xl overflow-hidden mt-2 lg:mt-0 lg:h-[420px]"
        >
          <div className="px-4 py-2.5 border-b border-white/[0.07] flex items-center justify-between text-xs text-slate-400 shrink-0">
            <span>სუბტიტრები რეალურ დროში · Live Captions</span>
            {micPermissionDenied && (
              <span className="text-amber-300">ტექსტური რეჟიმი</span>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto subtitle-scroll px-4 py-3 space-y-3">
            {errorMsg ? (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200 space-y-3">
                <p>{errorMsg}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onExitHome}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors"
                  >
                    მთავარზე დაბრუნება
                  </button>
                </div>
              </div>
            ) : transcript.length === 0 ? (
              <div className="h-full min-h-[100px] flex items-center justify-center text-center px-4">
                <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                  {phase === 'connecting'
                    ? `${teacher.nameKa} ემზადება გაკვეთილის დასაწყებად...`
                    : `${teacher.nameKa} მალე მოგესალმება ქართულად. ყველაფერი, რასაც ორივე იტყვით, აქ გამოჩნდება.`}
                </p>
              </div>
            ) : (
              transcript.map((entry, idx) => {
                const isTeacher = entry.speaker === 'teacher';
                const isLatest = idx === transcript.length - 1;
                return (
                  <div
                    key={entry.id}
                    className={`flex flex-col ${
                      isTeacher ? 'items-start' : 'items-end'
                    }`}
                  >
                    <span className="text-[11px] text-slate-400 mb-1 px-1">
                      {isTeacher ? teacher.nameKa : 'შენ'}
                    </span>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm sm:text-[15px] leading-relaxed ${
                        isTeacher
                          ? 'bg-white/[0.07] text-slate-100 border border-white/10'
                          : 'bg-indigo-500/20 text-indigo-50 border border-indigo-400/25'
                      } ${isLatest ? 'ring-1 ring-white/15' : ''}`}
                    >
                      {entry.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={subtitleEndRef} />
          </div>

          {/* Optional Text Input Drawer (useful in quiet spaces or if mic denied) */}
          {showTextInput && phase === 'active' && (
            <div className="p-2.5 border-t border-white/[0.08] bg-slate-950/60 shrink-0 space-y-2">
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => sendTextMessage('ვერ გავიგე')}
                  className="shrink-0 min-h-[36px] px-3 py-1 rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/10 text-xs text-slate-200 whitespace-nowrap transition-colors"
                >
                  ვერ გავიგე
                </button>
                <button
                  type="button"
                  onClick={() => sendTextMessage('კი, ამიხსენი ქართულად')}
                  className="shrink-0 min-h-[36px] px-3 py-1 rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/10 text-xs text-slate-200 whitespace-nowrap transition-colors"
                >
                  ამიხსენი ქართულად
                </button>
                <button
                  type="button"
                  onClick={() => sendTextMessage('მზად ვარ, დავიწყოთ')}
                  className="shrink-0 min-h-[36px] px-3 py-1 rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/10 text-xs text-slate-200 whitespace-nowrap transition-colors"
                >
                  მზად ვარ
                </button>
              </div>
              <form onSubmit={handleSendDraft} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="დაწერე ქართულად ან ინგლისურად..."
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <button
                  type="submit"
                  aria-label="გაგზავნა"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white flex items-center justify-center transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </section>
      </main>

      {/* Bottom Ergonomic Thumb-Zone Controls */}
      <footer className="relative z-20 shrink-0 w-full max-w-4xl mx-auto px-5 sm:px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-4 max-w-md mx-auto">
          {/* Subtle Stop / Finish Lesson button */}
          <button
            type="button"
            onClick={finishLesson}
            disabled={phase === 'finishing'}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-white/12 bg-white/[0.04] hover:bg-rose-500/15 hover:border-rose-400/30 text-slate-200 hover:text-rose-200 text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <PhoneOff className="w-4 h-4 shrink-0" />
            <span>დასრულება</span>
          </button>

          {/* Large Primary Microphone Toggle */}
          <button
            type="button"
            onClick={toggleMute}
            disabled={micPermissionDenied || phase !== 'active'}
            aria-label={
              isMuted ? 'მიკროფონის ჩართვა' : 'მიკროფონის გამორთვა'
            }
            className={`relative w-[72px] h-[72px] rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 shrink-0 ${
              micPermissionDenied
                ? 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                : isMuted
                  ? 'bg-slate-800/90 text-rose-300 border border-rose-400/35 hover:bg-slate-800'
                  : 'bg-indigo-500 text-white shadow-[0_0_32px_-4px_rgba(99,102,241,0.7)] hover:bg-indigo-400'
            }`}
          >
            {isMuted || micPermissionDenied ? (
              <MicOff className="w-7 h-7" />
            ) : (
              <Mic className="w-7 h-7" />
            )}
          </button>

          {/* Subtle Keyboard / Text Assist Toggle */}
          <button
            type="button"
            onClick={() => setShowTextInput((prev) => !prev)}
            aria-label={
              showTextInput ? 'კლავიატურის დამალვა' : 'ტექსტური პასუხი'
            }
            className={`min-h-[48px] min-w-[48px] px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              showTextInput
                ? 'border-indigo-400/40 bg-indigo-500/20 text-indigo-200'
                : 'border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300'
            }`}
          >
            {showTextInput ? (
              <X className="w-4 h-4" />
            ) : (
              <Keyboard className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">ტექსტი</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
