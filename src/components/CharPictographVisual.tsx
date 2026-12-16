import React, { useEffect, useState } from 'react';
import { RADICAL_BY_ID } from '../data/radicals80';
import { RadicalVectorArt } from './RadicalVectorArt';

interface CharPictographVisualProps {
  char: string;
  radicalId?: number;
  customImageUrl?: string | null;
  alt: string;
}

/**
 * Renders a child-friendly pictographic / visual-memory illustration for any
 * character in a story:
 * 1. Custom AI-generated pictograph image (if generated and cached locally)
 * 2. Bespoke storybook vector SVG for signature standalone/ideograph story chars
 * 3. Radical's storybook pictographic origin SVG (covers all 80 radicals)
 * 4. Warm picture-book visual-memory fallback emblem
 */
export const CharPictographVisual: React.FC<CharPictographVisualProps> = ({
  char,
  radicalId,
  customImageUrl,
  alt,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [customImageUrl]);

  if (customImageUrl && !imgFailed) {
    const isExternal = /^https?:\/\//i.test(customImageUrl);
    return (
      <img
        src={customImageUrl}
        alt={alt}
        referrerPolicy={isExternal ? 'no-referrer' : undefined}
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover"
      />
    );
  }

  // Dedicated storybook vector pictographs for common story characters
  if (char === '青') {
    return (
      <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="140" fill="#F0FDF4" />
        <ellipse cx="70" cy="116" rx="46" ry="12" fill="#BBF7D0" />
        {/* Tender green sprouts rising from spring earth */}
        <path d="M70 112 L70 46" stroke="#16A34A" strokeWidth="7" strokeLinecap="round" />
        <path d="M70 76 C44 74, 34 52, 42 40 C56 42, 68 56, 70 76 Z" fill="#22C55E" />
        <path d="M70 68 C96 64, 106 44, 98 32 C84 34, 72 48, 70 68 Z" fill="#4ADE80" />
        <path d="M70 94 C48 92, 40 80, 46 72 C58 74, 66 84, 70 94 Z" fill="#15803D" />
        <circle cx="96" cy="96" r="5" fill="#FDE047" />
        <circle cx="38" cy="98" r="4" fill="#FDE047" />
      </svg>
    );
  }

  if (char === '飞') {
    return (
      <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="140" fill="#EFF6FF" />
        <circle cx="32" cy="34" r="14" fill="#FFFFFF" />
        <circle cx="48" cy="32" r="16" fill="#FFFFFF" />
        <circle cx="108" cy="108" r="14" fill="#FFFFFF" opacity="0.85" />
        {/* Spreading bird wings echoing 飞 */}
        <path
          d="M28 76 C50 42, 76 42, 92 64 C104 54, 114 54, 120 62 C104 72, 94 82, 78 82 C62 82, 46 92, 34 102 C38 88, 36 82, 28 76 Z"
          fill="#0EA5E9"
        />
        <path d="M48 64 C64 46, 80 48, 92 64" fill="none" stroke="#BAE6FD" strokeWidth="5" strokeLinecap="round" />
        <circle cx="98" cy="64" r="3" fill="#0F172A" />
        <path d="M116 62 L126 65 L116 69 Z" fill="#F59E0B" />
      </svg>
    );
  }

  if (char === '明') {
    return (
      <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="140" fill="#FFFBEB" />
        {/* Bright sun on left */}
        <circle cx="46" cy="70" r="24" fill="#F59E0B" />
        <circle cx="46" cy="70" r="17" fill="#FDE047" />
        {/* Golden crescent moon on right */}
        <path
          d="M104 42 C86 46, 78 64, 84 82 C90 98, 108 104, 120 94 C106 94, 96 84, 96 70 C96 56, 102 48, 104 42 Z"
          fill="#6366F1"
        />
        <circle cx="112" cy="54" r="3.5" fill="#FACC15" />
      </svg>
    );
  }

  if (char === '星') {
    return (
      <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="140" fill="#EEF2FF" />
        <path
          d="M70 24 L82 54 L114 56 L89 76 L97 108 L70 90 L43 108 L51 76 L26 56 L58 54 Z"
          fill="#FACC15"
          stroke="#F59E0B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="62" cy="68" r="3" fill="#0F172A" />
        <circle cx="78" cy="68" r="3" fill="#0F172A" />
        <path d="M65 76 Q70 81 75 76" fill="none" stroke="#9A3412" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (char === '云') {
    return (
      <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="140" fill="#E0F2FE" />
        <path
          d="M36 96 C22 96, 18 76, 32 70 C34 50, 56 40, 74 50 C88 42, 110 52, 108 70 C122 74, 120 96, 104 96 Z"
          fill="#FFFFFF"
          stroke="#7DD3FC"
          strokeWidth="3"
        />
        <circle cx="58" cy="74" r="3.5" fill="#0F172A" />
        <circle cx="82" cy="74" r="3.5" fill="#0F172A" />
        <path d="M64 82 Q70 87 76 82" fill="none" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (char === '家' || char === '安') {
    return (
      <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="140" fill="#FFF7ED" />
        <path d="M22 68 L70 26 L118 68 Z" fill="#EA580C" />
        <rect x="34" y="66" width="72" height="50" rx="6" fill="#FFEDD5" stroke="#FB923C" strokeWidth="3" />
        <rect x="58" y="82" width="24" height="34" rx="4" fill="#F97316" />
        <circle cx="76" cy="100" r="2.5" fill="#FEF3C7" />
        <rect x="42" y="76" width="12" height="12" rx="2" fill="#38BDF8" />
        <rect x="86" y="76" width="12" height="12" rx="2" fill="#38BDF8" />
      </svg>
    );
  }

  if (char === '笑' || char === '乐' || char === '喜') {
    return (
      <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
        <rect width="140" height="140" fill="#FEFCE8" />
        <circle cx="70" cy="70" r="42" fill="#FDE047" stroke="#F59E0B" strokeWidth="3" />
        <path d="M48 62 Q55 54 62 62" fill="none" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M78 62 Q85 54 92 62" fill="none" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="46" cy="74" r="6" fill="#FB7185" opacity="0.55" />
        <circle cx="94" cy="74" r="6" fill="#FB7185" opacity="0.55" />
        <path d="M52 80 Q70 98 88 80" fill="none" stroke="#9A3412" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  // Reuse the 80-radical storybook pictographic origin vector artwork
  const radical = radicalId ? RADICAL_BY_ID.get(radicalId) : undefined;
  if (radical) {
    return <RadicalVectorArt radical={radical} slot="origin" />;
  }

  // Warm picture-book visual-memory fallback emblem
  return (
    <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
      <rect width="140" height="140" fill="#FFFDF5" />
      <circle cx="70" cy="64" r="38" fill="#FEF3C7" />
      {/* Open picture book motif */}
      <path d="M28 52 Q50 44 70 56 L70 104 Q50 94 28 100 Z" fill="#FFFFFF" stroke="#157A6E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M112 52 Q90 44 70 56 L70 104 Q90 94 112 100 Z" fill="#FFFFFF" stroke="#157A6E" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="50" cy="74" r="8" fill="#FDBA74" />
      <path d="M82 68 L100 68 M82 78 L98 78 M82 88 L94 88" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="108" cy="34" r="5" fill="#FACC15" />
      <circle cx="34" cy="34" r="4" fill="#38BDF8" />
    </svg>
  );
};
