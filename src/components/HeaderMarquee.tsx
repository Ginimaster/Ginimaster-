import React from 'react';
import { MarqueeSpeed } from '../types/siteSettings';

interface HeaderMarqueeProps {
  text: string;
  speed: MarqueeSpeed;
}

const SPEED_DURATION_MAP: Record<MarqueeSpeed, string> = {
  '0.5': '34s',
  '1': '18s',
  '2': '9s',
};

export const HeaderMarquee: React.FC<HeaderMarqueeProps> = ({ text, speed }) => {
  const cleanText = text.trim();
  if (!cleanText) return null;

  const duration = SPEED_DURATION_MAP[speed] || '18s';

  return (
    <div className="w-full overflow-hidden border-y border-white/[0.08] bg-indigo-500/[0.08] backdrop-blur-md">
      <div
        className="animate-marquee py-2"
        style={{ '--marquee-duration': duration } as React.CSSProperties}
      >
        <div className="flex items-center shrink-0 gap-10 pr-10 text-xs sm:text-sm font-medium text-indigo-100/95 whitespace-nowrap">
          <span>{cleanText}</span>
          <span aria-hidden="true" className="text-indigo-400/70">
            ·
          </span>
          <span>{cleanText}</span>
          <span aria-hidden="true" className="text-indigo-400/70">
            ·
          </span>
        </div>
        <div
          aria-hidden="true"
          className="flex items-center shrink-0 gap-10 pr-10 text-xs sm:text-sm font-medium text-indigo-100/95 whitespace-nowrap"
        >
          <span>{cleanText}</span>
          <span className="text-indigo-400/70">·</span>
          <span>{cleanText}</span>
          <span className="text-indigo-400/70">·</span>
        </div>
      </div>
    </div>
  );
};
