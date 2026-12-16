import React from 'react';
import type { RadicalItem } from '../types/literacy';

interface RadicalVectorArtProps {
  radical: RadicalItem;
  slot: 'origin' | 'scene';
}

/**
 * Storybook-grade colorful flat-vector illustrations for Fig 1's left ("象形来历")
 * and right ("生活场景") panels. Sharp at any zoom and crisp on A4 print.
 */
export const RadicalVectorArt: React.FC<RadicalVectorArtProps> = ({ radical, slot }) => {
  const t = radical.visualTheme;

  // ====== 1. 三点水 (water_drop) — matches Fig 1 reference ======
  if (t === 'water_drop' || t === 'spring_water') {
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          {/* Cute smiling blue water drop + splashing droplets */}
          <ellipse cx="72" cy="148" rx="34" ry="8" fill="#E0F2FE" />
          <path
            d="M72 34 C92 66, 112 92, 106 122 C101 142, 84 150, 68 148 C48 146, 36 130, 42 108 C47 88, 60 60, 72 34 Z"
            fill="#38BDF8"
          />
          <path
            d="M72 48 C62 72, 52 94, 54 116 C55 128, 62 136, 72 138"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Floating droplets */}
          <path d="M36 68 C40 78, 43 85, 36 90 C29 85, 32 78, 36 68 Z" fill="#0EA5E9" />
          <path d="M108 58 C112 66, 115 72, 108 76 C102 72, 104 66, 108 58 Z" fill="#38BDF8" />
          <circle cx="30" cy="112" r="5" fill="#7DD3FC" />
          <circle cx="114" cy="96" r="4" fill="#7DD3FC" />
          {/* Smiling cute face */}
          <circle cx="62" cy="104" r="4.5" fill="#0F172A" />
          <circle cx="60.5" cy="102.5" r="1.5" fill="#FFFFFF" />
          <circle cx="84" cy="104" r="4.5" fill="#0F172A" />
          <circle cx="82.5" cy="102.5" r="1.5" fill="#FFFFFF" />
          <circle cx="54" cy="111" r="4" fill="#FB7185" opacity="0.55" />
          <circle cx="92" cy="111" r="4" fill="#FB7185" opacity="0.55" />
          <path d="M67 113 Q73 121 79 113" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`sky-water-${radical.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="140" height="180" fill={`url(#sky-water-${radical.id})`} />
        {/* Clouds */}
        <circle cx="32" cy="30" r="14" fill="#FFFFFF" opacity="0.9" />
        <circle cx="48" cy="28" r="16" fill="#FFFFFF" opacity="0.9" />
        <circle cx="62" cy="32" r="12" fill="#FFFFFF" opacity="0.9" />
        {/* Ocean waves */}
        <path d="M0 112 Q25 94 50 112 T100 112 T140 110 L140 180 L0 180 Z" fill="#0284C7" />
        <path d="M0 132 Q30 114 60 132 T120 132 T140 128 L140 180 L0 180 Z" fill="#0EA5E9" />
        <path d="M0 152 Q35 138 70 154 T140 150 L140 180 L0 180 Z" fill="#38BDF8" />
        {/* Leaping golden-orange fish */}
        <g transform="translate(68,84) rotate(-14)">
          <ellipse cx="0" cy="0" rx="24" ry="16" fill="#FB923C" />
          <ellipse cx="-2" cy="4" rx="16" ry="9" fill="#FDBA74" />
          <path d="M20 0 L36 -13 L32 0 L36 13 Z" fill="#F97316" />
          <path d="M-4 -14 Q4 -24 12 -12 Z" fill="#F97316" />
          <circle cx="-11" cy="-3" r="4" fill="#FFFFFF" />
          <circle cx="-12" cy="-3" r="2.2" fill="#0F172A" />
          <path d="M-18 4 Q-13 8 -8 4" fill="none" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* Splash sparkles */}
        <circle cx="36" cy="96" r="3.5" fill="#FFFFFF" />
        <circle cx="104" cy="98" r="4" fill="#FFFFFF" />
        <circle cx="96" cy="76" r="2.5" fill="#FFFFFF" />
      </svg>
    );
  }

  // ====== 2. 四点底 / 火字旁 (fire_dots / flame) — matches Fig 1 reference ======
  if (t === 'fire_dots' || t === 'flame') {
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          {/* Steam puffs */}
          <path d="M52 52 Q48 40 54 32" fill="none" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M70 48 Q74 34 68 24" fill="none" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M88 52 Q92 40 86 32" fill="none" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
          {/* Black cooking pot */}
          <rect x="26" y="64" width="88" height="10" rx="5" fill="#334155" />
          <path d="M34 72 L106 72 L98 106 Q96 114 86 114 L54 114 Q44 114 42 106 Z" fill="#1E293B" />
          <ellipse cx="52" cy="88" rx="6" ry="12" fill="#475569" opacity="0.45" />
          {/* 4 glowing flames under the pot */}
          {[32, 57, 83, 108].map((cx, i) => (
            <g key={i} transform={`translate(${cx}, 148)`}>
              <path
                d="M0 -30 C10 -18, 12 -4, 0 4 C-12 -4, -10 -18, 0 -30 Z"
                fill="#F97316"
              />
              <path
                d="M0 -20 C6 -11, 7 -2, 0 3 C-7 -2, -6 -11, 0 -20 Z"
                fill="#FACC15"
              />
            </g>
          ))}
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`warm-dusk-${radical.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="65%" stopColor="#FDBA74" />
            <stop offset="100%" stopColor="#FB923C" />
          </linearGradient>
        </defs>
        <rect width="140" height="180" fill={`url(#warm-dusk-${radical.id})`} />
        {/* Distant pine silhouettes */}
        <path d="M-5 130 L18 82 L40 130 Z" fill="#B45309" opacity="0.35" />
        <path d="M100 130 L122 78 L145 130 Z" fill="#B45309" opacity="0.35" />
        {/* Tripod sticks */}
        <line x1="70" y1="32" x2="26" y2="152" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
        <line x1="70" y1="32" x2="114" y2="152" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
        <line x1="70" y1="32" x2="70" y2="76" stroke="#475569" strokeWidth="3" />
        {/* Hanging pot */}
        <path d="M44 76 L96 76 L92 108 Q88 116 70 116 Q52 116 48 108 Z" fill="#334155" />
        <ellipse cx="70" cy="76" rx="26" ry="6" fill="#F59E0B" />
        {/* Campfire logs & flames */}
        <rect x="34" y="148" width="72" height="10" rx="5" fill="#92400E" transform="rotate(-10 70 153)" />
        <rect x="34" y="148" width="72" height="10" rx="5" fill="#78350F" transform="rotate(10 70 153)" />
        <path d="M70 108 C88 122, 92 142, 70 152 C48 142, 52 122, 70 108 Z" fill="#EA580C" />
        <path d="M70 120 C80 130, 82 142, 70 150 C58 142, 60 130, 70 120 Z" fill="#FDE047" />
        <circle cx="52" cy="56" r="3" fill="#FFFBEB" opacity="0.8" />
        <circle cx="92" cy="48" r="2.5" fill="#FFFBEB" opacity="0.8" />
      </svg>
    );
  }

  // ====== 3. 山字旁 (mountain) — matches Fig 1 reference ======
  if (t === 'mountain' || t === 'cliff' || t === 'hill_city') {
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          {/* Smiling sun peeking behind mountain */}
          <g transform="translate(96, 62)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="0"
                y1="-26"
                x2="0"
                y2="-20"
                stroke="#F59E0B"
                strokeWidth="3"
                strokeLinecap="round"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r="17" fill="#FBBF24" />
            <circle cx="-5" cy="-2" r="2" fill="#78350F" />
            <circle cx="5" cy="-2" r="2" fill="#78350F" />
            <path d="M-4 4 Q0 8 4 4" fill="none" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
          </g>
          {/* Three lush green mountain peaks */}
          <path d="M12 144 Q28 72 44 102 L58 144 Z" fill="#65A30D" />
          <path d="M84 144 L98 92 Q112 72 128 144 Z" fill="#4D7C0F" />
          <path d="M32 144 Q70 36 108 144 Z" fill="#84CC16" />
          <path d="M56 144 Q70 76 86 144 Z" fill="#65A30D" opacity="0.35" />
          <ellipse cx="70" cy="146" rx="58" ry="6" fill="#DCFCE7" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="180" fill="#E0F2FE" />
        {/* Misty green mountain backdrop */}
        <path d="M-10 180 L38 56 L86 180 Z" fill="#86EFAC" />
        <path d="M56 180 L108 42 L154 180 Z" fill="#34D399" />
        <path d="M98 68 L108 42 L118 68 L108 62 Z" fill="#FFFFFF" />
        {/* Bamboo stalk */}
        <rect x="20" y="18" width="8" height="162" rx="4" fill="#15803D" />
        <ellipse cx="34" cy="48" rx="12" ry="4" fill="#22C55E" transform="rotate(-20 34 48)" />
        <ellipse cx="34" cy="96" rx="12" ry="4" fill="#22C55E" transform="rotate(15 34 96)" />
        {/* Cute climbing panda */}
        <g transform="translate(76, 114)">
          <circle cx="-18" cy="-34" r="8" fill="#1E293B" />
          <circle cx="16" cy="-34" r="8" fill="#1E293B" />
          <ellipse cx="0" cy="14" rx="22" ry="26" fill="#FFFFFF" />
          <ellipse cx="-20" cy="4" rx="9" ry="12" fill="#1E293B" transform="rotate(28 -20 4)" />
          <ellipse cx="22" cy="0" rx="9" ry="12" fill="#1E293B" transform="rotate(-24 22 0)" />
          <ellipse cx="-12" cy="36" rx="9" ry="11" fill="#1E293B" />
          <ellipse cx="14" cy="36" rx="9" ry="11" fill="#1E293B" />
          <circle cx="0" cy="-16" r="20" fill="#FFFFFF" />
          <ellipse cx="-8" cy="-16" rx="5.5" ry="7" fill="#1E293B" transform="rotate(-12 -8 -16)" />
          <ellipse cx="8" cy="-16" rx="5.5" ry="7" fill="#1E293B" transform="rotate(12 8 -16)" />
          <circle cx="-7" cy="-17" r="1.8" fill="#FFFFFF" />
          <circle cx="7" cy="-17" r="1.8" fill="#FFFFFF" />
          <ellipse cx="0" cy="-9" rx="3.5" ry="2.5" fill="#1E293B" />
          <path d="M-4 -4 Q0 0 4 -4" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* Fluffy clouds */}
        <circle cx="18" cy="158" r="16" fill="#FFFFFF" />
        <circle cx="38" cy="162" r="14" fill="#FFFFFF" />
        <circle cx="122" cy="158" r="18" fill="#FFFFFF" />
      </svg>
    );
  }

  // ====== 4. 门字框 / 户字头 (gate / door_single) ======
  if (t === 'gate' || t === 'door_single' || t === 'roof' || t === 'hall' || t === 'house_side' || t === 'cover') {
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          {/* Traditional wooden double gate */}
          <path d="M16 56 L70 30 L124 56 Z" fill="#D97706" />
          <rect x="24" y="56" width="92" height="92" rx="4" fill="#FEF3C7" stroke="#B45309" strokeWidth="4" />
          <rect x="28" y="60" width="40" height="84" fill="#EA580C" rx="2" />
          <rect x="72" y="60" width="40" height="84" fill="#F97316" rx="2" />
          <circle cx="60" cy="102" r="5" fill="#FDE047" />
          <circle cx="80" cy="102" r="5" fill="#FDE047" />
          <rect x="18" y="148" width="104" height="8" rx="4" fill="#CBD5E1" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="180" fill="#FFF7ED" />
        <rect x="0" y="128" width="140" height="52" fill="#86EFAC" />
        {/* Cozy house with warm doorway */}
        <path d="M22 76 L70 36 L118 76 Z" fill="#DC2626" />
        <rect x="30" y="76" width="80" height="68" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />
        <rect x="54" y="96" width="32" height="48" rx="4" fill="#EA580C" />
        <circle cx="79" cy="122" r="3" fill="#FDE047" />
        <rect x="36" y="90" width="12" height="14" rx="2" fill="#38BDF8" />
        <rect x="92" y="90" width="12" height="14" rx="2" fill="#38BDF8" />
        {/* Sun */}
        <circle cx="114" cy="28" r="12" fill="#FBBF24" />
        {/* Garden path */}
        <path d="M58 144 L82 144 L96 180 L44 180 Z" fill="#FDE68A" />
      </svg>
    );
  }

  // ====== 5. 走之底 / 双人旁 / 足字旁 (road / walk_two / foot) ======
  if (t === 'road' || t === 'walk_two' || t === 'foot') {
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          {/* Winding footpath with footprints */}
          <path d="M36 156 C24 122, 108 104, 96 64 C90 44, 62 34, 46 30" fill="none" stroke="#FED7AA" strokeWidth="26" strokeLinecap="round" />
          <path d="M36 156 C24 122, 108 104, 96 64 C90 44, 62 34, 46 30" fill="none" stroke="#F97316" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" />
          {/* Cute footprints */}
          <ellipse cx="48" cy="134" rx="7" ry="11" fill="#0F766E" transform="rotate(-20 48 134)" />
          <ellipse cx="76" cy="102" rx="7" ry="11" fill="#0F766E" transform="rotate(24 76 102)" />
          <ellipse cx="86" cy="64" rx="6" ry="10" fill="#0F766E" transform="rotate(-18 86 64)" />
          <circle cx="46" cy="30" r="8" fill="#EF4444" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="180" fill="#E0F2FE" />
        <circle cx="110" cy="34" r="14" fill="#FBBF24" />
        <path d="M0 120 Q70 98 140 120 L140 180 L0 180 Z" fill="#4ADE80" />
        <path d="M54 114 Q74 140 42 180 L88 180 Q96 142 74 114 Z" fill="#FDE68A" />
        {/* Happy child walking */}
        <g transform="translate(70, 96)">
          <circle cx="0" cy="-22" r="13" fill="#FDBA74" />
          <path d="M-12 -24 Q0 -38 12 -24 Z" fill="#1E293B" />
          <circle cx="-4" cy="-21" r="1.8" fill="#0F172A" />
          <circle cx="4" cy="-21" r="1.8" fill="#0F172A" />
          <path d="M-3 -16 Q0 -13 3 -16" fill="none" stroke="#9A3412" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="-11" y="-8" width="22" height="26" rx="8" fill="#0EA5E9" />
          <line x1="-10" y1="0" x2="-22" y2="12" stroke="#FDBA74" strokeWidth="5" strokeLinecap="round" />
          <line x1="10" y1="0" x2="22" y2="-8" stroke="#FDBA74" strokeWidth="5" strokeLinecap="round" />
          <line x1="-5" y1="18" x2="-12" y2="38" stroke="#1E3A8A" strokeWidth="6" strokeLinecap="round" />
          <line x1="5" y1="18" x2="14" y2="36" stroke="#1E3A8A" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // ====== 6. 木 / 艹 / 禾 / 竹 (plants & nature) ======
  if (t === 'tree' || t === 'grass' || t === 'grain' || t === 'bamboo' || t === 'trunk') {
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          <ellipse cx="70" cy="148" rx="44" ry="8" fill="#DCFCE7" />
          <rect x="62" y="92" width="16" height="54" rx="6" fill="#92400E" />
          <circle cx="70" cy="64" r="34" fill="#22C55E" />
          <circle cx="46" cy="80" r="22" fill="#4ADE80" />
          <circle cx="94" cy="80" r="22" fill="#16A34A" />
          <circle cx="58" cy="62" r="5" fill="#EF4444" />
          <circle cx="84" cy="70" r="5" fill="#EF4444" />
          <circle cx="70" cy="48" r="5" fill="#F97316" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="180" fill="#ECFEFF" />
        <circle cx="30" cy="34" r="14" fill="#FDE047" />
        <rect x="0" y="124" width="140" height="56" fill="#86EFAC" />
        <rect x="44" y="88" width="12" height="44" rx="4" fill="#78350F" />
        <circle cx="50" cy="70" r="24" fill="#16A34A" />
        <rect x="90" y="96" width="10" height="36" rx="4" fill="#78350F" />
        <circle cx="95" cy="80" r="20" fill="#22C55E" />
        {/* Little flowers on grass */}
        <circle cx="28" cy="146" r="6" fill="#F472B6" />
        <circle cx="28" cy="146" r="2.5" fill="#FDE047" />
        <circle cx="74" cy="154" r="6" fill="#FB923C" />
        <circle cx="74" cy="154" r="2.5" fill="#FEF08A" />
        <circle cx="114" cy="144" r="6" fill="#A855F7" />
        <circle cx="114" cy="144" r="2.5" fill="#FEF08A" />
      </svg>
    );
  }

  // ====== 7. 日 / 月 / 雨 / 冰 / 风 / 夕 (sky & weather) ======
  if (t === 'sun' || t === 'moon' || t === 'rain' || t === 'ice' || t === 'wind' || t === 'crescent' || t === 'rays') {
    const isNight = t === 'moon' || t === 'crescent';
    const isCold = t === 'ice' || t === 'rain';
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          {isNight ? (
            <>
              <path d="M88 46 A42 42 0 1 0 104 122 A32 32 0 1 1 88 46 Z" fill="#FBBF24" />
              <circle cx="98" cy="64" r="5" fill="#FDE047" />
              <circle cx="112" cy="88" r="3.5" fill="#FDE047" />
            </>
          ) : isCold ? (
            <>
              <path d="M36 78 C24 78, 22 58, 38 56 C44 40, 72 36, 84 52 C104 50, 114 74, 96 82 L36 82 Z" fill="#60A5FA" />
              {[42, 62, 82, 98].map((x, idx) => (
                <path
                  key={idx}
                  d={`M${x} 96 C${x + 6} 108, ${x + 6} 118, ${x} 122 C${x - 6} 118, ${x - 6} 108, ${x} 96 Z`}
                  fill="#0EA5E9"
                />
              ))}
            </>
          ) : (
            <g transform="translate(70, 90)">
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="-44"
                  x2="0"
                  y2="-34"
                  stroke="#F59E0B"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle r="28" fill="#FBBF24" />
              <circle cx="-9" cy="-4" r="3" fill="#78350F" />
              <circle cx="9" cy="-4" r="3" fill="#78350F" />
              <path d="M-7 6 Q0 13 7 6" fill="none" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
            </g>
          )}
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="180" fill={isNight ? '#1E293B' : isCold ? '#E0F2FE' : '#FEF9C3'} />
        {isNight ? (
          <>
            <path d="M92 34 A24 24 0 1 0 104 78 A18 18 0 1 1 92 34 Z" fill="#FDE047" />
            <circle cx="32" cy="40" r="3" fill="#FEF08A" />
            <circle cx="58" cy="28" r="2" fill="#FEF08A" />
            <circle cx="116" cy="54" r="2.5" fill="#FEF08A" />
            <path d="M0 132 Q70 110 140 132 L140 180 L0 180 Z" fill="#334155" />
          </>
        ) : (
          <>
            <circle cx="70" cy="56" r="22" fill={isCold ? '#38BDF8' : '#F59E0B'} />
            <path d="M0 128 Q70 106 140 128 L140 180 L0 180 Z" fill={isCold ? '#BAE6FD' : '#4ADE80'} />
            <path d="M22 104 Q70 76 118 104" fill="none" stroke="#FB7185" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
            <path d="M28 110 Q70 84 112 110" fill="none" stroke="#FBBF24" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
          </>
        )}
      </svg>
    );
  }

  // ====== 8. 动物家族 (animal / bird / insect / horse / cow) ======
  if (t === 'animal' || t === 'bird' || t === 'insect' || t === 'horse' || t === 'cow') {
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          {t === 'bird' ? (
            <g transform="translate(70, 92)">
              <ellipse cx="0" cy="8" rx="30" ry="22" fill="#38BDF8" />
              <circle cx="-18" cy="-14" r="16" fill="#0EA5E9" />
              <polygon points="-32,-16 -46,-10 -32,-6" fill="#F59E0B" />
              <circle cx="-22" cy="-16" r="3" fill="#0F172A" />
              <path d="M18 4 L40 -10 L36 12 Z" fill="#0284C7" />
              <ellipse cx="4" cy="10" rx="16" ry="9" fill="#BAE6FD" />
            </g>
          ) : t === 'insect' ? (
            <g transform="translate(70, 92)">
              <ellipse cx="-20" cy="-10" rx="22" ry="16" fill="#F472B6" />
              <ellipse cx="20" cy="-10" rx="22" ry="16" fill="#F472B6" />
              <ellipse cx="-16" cy="14" rx="15" ry="12" fill="#FBBF24" />
              <ellipse cx="16" cy="14" rx="15" ry="12" fill="#FBBF24" />
              <rect x="-5" y="-22" width="10" height="48" rx="5" fill="#334155" />
              <path d="M-3 -22 Q-12 -36 -18 -34" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M3 -22 Q12 -36 18 -34" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ) : (
            <g transform="translate(70, 96)">
              {/* Cute puppy / animal friend */}
              <ellipse cx="-24" cy="-20" rx="10" ry="20" fill="#B45309" transform="rotate(15 -24 -20)" />
              <ellipse cx="24" cy="-20" rx="10" ry="20" fill="#B45309" transform="rotate(-15 24 -20)" />
              <circle cx="0" cy="-12" r="28" fill="#F59E0B" />
              <ellipse cx="0" cy="4" rx="16" ry="12" fill="#FEF3C7" />
              <circle cx="-10" cy="-14" r="3.5" fill="#0F172A" />
              <circle cx="10" cy="-14" r="3.5" fill="#0F172A" />
              <ellipse cx="0" cy="-2" rx="5" ry="3.5" fill="#1E293B" />
              <path d="M-6 5 Q0 11 6 5" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          )}
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="180" fill="#ECFDF5" />
        <circle cx="110" cy="30" r="14" fill="#FDE047" />
        <path d="M0 118 Q70 96 140 118 L140 180 L0 180 Z" fill="#4ADE80" />
        <ellipse cx="70" cy="116" rx="28" ry="18" fill="#F59E0B" />
        <circle cx="48" cy="100" r="16" fill="#FBBF24" />
        <circle cx="43" cy="97" r="2.5" fill="#0F172A" />
        <rect x="52" y="128" width="7" height="18" rx="3" fill="#B45309" />
        <rect x="82" y="128" width="7" height="18" rx="3" fill="#B45309" />
        <circle cx="24" cy="150" r="5" fill="#F43F5E" />
        <circle cx="114" cy="148" r="5" fill="#FB923C" />
      </svg>
    );
  }

  // ====== 9. 心 / 言 / 示 / 目 / 口 / 手 / 人 / 女 / 子 (human & emotion) ======
  if (
    t === 'heart_side' ||
    t === 'heart_bottom' ||
    t === 'speech' ||
    t === 'blessing' ||
    t === 'eye' ||
    t === 'look' ||
    t === 'mouth' ||
    t === 'hand' ||
    t === 'palm' ||
    t === 'right_hand' ||
    t === 'person' ||
    t === 'people_roof' ||
    t === 'big_person' ||
    t === 'woman' ||
    t === 'child'
  ) {
    const isHeart = t === 'heart_side' || t === 'heart_bottom' || t === 'blessing';
    const isEye = t === 'eye' || t === 'look';
    const isSpeech = t === 'speech' || t === 'mouth';
    if (slot === 'origin') {
      return (
        <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
          <rect width="140" height="180" fill="#FFFFFF" />
          {isHeart ? (
            <path
              d="M70 138 C32 108, 22 72, 42 54 C54 44, 66 52, 70 62 C74 52, 86 44, 98 54 C118 72, 108 108, 70 138 Z"
              fill="#F43F5E"
            />
          ) : isEye ? (
            <g transform="translate(70, 90)">
              <path d="M-46 0 Q0 -34 46 0 Q0 34 -46 0 Z" fill="#E0F2FE" stroke="#0F172A" strokeWidth="4" />
              <circle r="16" fill="#0284C7" />
              <circle r="8" fill="#0F172A" />
              <circle cx="-5" cy="-5" r="3.5" fill="#FFFFFF" />
            </g>
          ) : isSpeech ? (
            <g transform="translate(70, 88)">
              <rect x="-42" y="-32" width="84" height="58" rx="20" fill="#38BDF8" />
              <polygon points="-14,24 -26,42 4,24" fill="#38BDF8" />
              <circle cx="-16" cy="-4" r="5" fill="#FFFFFF" />
              <circle cx="0" cy="-4" r="5" fill="#FFFFFF" />
              <circle cx="16" cy="-4" r="5" fill="#FFFFFF" />
            </g>
          ) : (
            <g transform="translate(70, 92)">
              <circle cx="0" cy="-32" r="20" fill="#FDBA74" />
              <path d="M-18 -36 Q0 -56 18 -36 Z" fill="#1E293B" />
              <circle cx="-6" cy="-31" r="2.5" fill="#0F172A" />
              <circle cx="6" cy="-31" r="2.5" fill="#0F172A" />
              <path d="M-5 -23 Q0 -18 5 -23" fill="none" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="-20" y="-10" width="40" height="44" rx="16" fill="#14B8A6" />
              <line x1="-20" y1="2" x2="-38" y2="-10" stroke="#FDBA74" strokeWidth="8" strokeLinecap="round" />
              <line x1="20" y1="2" x2="38" y2="-10" stroke="#FDBA74" strokeWidth="8" strokeLinecap="round" />
            </g>
          )}
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="180" fill="#FFF1F2" />
        <rect x="0" y="130" width="140" height="50" fill="#FDE68A" />
        {/* Two smiling friends sharing a heart/book */}
        <circle cx="48" cy="76" r="18" fill="#FDBA74" />
        <rect x="34" y="96" width="28" height="36" rx="10" fill="#0EA5E9" />
        <circle cx="92" cy="76" r="18" fill="#FDBA74" />
        <rect x="78" y="96" width="28" height="36" rx="10" fill="#FB7185" />
        <path
          d="M70 62 C60 52, 56 42, 63 36 C67 33, 70 37, 70 40 C70 37, 73 33, 77 36 C84 42, 80 52, 70 62 Z"
          fill="#F43F5E"
        />
      </svg>
    );
  }

  // ====== 10. Rich Category-Matched Storybook Fallback for all remaining radicals ======
  const palettes: Record<
    RadicalItem['category'],
    { bg: string; primary: string; secondary: string; accent: string }
  > = {
    自然山水: { bg: '#E0F2FE', primary: '#0EA5E9', secondary: '#22C55E', accent: '#FBBF24' },
    人体动作: { bg: '#FFF7ED', primary: '#F97316', secondary: '#14B8A6', accent: '#F43F5E' },
    动物植物: { bg: '#ECFDF5', primary: '#16A34A', secondary: '#84CC16', accent: '#F59E0B' },
    生活器物: { bg: '#FEFCE8', primary: '#D97706', secondary: '#0284C7', accent: '#EC4899' },
    方位门户: { bg: '#F0FDF4', primary: '#0F766E', secondary: '#EA580C', accent: '#FBBF24' },
    心理语言: { bg: '#FDF2F8', primary: '#E11D48', secondary: '#0EA5E9', accent: '#F59E0B' },
  };
  const pal = palettes[radical.category];

  if (slot === 'origin') {
    return (
      <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="180" fill="#FFFFFF" />
        <circle cx="70" cy="88" r="46" fill={pal.bg} />
        <circle cx="70" cy="88" r="36" fill={pal.primary} opacity="0.14" />
        <text
          x="70"
          y="108"
          textAnchor="middle"
          fontSize="58"
          fontWeight="700"
          fill={pal.primary}
          className="font-kai"
        >
          {radical.symbol}
        </text>
        <circle cx="34" cy="44" r="7" fill={pal.accent} opacity="0.7" />
        <circle cx="108" cy="134" r="6" fill={pal.secondary} opacity="0.65" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 140 180" className="h-full w-full" aria-hidden="true">
      <rect width="140" height="180" fill={pal.bg} />
      <circle cx="106" cy="34" r="15" fill={pal.accent} />
      <path d="M0 124 Q70 100 140 124 L140 180 L0 180 Z" fill={pal.secondary} opacity="0.85" />
      {/* Storybook emblem badge showing representative object */}
      <rect x="28" y="64" width="84" height="64" rx="14" fill="#FFFFFF" opacity="0.92" />
      <text
        x="70"
        y="104"
        textAnchor="middle"
        fontSize="34"
        fontWeight="700"
        fill={pal.primary}
        className="font-kai"
      >
        {radical.examples[0].char}
      </text>
      <text x="70" y="121" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
        {radical.examples[0].word}
      </text>
    </svg>
  );
};
