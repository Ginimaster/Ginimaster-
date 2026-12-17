import React from 'react';
import { TeacherProfile } from '../types/lesson';

interface VoiceVisualizerOrbProps {
  teacher: TeacherProfile;
  aiLevel: number;
  micLevel: number;
  isAiSpeaking: boolean;
  isUserSpeaking: boolean;
  isMuted: boolean;
  isConnecting: boolean;
}

const WAVE_BARS = 32;

export const VoiceVisualizerOrb: React.FC<VoiceVisualizerOrbProps> = ({
  teacher,
  aiLevel,
  micLevel,
  isAiSpeaking,
  isUserSpeaking,
  isMuted,
  isConnecting,
}) => {
  const activeEnergy = isAiSpeaking
    ? Math.max(0.18, aiLevel)
    : isUserSpeaking
      ? Math.max(0.15, micLevel)
      : 0.04;

  const primaryColor = isAiSpeaking
    ? teacher.accentHex
    : isUserSpeaking
      ? '#34D399'
      : teacher.secondaryHex;

  const outerScale = 1 + activeEnergy * 0.24;
  const ringScale = 1 + activeEnergy * 0.14;

  return (
    <div
      className="relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64 select-none"
      aria-hidden="true"
    >
      {/* Ambient radial glow */}
      <div
        className="absolute inset-0 rounded-full blur-3xl transition-transform duration-150 will-change-transform"
        style={{
          background: `radial-gradient(circle, ${primaryColor}55 0%, ${teacher.secondaryHex}22 50%, transparent 72%)`,
          transform: `scale(${outerScale})`,
          opacity: isConnecting ? 0.35 : 0.65 + activeEnergy * 0.35,
        }}
      />

      {/* Reactive outer orbital ring */}
      <div
        className="absolute inset-4 rounded-full border transition-transform duration-150 will-change-transform"
        style={{
          borderColor: `${primaryColor}44`,
          transform: `scale(${ringScale})`,
        }}
      />

      {/* Radial frequency waveform bars */}
      <svg
        viewBox="0 0 240 240"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        {Array.from({ length: WAVE_BARS }).map((_, idx) => {
          const angle = (idx / WAVE_BARS) * Math.PI * 2;
          const harmonic =
            Math.sin(idx * 0.9 + activeEnergy * 12) * 0.5 + 0.5;
          const barLen = isConnecting
            ? 5
            : 4 + activeEnergy * (16 + harmonic * 20);
          const innerR = 74;
          const outerR = innerR + barLen;
          const x1 = 120 + Math.cos(angle) * innerR;
          const y1 = 120 + Math.sin(angle) * innerR;
          const x2 = 120 + Math.cos(angle) * outerR;
          const y2 = 120 + Math.sin(angle) * outerR;

          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={primaryColor}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeOpacity={isConnecting ? 0.25 : 0.45 + activeEnergy * 0.55}
            />
          );
        })}
      </svg>

      {/* Core glass orb framing tutor portrait */}
      <div
        className={`relative w-32 h-32 sm:w-36 sm:h-36 rounded-full p-1 transition-transform duration-150 will-change-transform ${
          !isAiSpeaking && !isUserSpeaking ? 'animate-orb-breathe' : ''
        }`}
        style={{
          background: `linear-gradient(135deg, ${primaryColor}, ${teacher.secondaryHex})`,
          transform: `scale(${1 + activeEnergy * 0.06})`,
          boxShadow: `0 0 36px -6px ${primaryColor}66`,
        }}
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 relative">
          <img
            src={teacher.portraitUrl}
            alt={`${teacher.nameKa} (${teacher.nameEn})`}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover object-top transition-opacity duration-200 ${
              isMuted && !isAiSpeaking ? 'opacity-85' : 'opacity-100'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent" />
        </div>
      </div>
    </div>
  );
};
