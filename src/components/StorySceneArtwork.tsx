import React, { useEffect, useState } from 'react';
import type { StoryTheme } from '../types/literacy';

interface StorySceneArtworkProps {
  theme: StoryTheme;
  title: string;
  imageUrl?: string;
  printMode?: boolean;
  compact?: boolean;
  printHero?: boolean;
  stageMode?: boolean;
}

export const StorySceneArtwork: React.FC<StorySceneArtworkProps> = ({
  theme,
  title,
  imageUrl,
  printMode = false,
  compact = false,
  printHero = false,
  stageMode = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const frameClass = printHero
    ? 'h-[218px] print:h-[58mm]'
    : compact
      ? 'aspect-[21/9]'
      : stageMode
        ? 'aspect-[16/9] sm:aspect-[21/10] sm:max-h-[295px]'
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
          className="h-full w-full object-cover object-center"
        />
      </div>
    );
  }

  // Fallback playful cartoon adventure vector storybook scene (pirate / beatbox / skeleton cave / magic starship)
  const palette: Record<
    StoryTheme,
    { skyTop: string; skyBottom: string; hill1: string; hill2: string; accent: string; secondary: string }
  > = {
    'warm-daily': {
      // 魔法海盗岛
      skyTop: '#E0F2FE',
      skyBottom: '#BAE6FD',
      hill1: '#38BDF8',
      hill2: '#0284C7',
      accent: '#EA580C',
      secondary: '#F59E0B',
    },
    'forest-friends': {
      // 节奏盒子派对
      skyTop: '#F5F3FF',
      skyBottom: '#EDE9FE',
      hill1: '#C4B5FD',
      hill2: '#8B5CF6',
      accent: '#EC4899',
      secondary: '#FACC15',
    },
    'nature-weather': {
      // 萌酷骷髅探险
      skyTop: '#ECFDF5',
      skyBottom: '#D1FAE5',
      hill1: '#6EE7B7',
      hill2: '#10B981',
      accent: '#7C3AED',
      secondary: '#F59E0B',
    },
    'bedtime-stars': {
      // 魔法星空奇遇
      skyTop: '#1E1B4B',
      skyBottom: '#312E81',
      hill1: '#4338CA',
      hill2: '#3730A3',
      accent: '#FACC15',
      secondary: '#38BDF8',
    },
  };

  const colors = palette[theme] ?? palette['warm-daily'];

  return (
    <div className={`story-artwork-fallback relative w-full overflow-hidden ${frameClass}`}>
      <svg
        viewBox="0 0 640 280"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label={`${title} 卡通冒险绘本插画`}
      >
        <defs>
          <linearGradient id={`sky-${theme}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.skyTop} />
            <stop offset="100%" stopColor={colors.skyBottom} />
          </linearGradient>
        </defs>

        <rect width="640" height="280" fill={`url(#sky-${theme})`} />

        {/* Sky & Magic Sparkles */}
        {theme === 'bedtime-stars' ? (
          <g>
            <path
              d="M526 58 A28 28 0 1 0 556 94 A22 22 0 1 1 526 58 Z"
              fill="#FDE047"
            />
            <circle cx="96" cy="70" r="4" fill="#FDE047" />
            <circle cx="176" cy="56" r="3" fill="#38BDF8" />
            <circle cx="290" cy="72" r="4.5" fill="#FDE047" />
            <circle cx="420" cy="58" r="3.5" fill="#F472B6" />
            <circle cx="235" cy="108" r="2.5" fill="#FFFFFF" opacity="0.8" />
          </g>
        ) : (
          <g>
            <circle cx="536" cy="84" r="26" fill={colors.secondary} opacity="0.92" />
            <circle cx="536" cy="84" r="38" fill={colors.secondary} opacity="0.2" />
            <g fill="#FFFFFF" opacity="0.9">
              <ellipse cx="128" cy="82" rx="38" ry="15" />
              <ellipse cx="156" cy="78" rx="26" ry="13" />
              <ellipse cx="348" cy="72" rx="34" ry="12" />
            </g>
          </g>
        )}

        {/* Rolling waves / hills */}
        <path
          d="M0 198 Q160 156 320 192 T640 180 L640 280 L0 280 Z"
          fill={colors.hill1}
        />
        <path
          d="M0 226 Q200 188 410 222 T640 208 L640 280 L0 280 Z"
          fill={colors.hill2}
        />

        {/* Theme-Specific Hero Cartoon Elements */}
        {theme === 'warm-daily' && (
          /* Magic Pirate Ship + Golden Treasure Island */
          <g>
            <ellipse cx="496" cy="212" rx="88" ry="26" fill="#FDE68A" stroke="#D97706" strokeWidth="2.5" />
            {/* Treasure chest */}
            <rect x="476" y="182" width="42" height="24" rx="4" fill="#B45309" stroke="#451A03" strokeWidth="2.5" />
            <rect x="476" y="191" width="42" height="5" fill="#FACC15" />
            <circle cx="497" cy="193" r="4" fill="#FEF08A" stroke="#451A03" strokeWidth="1.5" />
            {/* Pirate Ship */}
            <g transform="translate(135, 114)">
              <path d="M18 76 L132 76 L116 106 L34 106 Z" fill="#9A3412" stroke="#451A03" strokeWidth="3" />
              <line x1="75" y1="10" x2="75" y2="76" stroke="#451A03" strokeWidth="4" />
              <path d="M78 16 Q128 36 78 68 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
              <path d="M72 24 Q34 40 72 64 Z" fill="#FEF08A" stroke="#0F172A" strokeWidth="2.5" />
              {/* Cute happy skull emblem on sail */}
              <circle cx="96" cy="43" r="7" fill="#0F172A" />
              <circle cx="93.5" cy="42" r="1.8" fill="#FFFFFF" />
              <circle cx="98.5" cy="42" r="1.8" fill="#FFFFFF" />
            </g>
          </g>
        )}

        {theme === 'forest-friends' && (
          /* Beatbox DJ Stage with 3 Colorful Cute Headphone Characters */
          <g>
            {[
              { x: 170, color: '#8B5CF6', note: '♪' },
              { x: 320, color: '#EC4899', note: '♫' },
              { x: 470, color: '#06B6D4', note: '♪' },
            ].map((dj, i) => (
              <g key={i} transform={`translate(${dj.x - 36}, 122)`}>
                <path d="M16 40 C16 14 56 14 56 40" fill="none" stroke="#1E1B4B" strokeWidth="5" />
                <rect x="8" y="34" width="10" height="18" rx="5" fill="#FACC15" stroke="#1E1B4B" strokeWidth="2.2" />
                <rect x="54" y="34" width="10" height="18" rx="5" fill="#FACC15" stroke="#1E1B4B" strokeWidth="2.2" />
                <path d="M22 54 L16 88 L56 88 L50 54 Z" fill={dj.color} stroke="#1E1B4B" strokeWidth="2.5" />
                <circle cx="36" cy="40" r="19" fill={dj.color} stroke="#1E1B4B" strokeWidth="2.5" />
                <circle cx="30" cy="38" r="3" fill="#FFFFFF" />
                <circle cx="42" cy="38" r="3" fill="#FFFFFF" />
                <path d="M30 46 Q36 52 42 46" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
                <text x="56" y="14" fontSize="18" fontWeight="900" fill={dj.color}>{dj.note}</text>
              </g>
            ))}
          </g>
        )}

        {theme === 'nature-weather' && (
          /* Cute Smiling Cartoon Skeleton Explorer & Glowing Treasure Cave */
          <g>
            <path d="M360 220 C360 118 520 118 520 220 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="3" />
            <polygon points="415,176 432,148 448,176" fill="#38BDF8" />
            <polygon points="444,186 458,162 472,186" fill="#FACC15" />
            {/* Cute friendly cartoon skeleton explorer */}
            <g transform="translate(182, 128)">
              <circle cx="38" cy="30" r="22" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
              <rect x="26" y="45" width="24" height="12" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
              <circle cx="30" cy="29" r="5" fill="#1E293B" />
              <circle cx="46" cy="29" r="5" fill="#1E293B" />
              <circle cx="31.5" cy="27.5" r="1.8" fill="#FFFFFF" />
              <circle cx="47.5" cy="27.5" r="1.8" fill="#FFFFFF" />
              <path d="M31 41 Q38 46 45 41" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
              {/* Explorer hat */}
              <ellipse cx="38" cy="11" rx="26" ry="5" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
              <path d="M22 11 Q38 -6 54 11 Z" fill="#D97706" stroke="#78350F" strokeWidth="2" />
              {/* Cute stick ribcage body */}
              <line x1="38" y1="57" x2="38" y2="86" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              <line x1="26" y1="67" x2="50" y2="67" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              <line x1="28" y1="76" x2="48" y2="76" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
            </g>
          </g>
        )}

        {theme === 'bedtime-stars' && (
          /* Magic Door + Cute Smiling Skeleton + Glowing Magic Wand */
          <g>
            <g transform="translate(132, 118)">
              <path d="M0 98 L0 36 A36 36 0 0 1 72 36 L72 98 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="3" />
              <circle cx="56" cy="64" r="5" fill="#FEF08A" />
              <polygon points="36,18 40,29 52,29 42,36 46,47 36,40 26,47 30,36 20,29 32,29" fill="#FEF08A" />
            </g>
            {/* Glowing Magic Wand */}
            <g transform="translate(360, 118) rotate(-22)">
              <rect x="0" y="34" width="76" height="9" rx="4.5" fill="#C084FC" stroke="#FFFFFF" strokeWidth="2" />
              <polygon points="82,16 88,30 104,31 92,40 96,55 82,46 68,55 72,40 60,31 76,30" fill="#FDE047" stroke="#EA580C" strokeWidth="2" />
            </g>
          </g>
        )}

        {printMode && !compact && !printHero && (
          <text
            x="320"
            y="264"
            textAnchor="middle"
            fontSize="12"
            fill={theme === 'bedtime-stars' ? '#E0E7FF' : '#475569'}
          >
            小朋友魔法绘本小画框
          </text>
        )}
      </svg>
    </div>
  );
};
