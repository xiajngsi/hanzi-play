import React, { useEffect, useState } from 'react';
import type { StoryTheme } from '../types/literacy';

interface StorySceneArtworkProps {
  theme: StoryTheme;
  title: string;
  imageUrl?: string;
  printMode?: boolean;
  compact?: boolean;
  stageMode?: boolean;
}

export const StorySceneArtwork: React.FC<StorySceneArtworkProps> = ({
  theme,
  title,
  imageUrl,
  printMode = false,
  compact = false,
  stageMode = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const frameClass = compact
    ? 'aspect-[21/9]'
    : stageMode
      ? 'aspect-[16/9] sm:aspect-[21/10] sm:max-h-[275px]'
      : 'aspect-[16/9]';

  if (imageUrl && !imgFailed) {
    const isExternal = /^https?:\/\//i.test(imageUrl);
    return (
      <div className={`relative w-full overflow-hidden bg-slate-100 ${frameClass}`}>
        <img
          src={imageUrl}
          alt={`${title} 绘本插图`}
          referrerPolicy={isExternal ? 'no-referrer' : undefined}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  // Fallback / default serene hand-crafted vector storybook scene (also doubles as printable coloring frame)
  const palette: Record<
    StoryTheme,
    { skyTop: string; skyBottom: string; hill1: string; hill2: string; accent: string; secondary: string }
  > = {
    'warm-daily': {
      skyTop: '#FFF7ED',
      skyBottom: '#FFEDD5',
      hill1: '#FED7AA',
      hill2: '#FDBA74',
      accent: '#EA580C',
      secondary: '#0F766E',
    },
    'forest-friends': {
      skyTop: '#F0FDF4',
      skyBottom: '#DCFCE7',
      hill1: '#BBF7D0',
      hill2: '#86EFAC',
      accent: '#15803D',
      secondary: '#D97706',
    },
    'nature-weather': {
      skyTop: '#F0F9FF',
      skyBottom: '#E0F2FE',
      hill1: '#BAE6FD',
      hill2: '#A7F3D0',
      accent: '#0284C7',
      secondary: '#F59E0B',
    },
    'bedtime-stars': {
      skyTop: '#EEF2FF',
      skyBottom: '#E0E7FF',
      hill1: '#C7D2FE',
      hill2: '#A5B4FC',
      accent: '#4338CA',
      secondary: '#F59E0B',
    },
  };

  const colors = palette[theme] ?? palette['warm-daily'];

  return (
    <div className={`story-artwork-fallback relative w-full overflow-hidden ${frameClass}`}>
      <svg
        viewBox="0 0 640 320"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label={`${title} 简约绘本风景插画`}
      >
        <defs>
          <linearGradient id={`sky-${theme}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.skyTop} />
            <stop offset="100%" stopColor={colors.skyBottom} />
          </linearGradient>
        </defs>

        <rect width="640" height="320" fill={`url(#sky-${theme})`} />

        {/* Celestial motif */}
        {theme === 'bedtime-stars' ? (
          <g>
            <path
              d="M520 56 A32 32 0 1 0 554 96 A25 25 0 1 1 520 56 Z"
              fill={colors.secondary}
              opacity="0.9"
            />
            <circle cx="120" cy="72" r="4" fill={colors.secondary} />
            <circle cx="190" cy="54" r="3" fill={colors.secondary} opacity="0.7" />
            <circle cx="310" cy="68" r="4.5" fill={colors.secondary} opacity="0.85" />
            <circle cx="430" cy="50" r="3" fill={colors.secondary} opacity="0.75" />
            <circle cx="260" cy="108" r="2.5" fill={colors.secondary} opacity="0.6" />
          </g>
        ) : (
          <g>
            <circle cx="520" cy="80" r="34" fill={colors.secondary} opacity="0.85" />
            <circle cx="520" cy="80" r="46" fill={colors.secondary} opacity="0.18" />
            {/* Soft clouds */}
            <g fill="#FFFFFF" opacity="0.88">
              <ellipse cx="148" cy="86" rx="38" ry="16" />
              <ellipse cx="176" cy="82" rx="28" ry="14" />
              <ellipse cx="348" cy="68" rx="34" ry="13" />
              <ellipse cx="372" cy="65" rx="22" ry="11" />
            </g>
          </g>
        )}

        {/* Distant rolling hills */}
        <path
          d="M0 232 Q160 176 320 218 T640 202 L640 320 L0 320 Z"
          fill={colors.hill1}
        />
        <path
          d="M0 264 Q200 220 410 256 T640 242 L640 320 L0 320 Z"
          fill={colors.hill2}
        />

        {/* Cozy cottage & trees silhouette */}
        <g transform="translate(96, 176)">
          <rect x="0" y="34" width="66" height="46" rx="4" fill="#FFFFFF" stroke={colors.accent} strokeWidth="2.5" />
          <polygon points="-8,36 33,4 74,36" fill={colors.accent} opacity="0.85" />
          <rect x="24" y="52" width="18" height="28" rx="9" fill={colors.secondary} opacity="0.75" />
          <circle cx="14" cy="54" r="5" fill={colors.skyBottom} stroke={colors.accent} strokeWidth="1.5" />
        </g>

        {/* Rounded trees */}
        <g transform="translate(210, 190)">
          <rect x="13" y="38" width="6" height="28" rx="3" fill="#92400E" opacity="0.65" />
          <circle cx="16" cy="28" r="20" fill={colors.accent} opacity="0.55" />
        </g>
        <g transform="translate(468, 198)">
          <rect x="15" y="36" width="6" height="26" rx="3" fill="#92400E" opacity="0.65" />
          <circle cx="18" cy="24" r="22" fill={colors.accent} opacity="0.45" />
        </g>

        {/* Gentle winding path / stream */}
        <path
          d="M280 320 Q330 278 310 250 T380 220"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Subtle print-only coloring cue when printed in large storybook layout without AI art */}
        {printMode && !compact && (
          <text
            x="320"
            y="302"
            textAnchor="middle"
            fontSize="12"
            fill="#64748B"
          >
            小朋友绘本小画框 · 读完故事可以接着画一画
          </text>
        )}
      </svg>
    </div>
  );
};
