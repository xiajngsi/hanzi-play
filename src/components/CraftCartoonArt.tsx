import React from 'react';
import type {
  BeatboxAccessory,
  CharacterCostumeSpec,
  CraftMascotKind,
  CraftToyThemeId,
} from '../utils/craftThemeEngine';

/**
 * Chunky-outlined, storybook-quality cartoon mascots linked to Chinese radical meanings
 * + Sprunki/Incredibox-style cute Beatbox DJ characters + Dino + Magic Train Conductor.
 * Pure inline SVG so every mascot renders razor-sharp on screen AND on 300dpi Epson A4 prints!
 */
export const CraftMascotSvg: React.FC<{
  kind: CraftMascotKind;
  accessory?: BeatboxAccessory;
  size?: number;
  variantIndex?: number;
}> = ({ kind, accessory = 'water-crown', size = 64, variantIndex = 0 }) => {
  if (kind === 'beatbox-dj') {
    const bodyColors = ['#8B5CF6', '#EC4899', '#06B6D4', '#F59E0B', '#10B981', '#F43F5E'];
    const bodyFill = bodyColors[variantIndex % bodyColors.length];
    const accList: BeatboxAccessory[] = [
      accessory,
      'sun-shades',
      'cat-headphones',
      'flame-mohawk',
      'leaf-antenna',
      'star-cap',
    ];
    const chosenAcc = variantIndex === 0 ? accessory : accList[variantIndex % accList.length];

    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Headphone band */}
        <path
          d="M17 44 C17 18 73 18 73 44"
          fill="none"
          stroke="#1E1B4B"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M17 44 C17 18 73 18 73 44"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Left & Right Ear Cups */}
        <rect x="8" y="38" width="13" height="23" rx="6.5" fill="#FACC15" stroke="#1E1B4B" strokeWidth="3" />
        <rect x="69" y="38" width="13" height="23" rx="6.5" fill="#FACC15" stroke="#1E1B4B" strokeWidth="3" />

        {/* Sprunki / Beatboxer tapered body */}
        <path
          d="M28 60 L22 84 L68 84 L62 60 Z"
          fill={bodyFill}
          stroke="#1E1B4B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Mini EQ sound bars on chest */}
        <rect x="35" y="72" width="4" height="8" rx="1.5" fill="#FEF08A" />
        <rect x="43" y="67" width="4" height="13" rx="1.5" fill="#38BDF8" />
        <rect x="51" y="70" width="4" height="10" rx="1.5" fill="#4ADE80" />

        {/* Big expressive round head */}
        <circle cx="45" cy="45" r="24" fill={bodyFill} stroke="#1E1B4B" strokeWidth="3.2" />
        {/* Soft highlight */}
        <ellipse cx="35" cy="30" rx="6" ry="3" fill="#FFFFFF" opacity="0.32" transform="rotate(-20 35 30)" />

        {/* Radical-linked / Variant Accessory on Top */}
        {chosenAcc === 'water-crown' && (
          <g>
            <path d="M45 6 C45 6 38 15 38 19 C38 23 41 25 45 25 C49 25 52 23 52 19 C52 15 45 6 45 6 Z" fill="#38BDF8" stroke="#1E1B4B" strokeWidth="2.5" />
            <circle cx="34" cy="18" r="3.5" fill="#BAE6FD" stroke="#1E1B4B" strokeWidth="2" />
            <circle cx="56" cy="18" r="3.5" fill="#BAE6FD" stroke="#1E1B4B" strokeWidth="2" />
          </g>
        )}
        {chosenAcc === 'flame-mohawk' && (
          <path
            d="M36 22 L40 9 L46 18 L51 7 L55 22 Z"
            fill="#FB923C"
            stroke="#1E1B4B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
        {chosenAcc === 'leaf-antenna' && (
          <g>
            <line x1="45" y1="21" x2="45" y2="11" stroke="#1E1B4B" strokeWidth="3" strokeLinecap="round" />
            <path d="M45 14 Q34 5 32 14 Q38 19 45 14 Z" fill="#4ADE80" stroke="#1E1B4B" strokeWidth="2.2" />
            <path d="M45 14 Q56 5 58 14 Q52 19 45 14 Z" fill="#86EFAC" stroke="#1E1B4B" strokeWidth="2.2" />
          </g>
        )}
        {chosenAcc === 'cat-headphones' && (
          <g>
            <polygon points="24,28 28,11 39,23" fill={bodyFill} stroke="#1E1B4B" strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="66,28 62,11 51,23" fill={bodyFill} stroke="#1E1B4B" strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="28,25 30,16 36,23" fill="#FDA4AF" />
            <polygon points="62,25 60,16 54,23" fill="#FDA4AF" />
          </g>
        )}
        {chosenAcc === 'star-cap' && (
          <g>
            <path d="M25 27 C28 14 62 14 65 27 Z" fill="#FACC15" stroke="#1E1B4B" strokeWidth="2.6" />
            <path d="M52 24 L74 26 L64 31 Z" fill="#F97316" stroke="#1E1B4B" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="45" cy="20" r="3" fill="#FFFFFF" />
          </g>
        )}

        {/* Eyes or Cool Beatbox Sun-Shades */}
        {chosenAcc === 'sun-shades' ? (
          <g>
            <rect x="26" y="36" width="16" height="12" rx="4" fill="#1E1B4B" stroke="#FACC15" strokeWidth="2.2" />
            <rect x="48" y="36" width="16" height="12" rx="4" fill="#1E1B4B" stroke="#FACC15" strokeWidth="2.2" />
            <line x1="42" y1="41" x2="48" y2="41" stroke="#FACC15" strokeWidth="2.5" />
            <line x1="29" y1="39" x2="34" y2="44" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
            <line x1="51" y1="39" x2="56" y2="44" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <circle cx="36" cy="43" r="6.8" fill="#FFFFFF" stroke="#1E1B4B" strokeWidth="2.4" />
            <circle cx="54" cy="43" r="6.8" fill="#FFFFFF" stroke="#1E1B4B" strokeWidth="2.4" />
            <circle cx="37.5" cy="43" r="3.2" fill="#1E1B4B" />
            <circle cx="55.5" cy="43" r="3.2" fill="#1E1B4B" />
            <circle cx="35.5" cy="40.8" r="1.5" fill="#FFFFFF" />
            <circle cx="53.5" cy="40.8" r="1.5" fill="#FFFFFF" />
          </g>
        )}

        {/* Rosy cheeks & singing beatbox mouth */}
        <circle cx="27" cy="51" r="3.4" fill="#FDA4AF" opacity="0.85" />
        <circle cx="63" cy="51" r="3.4" fill="#FDA4AF" opacity="0.85" />
        <ellipse cx="45" cy="56" rx="5.5" ry="4.5" fill="#1E1B4B" />
        <ellipse cx="45" cy="57.5" rx="3" ry="2" fill="#FB7185" />
      </svg>
    );
  }

  if (kind === 'whale') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Water spout fountain */}
        <path d="M45 25 Q43 12 32 10" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M45 25 Q47 12 58 10" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="28" cy="11" r="3" fill="#7DD3FC" />
        <circle cx="62" cy="11" r="3" fill="#7DD3FC" />
        {/* Tail fin */}
        <path
          d="M68 52 C77 45 83 36 84 44 C85 50 79 54 75 56 C80 58 84 63 80 67 C75 70 70 63 66 59 Z"
          fill="#38BDF8"
          stroke="#0369A1"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Plump cartoon whale body */}
        <path
          d="M12 54 C12 31 28 22 47 22 C64 22 73 35 73 51 C73 66 61 74 43 74 C24 74 12 67 12 54 Z"
          fill="#38BDF8"
          stroke="#0369A1"
          strokeWidth="3.2"
        />
        {/* Creamy striped belly */}
        <path
          d="M15 58 C23 64 46 64 58 60 C55 71 46 73 36 73 C23 73 16 66 15 58 Z"
          fill="#E0F2FE"
        />
        {/* Cute flipper */}
        <path
          d="M42 63 C39 74 49 79 55 72 C57 68 52 63 47 62 Z"
          fill="#0EA5E9"
          stroke="#0369A1"
          strokeWidth="2.6"
        />
        {/* Big shiny eyes & happy smile */}
        <circle cx="28" cy="46" r="4.8" fill="#1E293B" />
        <circle cx="26.5" cy="44.3" r="1.8" fill="#FFFFFF" />
        <circle cx="38" cy="52" r="4.2" fill="#FDA4AF" opacity="0.8" />
        <path d="M18 55 Q25 60 32 56" fill="none" stroke="#0369A1" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'lion-sun') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Scalloped sunny lion mane */}
        {Array.from({ length: 12 }).map((_, i) => (
          <circle
            key={i}
            cx="45"
            cy="14"
            r="10"
            fill="#F97316"
            stroke="#9A3412"
            strokeWidth="2.4"
            transform={`rotate(${i * 30} 45 45)`}
          />
        ))}
        {/* Ears */}
        <circle cx="25" cy="26" r="7" fill="#FDE047" stroke="#9A3412" strokeWidth="2.6" />
        <circle cx="65" cy="26" r="7" fill="#FDE047" stroke="#9A3412" strokeWidth="2.6" />
        {/* Warm golden face */}
        <circle cx="45" cy="46" r="24" fill="#FEF08A" stroke="#9A3412" strokeWidth="3" />
        <circle cx="36" cy="43" r="3.8" fill="#1E293B" />
        <circle cx="54" cy="43" r="3.8" fill="#1E293B" />
        <circle cx="34.8" cy="41.8" r="1.4" fill="#FFFFFF" />
        <circle cx="52.8" cy="41.8" r="1.4" fill="#FFFFFF" />
        <circle cx="28" cy="50" r="4" fill="#FB923C" opacity="0.7" />
        <circle cx="62" cy="50" r="4" fill="#FB923C" opacity="0.7" />
        <polygon points="45,48 41,53 49,53" fill="#B45309" />
        <path d="M39 56 Q45 61 51 56" fill="none" stroke="#9A3412" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'moon-bunny') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Long bunny ears */}
        <ellipse cx="33" cy="23" rx="8" ry="18" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="2.8" transform="rotate(-12 33 23)" />
        <ellipse cx="33" cy="24" rx="4" ry="12" fill="#FBCFE8" transform="rotate(-12 33 24)" />
        <ellipse cx="57" cy="23" rx="8" ry="18" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="2.8" transform="rotate(12 57 23)" />
        <ellipse cx="57" cy="24" rx="4" ry="12" fill="#FBCFE8" transform="rotate(12 57 24)" />
        {/* Round bunny head */}
        <circle cx="45" cy="53" r="24" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="3" />
        {/* Golden crescent charm on forehead */}
        <path d="M47 36 C42 36 40 41 44 43 C47 44 49 43 50 41 C47 41 46 38 47 36 Z" fill="#FACC15" />
        <circle cx="36" cy="52" r="3.8" fill="#1E293B" />
        <circle cx="54" cy="52" r="3.8" fill="#1E293B" />
        <circle cx="34.8" cy="50.6" r="1.4" fill="#FFFFFF" />
        <circle cx="52.8" cy="50.6" r="1.4" fill="#FFFFFF" />
        <circle cx="28" cy="58" r="4" fill="#FDA4AF" opacity="0.8" />
        <circle cx="62" cy="58" r="4" fill="#FDA4AF" opacity="0.8" />
        <path d="M41 59 Q45 63 49 59" fill="none" stroke="#6D28D9" strokeWidth="2.4" strokeLinecap="round" />
        {/* Twinkle star */}
        <polygon points="76,18 78,23 83,23 79,26 80,31 76,28 72,31 73,26 69,23 74,23" fill="#FACC15" />
      </svg>
    );
  }

  if (kind === 'bear-castle') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Little castle crown hat */}
        <path d="M30 24 L30 12 L38 17 L45 10 L52 17 L60 12 L60 24 Z" fill="#FACC15" stroke="#92400E" strokeWidth="2.4" strokeLinejoin="round" />
        {/* Bear round ears */}
        <circle cx="23" cy="31" r="9.5" fill="#D97706" stroke="#78350F" strokeWidth="2.8" />
        <circle cx="23" cy="31" r="4.5" fill="#FDE68A" />
        <circle cx="67" cy="31" r="9.5" fill="#D97706" stroke="#78350F" strokeWidth="2.8" />
        <circle cx="67" cy="31" r="4.5" fill="#FDE68A" />
        {/* Bear head */}
        <circle cx="45" cy="51" r="25" fill="#F59E0B" stroke="#78350F" strokeWidth="3" />
        {/* Muzzle */}
        <ellipse cx="45" cy="58" rx="11" ry="8.5" fill="#FEF3C7" />
        <ellipse cx="45" cy="54" rx="4.5" ry="3.2" fill="#78350F" />
        <path d="M40 61 Q45 65 50 61" fill="none" stroke="#78350F" strokeWidth="2.3" strokeLinecap="round" />
        <circle cx="34" cy="47" r="3.6" fill="#1E293B" />
        <circle cx="56" cy="47" r="3.6" fill="#1E293B" />
        <circle cx="33" cy="45.6" r="1.3" fill="#FFFFFF" />
        <circle cx="55" cy="45.6" r="1.3" fill="#FFFFFF" />
        <circle cx="27" cy="54" r="3.8" fill="#FDA4AF" opacity="0.75" />
        <circle cx="63" cy="54" r="3.8" fill="#FDA4AF" opacity="0.75" />
      </svg>
    );
  }

  if (kind === 'panda-bamboo') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Bamboo stalk behind */}
        <line x1="74" y1="14" x2="74" y2="78" stroke="#16A34A" strokeWidth="6" strokeLinecap="round" />
        <path d="M74 28 Q84 20 86 27 Q80 33 74 28 Z" fill="#4ADE80" stroke="#166534" strokeWidth="1.8" />
        {/* Panda black ears */}
        <circle cx="23" cy="27" r="10" fill="#1E293B" />
        <circle cx="61" cy="27" r="10" fill="#1E293B" />
        {/* White round panda face */}
        <circle cx="42" cy="49" r="25" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.2" />
        {/* Eye patches */}
        <ellipse cx="32" cy="47" rx="7.5" ry="9" fill="#1E293B" transform="rotate(-15 32 47)" />
        <ellipse cx="52" cy="47" rx="7.5" ry="9" fill="#1E293B" transform="rotate(15 52 47)" />
        <circle cx="33" cy="45" r="2.6" fill="#FFFFFF" />
        <circle cx="51" cy="45" r="2.6" fill="#FFFFFF" />
        <circle cx="23" cy="56" r="4" fill="#FDA4AF" opacity="0.8" />
        <circle cx="61" cy="56" r="4" fill="#FDA4AF" opacity="0.8" />
        <ellipse cx="42" cy="55" rx="4" ry="2.8" fill="#1E293B" />
        <path d="M36 61 Q42 66 48 61" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'bee-flower') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Little wings */}
        <ellipse cx="24" cy="36" rx="12" ry="8" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.4" transform="rotate(-25 24 36)" />
        <ellipse cx="66" cy="36" rx="12" ry="8" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.4" transform="rotate(25 66 36)" />
        {/* Antennae */}
        <path d="M37 25 Q31 12 26 14" fill="none" stroke="#3F6212" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M53 25 Q59 12 64 14" fill="none" stroke="#3F6212" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="25" cy="14" r="3.5" fill="#FACC15" stroke="#3F6212" strokeWidth="2" />
        <circle cx="65" cy="14" r="3.5" fill="#FACC15" stroke="#3F6212" strokeWidth="2" />
        {/* Plump striped bee body */}
        <ellipse cx="45" cy="52" rx="23" ry="25" fill="#FDE047" stroke="#3F6212" strokeWidth="3" />
        <path d="M24 58 Q45 64 66 58" fill="none" stroke="#3F6212" strokeWidth="5.5" />
        <path d="M28 68 Q45 73 62 68" fill="none" stroke="#3F6212" strokeWidth="5" />
        {/* Happy face */}
        <circle cx="36" cy="42" r="3.6" fill="#1E293B" />
        <circle cx="54" cy="42" r="3.6" fill="#1E293B" />
        <circle cx="34.8" cy="40.8" r="1.3" fill="#FFFFFF" />
        <circle cx="52.8" cy="40.8" r="1.3" fill="#FFFFFF" />
        <circle cx="29" cy="48" r="3.8" fill="#FDA4AF" opacity="0.8" />
        <circle cx="61" cy="48" r="3.8" fill="#FDA4AF" opacity="0.8" />
        <path d="M40 49 Q45 54 50 49" fill="none" stroke="#3F6212" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'dino-fire') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Spiky cartoon dino crest */}
        <polygon points="48,14 55,25 41,25" fill="#FB923C" stroke="#166534" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="62,22 71,32 56,34" fill="#FB923C" stroke="#166534" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="69,37 80,45 67,50" fill="#FB923C" stroke="#166534" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Cute puff of flame */}
        <path d="M12 45 C6 40 9 33 15 36 C16 32 21 35 19 42 C21 47 15 49 12 45 Z" fill="#FACC15" stroke="#EA580C" strokeWidth="2" />
        {/* Chubby green dino head & body */}
        <path
          d="M22 46 C22 27 36 20 51 23 C65 26 70 40 68 58 C67 70 57 76 42 76 C28 76 22 66 22 46 Z"
          fill="#4ADE80"
          stroke="#166534"
          strokeWidth="3.2"
        />
        {/* Creamy belly */}
        <ellipse cx="38" cy="64" rx="12" ry="9" fill="#FEF9C3" />
        {/* Cute dino face */}
        <circle cx="35" cy="40" r="4.5" fill="#1E293B" />
        <circle cx="33.8" cy="38.5" r="1.7" fill="#FFFFFF" />
        <circle cx="44" cy="48" r="4" fill="#FDA4AF" opacity="0.8" />
        <path d="M24 50 Q31 55 37 51" fill="none" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" />
        {/* Tiny tooth */}
        <polygon points="28,51 31,55 33,51" fill="#FFFFFF" />
      </svg>
    );
  }

  if (kind === 'frog-rain') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Little lotus leaf umbrella hat */}
        <path d="M18 28 Q45 6 72 28 Q45 22 18 28 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.6" />
        {/* Big bulging frog eyes */}
        <circle cx="30" cy="34" r="11" fill="#86EFAC" stroke="#15803D" strokeWidth="2.8" />
        <circle cx="60" cy="34" r="11" fill="#86EFAC" stroke="#15803D" strokeWidth="2.8" />
        <circle cx="30" cy="34" r="6" fill="#FFFFFF" />
        <circle cx="60" cy="34" r="6" fill="#FFFFFF" />
        <circle cx="31" cy="34" r="3" fill="#1E293B" />
        <circle cx="61" cy="34" r="3" fill="#1E293B" />
        {/* Frog head */}
        <ellipse cx="45" cy="56" rx="28" ry="20" fill="#86EFAC" stroke="#15803D" strokeWidth="3" />
        <circle cx="26" cy="56" r="4.5" fill="#FDA4AF" opacity="0.8" />
        <circle cx="64" cy="56" r="4.5" fill="#FDA4AF" opacity="0.8" />
        <path d="M33 58 Q45 67 57 58" fill="none" stroke="#15803D" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'parrot-talk') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Colorful crest feathers */}
        <path d="M38 24 Q34 8 44 12 Q47 6 52 14 Q57 10 55 24 Z" fill="#FACC15" stroke="#9D174D" strokeWidth="2.4" />
        {/* Music note */}
        <path d="M74 16 L74 29 C74 32 70 33 68 31 C66 29 69 26 72 27 L72 18 L81 15 L81 26" fill="none" stroke="#EC4899" strokeWidth="2.6" strokeLinecap="round" />
        {/* Parrot head */}
        <circle cx="44" cy="50" r="24" fill="#F472B6" stroke="#9D174D" strokeWidth="3" />
        {/* White cheek mask */}
        <circle cx="34" cy="48" r="9" fill="#FFFFFF" />
        <circle cx="54" cy="48" r="9" fill="#FFFFFF" />
        <circle cx="35" cy="48" r="3.6" fill="#1E293B" />
        <circle cx="53" cy="48" r="3.6" fill="#1E293B" />
        {/* Cute yellow beak */}
        <path d="M44 50 L37 58 L44 65 L51 58 Z" fill="#FACC15" stroke="#9D174D" strokeWidth="2.4" strokeLinejoin="round" />
      </svg>
    );
  }

  if (kind === 'cat-paw') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Cat pointy ears */}
        <polygon points="20,40 24,14 40,28" fill="#FB923C" stroke="#9A3412" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="70,40 66,14 50,28" fill="#FB923C" stroke="#9A3412" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="25,35 27,21 36,29" fill="#FDA4AF" />
        <polygon points="65,35 63,21 54,29" fill="#FDA4AF" />
        {/* Cat round face */}
        <ellipse cx="45" cy="52" rx="26" ry="23" fill="#FDBA74" stroke="#9A3412" strokeWidth="3" />
        {/* Forehead tabby stripes */}
        <line x1="45" y1="30" x2="45" y2="38" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
        <line x1="39" y1="31" x2="40" y2="37" stroke="#EA580C" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="51" y1="31" x2="50" y2="37" stroke="#EA580C" strokeWidth="2.6" strokeLinecap="round" />
        {/* Eyes & whiskers */}
        <circle cx="35" cy="49" r="3.8" fill="#1E293B" />
        <circle cx="55" cy="49" r="3.8" fill="#1E293B" />
        <circle cx="33.8" cy="47.6" r="1.4" fill="#FFFFFF" />
        <circle cx="53.8" cy="47.6" r="1.4" fill="#FFFFFF" />
        <polygon points="45,53 42,57 48,57" fill="#E11D48" />
        <path d="M39 60 Q45 64 51 60" fill="none" stroke="#9A3412" strokeWidth="2.3" strokeLinecap="round" />
        <line x1="15" y1="53" x2="25" y2="55" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
        <line x1="75" y1="53" x2="65" y2="55" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'train-conductor') {
    return (
      <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
        {/* Cute steam puff */}
        <circle cx="71" cy="14" r="6" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
        <circle cx="62" cy="21" r="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
        {/* Conductor hat */}
        <rect x="24" y="14" width="38" height="16" rx="6" fill="#0284C7" stroke="#0C4A6E" strokeWidth="2.6" />
        <rect x="20" y="27" width="46" height="6" rx="3" fill="#FACC15" stroke="#0C4A6E" strokeWidth="2.4" />
        <circle cx="43" cy="22" r="3.5" fill="#FEF08A" />
        {/* Cheerful bear conductor face */}
        <circle cx="24" cy="39" r="7" fill="#D97706" stroke="#78350F" strokeWidth="2.4" />
        <circle cx="62" cy="39" r="7" fill="#D97706" stroke="#78350F" strokeWidth="2.4" />
        <circle cx="43" cy="54" r="22" fill="#FDBA74" stroke="#78350F" strokeWidth="3" />
        <circle cx="35" cy="51" r="3.6" fill="#1E293B" />
        <circle cx="51" cy="51" r="3.6" fill="#1E293B" />
        <circle cx="33.8" cy="49.8" r="1.3" fill="#FFFFFF" />
        <circle cx="49.8" cy="49.8" r="1.3" fill="#FFFFFF" />
        <circle cx="28" cy="58" r="3.8" fill="#FDA4AF" opacity="0.8" />
        <circle cx="58" cy="58" r="3.8" fill="#FDA4AF" opacity="0.8" />
        <path d="M37 61 Q43 66 49 61" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Default: fox-explorer
  return (
    <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
      {/* Big fox ears */}
      <polygon points="18,42 22,12 42,30" fill="#F97316" stroke="#7C2D12" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="72,42 68,12 48,30" fill="#F97316" stroke="#7C2D12" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="24,36 26,20 37,30" fill="#FEF3C7" />
      <polygon points="66,36 64,20 53,30" fill="#FEF3C7" />
      {/* Fox face */}
      <path
        d="M19 48 C19 31 32 25 45 25 C58 25 71 31 71 48 C71 63 58 74 45 76 C32 74 19 63 19 48 Z"
        fill="#FB923C"
        stroke="#7C2D12"
        strokeWidth="3"
      />
      {/* White cheek fur */}
      <path d="M21 53 Q33 52 45 73 Q31 72 21 53 Z" fill="#FFFBEB" />
      <path d="M69 53 Q57 52 45 73 Q59 72 69 53 Z" fill="#FFFBEB" />
      <circle cx="35" cy="48" r="3.8" fill="#1E293B" />
      <circle cx="55" cy="48" r="3.8" fill="#1E293B" />
      <circle cx="33.8" cy="46.6" r="1.4" fill="#FFFFFF" />
      <circle cx="53.8" cy="46.6" r="1.4" fill="#FFFFFF" />
      <circle cx="45" cy="61" r="3.8" fill="#1E293B" />
    </svg>
  );
};

/**
 * Playful themed topper silhouette & background sparkles rendered directly inside the
 * Pull-Strip Card SVG (viewBox 580x260, card occupies x=150..430, y=26..244).
 * Never obstructs the central cutout hole!
 */
export const PullCardCartoonTopperSvg: React.FC<{
  themeId: CraftToyThemeId;
  mascotKind: CraftMascotKind;
  strokeColor: string;
  fillColor: string;
  sparkleHex: string;
}> = ({ themeId, mascotKind, strokeColor, fillColor, sparkleHex }) => {
  if (themeId === 'beatbox') {
    return (
      <g>
        {/* Giant cartoon DJ headphone arch hugging the card! */}
        <path
          d="M148 112 C148 12 432 12 432 112"
          fill="none"
          stroke="#1E1B4B"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M148 112 C148 12 432 12 432 112"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Earcup bumpers on left & right edges */}
        <rect x="134" y="88" width="22" height="58" rx="11" fill="#FACC15" stroke="#1E1B4B" strokeWidth="3.5" />
        <rect x="424" y="88" width="22" height="58" rx="11" fill="#FACC15" stroke="#1E1B4B" strokeWidth="3.5" />
        {/* Floating music notes */}
        <text x="166" y="232" fontSize="15" fontWeight="900" fill="#7C3AED" opacity="0.65">♪</text>
        <text x="404" y="232" fontSize="15" fontWeight="900" fill="#EC4899" opacity="0.65">♫</text>
      </g>
    );
  }

  if (themeId === 'magic-train') {
    return (
      <g>
        {/* Train chimney + cartoon steam puffs at top-left */}
        <rect x="174" y="4" width="26" height="26" rx="5" fill="#0284C7" stroke="#0C4A6E" strokeWidth="3" />
        <rect x="169" y="2" width="36" height="9" rx="4" fill="#FACC15" stroke="#0C4A6E" strokeWidth="2.8" />
        <circle cx="218" cy="11" r="7" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
        <circle cx="235" cy="9" r="5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
        {/* Train wheels at bottom */}
        <circle cx="192" cy="244" r="14" fill="#334155" stroke="#0F172A" strokeWidth="3" />
        <circle cx="192" cy="244" r="6" fill="#FACC15" />
        <circle cx="388" cy="244" r="14" fill="#334155" stroke="#0F172A" strokeWidth="3" />
        <circle cx="388" cy="244" r="6" fill="#FACC15" />
      </g>
    );
  }

  if (themeId === 'dino-adventure' || mascotKind === 'dino-fire') {
    return (
      <g>
        {/* Cute spiky dinosaur back plates along the top edge */}
        {[192, 240, 288, 336, 384].map((x) => (
          <polygon
            key={x}
            points={`${x - 14},30 ${x},8 ${x + 14},30`}
            fill="#FB923C"
            stroke="#166534"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ))}
        {/* Cute dino footprints at bottom corners */}
        <circle cx="172" cy="226" r="5" fill={sparkleHex} opacity="0.45" />
        <circle cx="408" cy="226" r="5" fill={sparkleHex} opacity="0.45" />
      </g>
    );
  }

  // Animal ears / whale spout / lion crown toppers!
  if (mascotKind === 'whale') {
    return (
      <g>
        {/* Cute water spout fountain above the card */}
        <path d="M290 26 Q286 6 262 8" fill="none" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M290 26 Q294 6 318 8" fill="none" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="255" cy="11" r="4" fill="#7DD3FC" />
        <circle cx="325" cy="11" r="4" fill="#7DD3FC" />
        {/* Cute side whale flippers */}
        <ellipse cx="145" cy="195" rx="14" ry="8" fill="#38BDF8" stroke={strokeColor} strokeWidth="3" transform="rotate(-25 145 195)" />
        <ellipse cx="435" cy="195" rx="14" ry="8" fill="#38BDF8" stroke={strokeColor} strokeWidth="3" transform="rotate(25 435 195)" />
      </g>
    );
  }

  // Default cute rounded animal ears (Bear / Panda / Bunny / Cat / Lion / Fox)
  return (
    <g>
      <circle cx="192" cy="24" r="18" fill={fillColor} stroke={strokeColor} strokeWidth="3.5" />
      <circle cx="192" cy="24" r="9" fill="#FDA4AF" opacity="0.65" />
      <circle cx="388" cy="24" r="18" fill={fillColor} stroke={strokeColor} strokeWidth="3.5" />
      <circle cx="388" cy="24" r="9" fill="#FDA4AF" opacity="0.65" />
      {/* Tiny corner stars */}
      <circle cx="168" cy="224" r="4.5" fill={sparkleHex} opacity="0.65" />
      <circle cx="412" cy="224" r="4.5" fill={sparkleHex} opacity="0.65" />
    </g>
  );
};

/**
 * 6 distinct adorable mini-icons for the 6 doors of Flip-Peek Mystery Board
 * (e.g. 6 Beatbox DJ characters, 6 spotted Dino Eggs, 6 Train Window badges, or 6 Animal pals).
 */
export const FlipDoorCharacterBadge: React.FC<{
  themeId: CraftToyThemeId;
  mascotKind: CraftMascotKind;
  accessory: BeatboxAccessory;
  doorIndex: number;
  size?: number;
}> = ({ themeId, mascotKind, accessory, doorIndex, size = 34 }) => {
  if (themeId === 'beatbox') {
    return (
      <CraftMascotSvg
        kind="beatbox-dj"
        accessory={accessory}
        variantIndex={doorIndex}
        size={size}
      />
    );
  }

  if (themeId === 'dino-adventure') {
    const eggColors = ['#BBF7D0', '#FEF08A', '#FED7AA', '#BAE6FD', '#FBCFE8', '#DDD6FE'];
    const spotColors = ['#16A34A', '#EA580C', '#DC2626', '#0284C7', '#DB2777', '#7C3AED'];
    const fill = eggColors[doorIndex % eggColors.length];
    const spot = spotColors[doorIndex % spotColors.length];
    return (
      <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true">
        <path
          d="M30 6 C17 6 10 24 10 38 C10 50 19 56 30 56 C41 56 50 50 50 38 C50 24 43 6 30 6 Z"
          fill={fill}
          stroke="#166534"
          strokeWidth="2.8"
        />
        {/* Zig-zag hatch crack */}
        <polyline
          points="12,33 21,28 29,35 39,27 48,33"
          fill="none"
          stroke="#166534"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="22" cy="19" r="3.5" fill={spot} opacity="0.7" />
        <circle cx="38" cy="44" r="4.5" fill={spot} opacity="0.7" />
        <circle cx="20" cy="45" r="3" fill={spot} opacity="0.7" />
      </svg>
    );
  }

  if (themeId === 'magic-train') {
    const carColors = ['#F97316', '#0EA5E9', '#10B981', '#EC4899', '#8B5CF6', '#EAB308'];
    const c = carColors[doorIndex % carColors.length];
    return (
      <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true">
        <rect x="8" y="14" width="44" height="30" rx="7" fill={c} stroke="#0F172A" strokeWidth="2.6" />
        <rect x="14" y="20" width="14" height="12" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
        <rect x="32" y="20" width="14" height="12" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
        <circle cx="20" cy="47" r="6" fill="#334155" stroke="#0F172A" strokeWidth="2" />
        <circle cx="40" cy="47" r="6" fill="#334155" stroke="#0F172A" strokeWidth="2" />
      </svg>
    );
  }

  // Animal theme: cycle adorable mascot on door 0 + animal friends!
  const friends: CraftMascotKind[] = [
    mascotKind,
    'whale',
    'panda-bamboo',
    'cat-paw',
    'moon-bunny',
    'lion-sun',
  ];
  return <CraftMascotSvg kind={friends[doorIndex % friends.length]} size={size} />;
};

// ============================================================================
// SWAPPING COSTUME FACE ENGINE (机关变脸/换装核心图层)
// Renders the active theme's cartoon character head wearing the specific
// character-linked costume (hat/glasses/prop + expressive face) — or Mystery ? mode.
// ============================================================================

interface SwappingCostumeHeadProps {
  themeId: CraftToyThemeId;
  mascotKind: CraftMascotKind;
  costume: CharacterCostumeSpec;
  mystery?: boolean;
}

function getHeadStyle(
  themeId: CraftToyThemeId,
  mascotKind: CraftMascotKind,
  costumeAccent: string
): {
  faceFill: string;
  faceStroke: string;
  earKind: 'headphones' | 'dino-egg' | 'bear' | 'whale' | 'bunny' | 'cat' | 'lion' | 'panda' | 'frog' | 'fox';
} {
  if (themeId === 'beatbox') {
    return { faceFill: costumeAccent, faceStroke: '#1E1B4B', earKind: 'headphones' };
  }
  if (themeId === 'dino-adventure') {
    return { faceFill: '#4ADE80', faceStroke: '#166534', earKind: 'dino-egg' };
  }
  if (themeId === 'magic-train') {
    return { faceFill: '#FDBA74', faceStroke: '#78350F', earKind: 'bear' };
  }
  switch (mascotKind) {
    case 'whale':
      return { faceFill: '#7DD3FC', faceStroke: '#0369A1', earKind: 'whale' };
    case 'lion-sun':
      return { faceFill: '#FEF08A', faceStroke: '#9A3412', earKind: 'lion' };
    case 'moon-bunny':
      return { faceFill: '#FFFFFF', faceStroke: '#6D28D9', earKind: 'bunny' };
    case 'panda-bamboo':
      return { faceFill: '#FFFFFF', faceStroke: '#1E293B', earKind: 'panda' };
    case 'frog-rain':
      return { faceFill: '#86EFAC', faceStroke: '#15803D', earKind: 'frog' };
    case 'cat-paw':
      return { faceFill: '#FDBA74', faceStroke: '#9A3412', earKind: 'cat' };
    case 'fox-explorer':
      return { faceFill: '#FB923C', faceStroke: '#7C2D12', earKind: 'fox' };
    case 'dino-fire':
      return { faceFill: '#4ADE80', faceStroke: '#166534', earKind: 'dino-egg' };
    case 'bear-castle':
    default:
      return { faceFill: '#FCD34D', faceStroke: '#78350F', earKind: 'bear' };
  }
}

/**
 * Raw SVG <g> layer in 100x94 local space so it embeds cleanly inside Pull-Strip,
 * Rotary Wheel, and 1:1 Epson A4 print SVG coordinate systems without nested <svg> bugs.
 */
export const SwappingCostumeHeadGroup: React.FC<SwappingCostumeHeadProps> = ({
  themeId,
  mascotKind,
  costume,
  mystery = false,
}) => {
  const { faceFill, faceStroke, earKind } = getHeadStyle(
    themeId,
    mascotKind,
    mystery ? '#8B5CF6' : costume.accentHex
  );
  const effectiveFill = mystery ? '#E2E8F0' : faceFill;
  const effectiveStroke = mystery ? '#475569' : faceStroke;
  const hasGlasses =
    !mystery &&
    (costume.id === 'surf-wave' ||
      costume.id === 'sun-shades' ||
      costume.id === 'lightning-visor' ||
      costume.id === 'snorkel-bubble');

  return (
    <g>
      {/* 1. Theme-specific Ears / Headphones / Mane / Eggshell Collar */}
      {earKind === 'headphones' && (
        <g>
          <path
            d="M20 56 C20 26 80 26 80 56"
            fill="none"
            stroke="#1E1B4B"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M20 56 C20 26 80 26 80 56"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect x="11" y="48" width="12" height="22" rx="6" fill="#FACC15" stroke="#1E1B4B" strokeWidth="2.8" />
          <rect x="77" y="48" width="12" height="22" rx="6" fill="#FACC15" stroke="#1E1B4B" strokeWidth="2.8" />
        </g>
      )}
      {earKind === 'lion' && (
        <g>
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
            <circle
              key={deg}
              cx="50"
              cy="28"
              r="9"
              fill={mystery ? '#CBD5E1' : '#F97316'}
              stroke={effectiveStroke}
              strokeWidth="2"
              transform={`rotate(${deg} 50 58)`}
            />
          ))}
        </g>
      )}
      {earKind === 'bunny' && (
        <g>
          <ellipse cx="35" cy="24" rx="7" ry="15" fill="#FFFFFF" stroke={effectiveStroke} strokeWidth="2.6" transform="rotate(-12 35 24)" />
          <ellipse cx="65" cy="24" rx="7" ry="15" fill="#FFFFFF" stroke={effectiveStroke} strokeWidth="2.6" transform="rotate(12 65 24)" />
          <ellipse cx="35" cy="25" rx="3.4" ry="9" fill="#FBCFE8" transform="rotate(-12 35 25)" />
          <ellipse cx="65" cy="25" rx="3.4" ry="9" fill="#FBCFE8" transform="rotate(12 65 25)" />
        </g>
      )}
      {(earKind === 'bear' || earKind === 'panda') && (
        <g>
          <circle cx="27" cy="39" r="9" fill={earKind === 'panda' ? '#1E293B' : effectiveFill} stroke={effectiveStroke} strokeWidth="2.8" />
          <circle cx="73" cy="39" r="9" fill={earKind === 'panda' ? '#1E293B' : effectiveFill} stroke={effectiveStroke} strokeWidth="2.8" />
          {earKind === 'bear' && (
            <>
              <circle cx="27" cy="39" r="4.2" fill="#FEF3C7" />
              <circle cx="73" cy="39" r="4.2" fill="#FEF3C7" />
            </>
          )}
        </g>
      )}
      {(earKind === 'cat' || earKind === 'fox') && (
        <g>
          <polygon points="22,49 26,25 41,38" fill={effectiveFill} stroke={effectiveStroke} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="78,49 74,25 59,38" fill={effectiveFill} stroke={effectiveStroke} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="27,44 29,32 37,39" fill="#FDA4AF" />
          <polygon points="73,44 71,32 63,39" fill="#FDA4AF" />
        </g>
      )}
      {earKind === 'whale' && (
        <g>
          <ellipse cx="18" cy="64" rx="9" ry="5.5" fill="#38BDF8" stroke={effectiveStroke} strokeWidth="2.5" transform="rotate(-24 18 64)" />
          <ellipse cx="82" cy="64" rx="9" ry="5.5" fill="#38BDF8" stroke={effectiveStroke} strokeWidth="2.5" transform="rotate(24 82 64)" />
        </g>
      )}
      {earKind === 'frog' && (
        <g>
          <circle cx="33" cy="38" r="9" fill={effectiveFill} stroke={effectiveStroke} strokeWidth="2.6" />
          <circle cx="67" cy="38" r="9" fill={effectiveFill} stroke={effectiveStroke} strokeWidth="2.6" />
        </g>
      )}
      {earKind === 'dino-egg' && (
        <g>
          <polygon points="20,56 12,48 22,44" fill="#FB923C" stroke="#166534" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="80,56 88,48 78,44" fill="#FB923C" stroke="#166534" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {/* 2. Main Round Expressive Head */}
      <circle
        cx="50"
        cy="58"
        r="26"
        fill={effectiveFill}
        stroke={effectiveStroke}
        strokeWidth="3.2"
      />
      {/* Cute glossy forehead highlight */}
      <ellipse cx="39" cy="43" rx="6" ry="2.8" fill="#FFFFFF" opacity="0.35" transform="rotate(-18 39 43)" />

      {/* Cracked white eggshell collar for Dino theme */}
      {earKind === 'dino-egg' && (
        <path
          d="M24 72 L32 67 L40 74 L50 67 L60 74 L68 67 L76 72 C73 84 62 88 50 88 C38 88 27 84 24 72 Z"
          fill="#FFFBEB"
          stroke="#166534"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      )}

      {/* Panda eye patches */}
      {earKind === 'panda' && !mystery && (
        <g>
          <ellipse cx="39" cy="56" rx="7" ry="8" fill="#1E293B" transform="rotate(-12 39 56)" />
          <ellipse cx="61" cy="56" rx="7" ry="8" fill="#1E293B" transform="rotate(12 61 56)" />
        </g>
      )}

      {/* 3. Eyes & Expression (Mystery vs 6 Expressive Variants) */}
      {mystery ? (
        <g>
          {/* Mystery ? Mask Visor */}
          <rect x="27" y="47" width="46" height="19" rx="9.5" fill="#1E293B" stroke="#FACC15" strokeWidth="2.4" />
          <text
            x="50"
            y="62"
            textAnchor="middle"
            fontSize="16"
            fontWeight="900"
            fill="#FACC15"
          >
            ?
          </text>
          <circle cx="50" cy="73" r="3" fill="#475569" />
        </g>
      ) : (
        <g>
          {/* Rosy cheeks */}
          <circle cx="31" cy="64" r="4" fill="#FDA4AF" opacity="0.85" />
          <circle cx="69" cy="64" r="4" fill="#FDA4AF" opacity="0.85" />

          {/* Eyes (if not covered by sunglasses/visor) */}
          {!hasGlasses && costume.expression === 'starry' && (
            <g>
              <circle cx="39" cy="56" r="5.8" fill="#1E293B" />
              <circle cx="61" cy="56" r="5.8" fill="#1E293B" />
              <polygon points="39,51.5 40.5,54.5 43.5,55.5 40.5,56.8 39,60 37.5,56.8 34.5,55.5 37.5,54.5" fill="#FDE047" />
              <polygon points="61,51.5 62.5,54.5 65.5,55.5 62.5,56.8 61,60 59.5,56.8 56.5,55.5 59.5,54.5" fill="#FDE047" />
            </g>
          )}
          {!hasGlasses && costume.expression === 'wink' && (
            <g>
              <circle cx="39" cy="56" r="5.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
              <circle cx="40" cy="56" r="2.6" fill="#1E293B" />
              <circle cx="38.5" cy="54.2" r="1.2" fill="#FFFFFF" />
              <path d="M55 56 Q61 50 67 56" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
          {!hasGlasses &&
            costume.expression !== 'starry' &&
            costume.expression !== 'wink' && (
              <g>
                <circle cx="39" cy="56" r="5.6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
                <circle cx="61" cy="56" r="5.6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
                <circle cx="40.2" cy="56" r="2.8" fill="#1E293B" />
                <circle cx="62.2" cy="56" r="2.8" fill="#1E293B" />
                <circle cx="38.6" cy="54.2" r="1.3" fill="#FFFFFF" />
                <circle cx="60.6" cy="54.2" r="1.3" fill="#FFFFFF" />
              </g>
            )}

          {/* Mouth variants */}
          {costume.expression === 'sing' && (
            <g>
              <ellipse cx="50" cy="70" rx="5.5" ry="6.2" fill="#1E1B4B" />
              <ellipse cx="50" cy="73" rx="3.2" ry="2.2" fill="#FB7185" />
            </g>
          )}
          {costume.expression === 'yum' && (
            <g>
              <path d="M40 67 Q50 75 60 67" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M49 71 C49 78 57 78 56 70 Z" fill="#FB7185" stroke="#1E293B" strokeWidth="1.8" />
            </g>
          )}
          {costume.expression === 'cool' && (
            <path d="M42 70 Q51 75 61 67" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          )}
          {costume.expression !== 'sing' &&
            costume.expression !== 'yum' &&
            costume.expression !== 'cool' && (
              <path
                d="M41 67 Q50 76 59 67 Z"
                fill="#FB7185"
                stroke="#1E293B"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            )}
        </g>
      )}

      {/* 4. 12 DISTINCT MEANING-LINKED COSTUMES (HAT / GLASSES / PROPS) */}
      {!mystery && costume.id === 'sport-sweat' && (
        <g>
          {/* Red-white athletic sweatband */}
          <path d="M25 44 Q50 37 75 44 L74 50 Q50 43 26 50 Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2.2" />
          <path d="M27 47 Q50 41 73 47" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          {/* Sparkling blue sweatdrop on cheek */}
          <path
            d="M78 46 C78 46 72 54 72 58 C72 61.5 74.7 64 78 64 C81.3 64 84 61.5 84 58 C84 54 78 46 78 46 Z"
            fill="#38BDF8"
            stroke="#0369A1"
            strokeWidth="2.2"
          />
          <circle cx="76" cy="56" r="1.5" fill="#FFFFFF" />
        </g>
      )}

      {!mystery && costume.id === 'surf-wave' && (
        <g>
          {/* Splashing ocean wave hair crest */}
          <path
            d="M32 34 C34 15 58 10 66 24 C61 21 55 24 57 30 C64 25 71 29 68 35 Z"
            fill="#38BDF8"
            stroke="#0369A1"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="38" cy="20" r="3" fill="#FFFFFF" />
          {/* Cool star surfer shades */}
          <polygon points="26,48 47,50 45,62 28,60" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="74,48 53,50 55,62 72,60" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="47" y1="53" x2="53" y2="53" stroke="#38BDF8" strokeWidth="2.5" />
          <line x1="31" y1="52" x2="38" y2="58" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="58" y1="52" x2="65" y2="58" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {!mystery && costume.id === 'sailor-cap' && (
        <g>
          {/* Crisp white captain sailor hat */}
          <path
            d="M24 35 C22 18 42 12 50 12 C58 12 78 18 76 35 Z"
            fill="#FFFFFF"
            stroke="#1E3A8A"
            strokeWidth="2.8"
          />
          <rect x="27" y="31" width="46" height="8" rx="3" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="2.4" />
          {/* Gold anchor emblem */}
          <circle cx="50" cy="23" r="5" fill="#FACC15" stroke="#92400E" strokeWidth="1.8" />
          <circle cx="50" cy="23" r="2" fill="#1E3A8A" />
        </g>
      )}

      {!mystery && costume.id === 'sun-shades' && (
        <g>
          {/* Golden sunbeam crown */}
          <polygon points="50,7 55,21 68,14 63,27 76,27 65,34 35,34 24,27 37,27 32,14 45,21" fill="#FACC15" stroke="#B45309" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Cool sunny gold shades */}
          <rect x="27" y="48" width="20" height="14" rx="5" fill="#1E293B" stroke="#FACC15" strokeWidth="2.5" />
          <rect x="53" y="48" width="20" height="14" rx="5" fill="#1E293B" stroke="#FACC15" strokeWidth="2.5" />
          <line x1="47" y1="54" x2="53" y2="54" stroke="#FACC15" strokeWidth="2.6" />
          <line x1="31" y1="51" x2="36" y2="58" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
          <line x1="57" y1="51" x2="62" y2="58" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {!mystery && costume.id === 'dj-mic' && (
        <g>
          {/* Pop-star visor headband + boom microphone */}
          <path d="M27 38 Q50 24 73 38" fill="none" stroke="#DB2777" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M74 58 Q74 72 58 72" fill="none" stroke="#1E1B4B" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="56" cy="72" rx="5" ry="3.5" fill="#F472B6" stroke="#1E1B4B" strokeWidth="2" />
          {/* Floating music note */}
          <text x="77" y="29" fontSize="18" fontWeight="900" fill="#EC4899">♪</text>
        </g>
      )}

      {!mystery && costume.id === 'lightning-visor' && (
        <g>
          {/* Glowing electric lightning bolt crest */}
          <polygon
            points="54,6 40,24 50,24 44,37 62,19 52,19"
            fill="#FDE047"
            stroke="#A16207"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Neon cyber visor */}
          <rect x="26" y="47" width="48" height="15" rx="7.5" fill="#0F172A" stroke="#22D3EE" strokeWidth="2.6" />
          <line x1="33" y1="54.5" x2="67" y2="54.5" stroke="#22D3EE" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {!mystery && costume.id === 'chef-hat' && (
        <g>
          {/* Big puffy white chef toque hat */}
          <circle cx="37" cy="23" r="10" fill="#FFFFFF" stroke="#9A3412" strokeWidth="2.4" />
          <circle cx="50" cy="18" r="11.5" fill="#FFFFFF" stroke="#9A3412" strokeWidth="2.4" />
          <circle cx="63" cy="23" r="10" fill="#FFFFFF" stroke="#9A3412" strokeWidth="2.4" />
          <rect x="31" y="25" width="38" height="13" rx="4" fill="#FFFFFF" stroke="#9A3412" strokeWidth="2.4" />
          <line x1="33" y1="33" x2="67" y2="33" stroke="#EF4444" strokeWidth="2.6" />
        </g>
      )}

      {!mystery && costume.id === 'flower-sprout' && (
        <g>
          {/* Sprouting green leaves + blooming daisy on head */}
          <path d="M50 33 L50 19" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M50 28 Q34 21 31 29 Q39 35 50 28 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.2" />
          <path d="M50 28 Q66 21 69 29 Q61 35 50 28 Z" fill="#86EFAC" stroke="#15803D" strokeWidth="2.2" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle
              key={deg}
              cx="50"
              cy="12"
              r="5"
              fill="#F472B6"
              stroke="#9D174D"
              strokeWidth="1.6"
              transform={`rotate(${deg} 50 18)`}
            />
          ))}
          <circle cx="50" cy="18" r="4.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.6" />
        </g>
      )}

      {!mystery && costume.id === 'snorkel-bubble' && (
        <g>
          {/* Diving goggles */}
          <rect x="26" y="47" width="48" height="17" rx="8.5" fill="#CFFAFE" stroke="#0891B2" strokeWidth="3" />
          <circle cx="39" cy="55.5" r="4.5" fill="#1E293B" />
          <circle cx="61" cy="55.5" r="4.5" fill="#1E293B" />
          <circle cx="37.5" cy="54" r="1.6" fill="#FFFFFF" />
          <circle cx="59.5" cy="54" r="1.6" fill="#FFFFFF" />
          {/* Yellow snorkel tube + rising bubbles */}
          <path d="M74 58 L83 58 L83 24" fill="none" stroke="#FACC15" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M74 58 L83 58 L83 24" fill="none" stroke="#0E7490" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="83" cy="15" r="4.5" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.8" />
          <circle cx="74" cy="11" r="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
        </g>
      )}

      {!mystery && costume.id === 'rainbow-beret' && (
        <g>
          {/* Slanted purple-rainbow artist beret */}
          <path
            d="M23 36 C24 18 55 12 75 26 C80 31 76 38 69 37 L27 38 Z"
            fill="#A855F7"
            stroke="#581C87"
            strokeWidth="2.6"
          />
          <path d="M31 28 Q50 20 67 28" fill="none" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
          <path d="M35 33 Q52 27 66 33" fill="none" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="50" cy="14" r="4" fill="#EC4899" stroke="#581C87" strokeWidth="2" />
        </g>
      )}

      {!mystery && costume.id === 'castle-crown' && (
        <g>
          {/* Golden royal castle crown with gems */}
          <path
            d="M27 36 L25 14 L39 24 L50 10 L61 24 L75 14 L73 36 Z"
            fill="#FACC15"
            stroke="#92400E"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="27" r="3.5" fill="#EF4444" />
          <circle cx="37" cy="29" r="2.6" fill="#0EA5E9" />
          <circle cx="63" cy="29" r="2.6" fill="#10B981" />
        </g>
      )}

      {!mystery && costume.id === 'magic-wizard' && (
        <g>
          {/* Pointy starry wizard hat */}
          <ellipse cx="50" cy="36" rx="31" ry="6.5" fill="#6D28D9" stroke="#2E1065" strokeWidth="2.6" />
          <path
            d="M28 35 L52 6 L72 35 Z"
            fill="#7C3AED"
            stroke="#2E1065"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M33 31 L67 31" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="50,17 51.5,21 55.5,21.5 52.5,24 53.5,28 50,26 46.5,28 47.5,24 44.5,21.5 48.5,21" fill="#FDE047" />
        </g>
      )}
    </g>
  );
};

export const SwappingCostumeHeadSvg: React.FC<
  SwappingCostumeHeadProps & { size?: number }
> = ({ size = 56, ...props }) => (
  <svg width={size} height={Math.round(size * 0.94)} viewBox="0 0 100 94" aria-hidden="true">
    <SwappingCostumeHeadGroup {...props} />
  </svg>
);

