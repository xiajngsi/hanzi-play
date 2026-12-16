import React, { useMemo } from 'react';
import type {
  CheckInPosterPack,
  CheckInPosterTheme,
} from '../types/literacy';
import { RADICALS_FEATURED_ORDER } from '../data/radicals80';
import { DAILY_800_CHARACTERS, DAILY_800_GROUPS } from '../data/characters300';
import {
  buildCheckInDailyPosters,
  buildCheckInRadicalPosters,
  type ChapterEmblemType,
} from '../utils/checkInPosterEngine';

interface CheckInPosterSheetsProps {
  pack: CheckInPosterPack;
  theme: CheckInPosterTheme;
  showPinyin: boolean;
  syncProgress: boolean;
  recognizedChars: Set<string>;
  masteredRadicals: Set<number>;
}

interface ChapterTailwindClasses {
  pageBorder: string;
  headerBg: string;
  headerBorder: string;
  titleText: string;
  rowBadge: string;
  pinyinText: string;
  stampBg: string;
  stampBorder: string;
  starAccent: string;
}

const CHAPTER_CLASSES: Record<number, ChapterTailwindClasses> = {
  1: {
    pageBorder: 'border-sky-700',
    headerBg: 'bg-sky-50',
    headerBorder: 'border-sky-200',
    titleText: 'text-sky-800',
    rowBadge: 'bg-sky-100 text-sky-800',
    pinyinText: 'text-sky-700',
    stampBg: 'bg-rose-50',
    stampBorder: 'border-rose-300',
    starAccent: 'text-sky-600',
  },
  2: {
    pageBorder: 'border-emerald-700',
    headerBg: 'bg-emerald-50',
    headerBorder: 'border-emerald-200',
    titleText: 'text-emerald-800',
    rowBadge: 'bg-emerald-100 text-emerald-800',
    pinyinText: 'text-emerald-700',
    stampBg: 'bg-rose-50',
    stampBorder: 'border-rose-300',
    starAccent: 'text-emerald-600',
  },
  3: {
    pageBorder: 'border-amber-700',
    headerBg: 'bg-amber-50',
    headerBorder: 'border-amber-200',
    titleText: 'text-amber-800',
    rowBadge: 'bg-amber-100 text-amber-800',
    pinyinText: 'text-amber-700',
    stampBg: 'bg-rose-50',
    stampBorder: 'border-rose-300',
    starAccent: 'text-amber-600',
  },
  4: {
    pageBorder: 'border-orange-700',
    headerBg: 'bg-orange-50',
    headerBorder: 'border-orange-200',
    titleText: 'text-orange-800',
    rowBadge: 'bg-orange-100 text-orange-800',
    pinyinText: 'text-orange-700',
    stampBg: 'bg-rose-50',
    stampBorder: 'border-rose-300',
    starAccent: 'text-orange-600',
  },
  5: {
    pageBorder: 'border-green-700',
    headerBg: 'bg-green-50',
    headerBorder: 'border-green-200',
    titleText: 'text-green-800',
    rowBadge: 'bg-green-100 text-green-800',
    pinyinText: 'text-green-700',
    stampBg: 'bg-rose-50',
    stampBorder: 'border-rose-300',
    starAccent: 'text-green-600',
  },
  6: {
    pageBorder: 'border-rose-700',
    headerBg: 'bg-rose-50',
    headerBorder: 'border-rose-200',
    titleText: 'text-rose-800',
    rowBadge: 'bg-rose-100 text-rose-800',
    pinyinText: 'text-rose-700',
    stampBg: 'bg-amber-50',
    stampBorder: 'border-amber-300',
    starAccent: 'text-rose-600',
  },
  7: {
    pageBorder: 'border-indigo-700',
    headerBg: 'bg-indigo-50',
    headerBorder: 'border-indigo-200',
    titleText: 'text-indigo-800',
    rowBadge: 'bg-indigo-100 text-indigo-800',
    pinyinText: 'text-indigo-700',
    stampBg: 'bg-rose-50',
    stampBorder: 'border-rose-300',
    starAccent: 'text-indigo-600',
  },
  8: {
    pageBorder: 'border-teal-700',
    headerBg: 'bg-teal-50',
    headerBorder: 'border-teal-200',
    titleText: 'text-teal-800',
    rowBadge: 'bg-teal-100 text-teal-800',
    pinyinText: 'text-teal-700',
    stampBg: 'bg-rose-50',
    stampBorder: 'border-rose-300',
    starAccent: 'text-teal-600',
  },
};

const RADICAL_PART_CLASSES = [
  {
    pageBorder: 'border-teal-700',
    headerBg: 'bg-teal-50',
    headerBorder: 'border-teal-200',
    titleText: 'text-teal-800',
  },
  {
    pageBorder: 'border-orange-700',
    headerBg: 'bg-orange-50',
    headerBorder: 'border-orange-200',
    titleText: 'text-orange-800',
  },
];

/**
 * Handcrafted crisp inline SVG emblems for each storybook check-in poster.
 * Renders cleanly at 600 DPI in both Storybook Color and Coloring Line-Art modes.
 */
const ChapterEmblemSvg: React.FC<{
  type: ChapterEmblemType | 'treasure';
  accent: string;
  isColoring: boolean;
  size?: number;
}> = ({ type, accent, isColoring, size = 52 }) => {
  const stroke = isColoring ? '#334155' : accent;
  const fillSoft = isColoring ? '#FFFFFF' : '#FFFBEB';
  const fillWarm = isColoring ? '#FFFFFF' : '#FDE68A';
  const fillAccent = isColoring ? '#FFFFFF' : '#CCFBF1';
  const fillCoral = isColoring ? '#FFFFFF' : '#FECDD3';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx="32"
        cy="32"
        r="29"
        fill="#FFFFFF"
        stroke={stroke}
        strokeWidth="2.2"
        strokeDasharray={isColoring ? '4 3' : undefined}
      />
      {type === 'treasure' && (
        <>
          <rect
            x="16"
            y="26"
            width="32"
            height="20"
            rx="4"
            fill={fillWarm}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <path d="M16 32H48M27 26V46M37 26V46" stroke={stroke} strokeWidth="1.8" />
          <path
            d="M20 26C20 20 25 16 32 16C39 16 44 20 44 26"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <circle cx="32" cy="35" r="3.2" fill={fillCoral} stroke={stroke} strokeWidth="1.8" />
          <path
            d="M32 10V13M46 14L44 16M18 14L20 16"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {type === 'sun' && (
        <>
          <circle cx="32" cy="30" r="10" fill={fillWarm} stroke={stroke} strokeWidth="2.2" />
          <path
            d="M32 13V17M32 43V47M15 30H19M45 30H49M20 18L23 21M41 39L44 42M44 18L41 21M23 39L20 42"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M18 46C18 42.5 21 40 24.5 40C25.5 37.5 28 36 31 36C34.5 36 37 38.5 37.5 41.5C40 41.5 42 43.5 42 46H18Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      )}
      {type === 'mountain' && (
        <>
          <circle cx="44" cy="20" r="5" fill={fillWarm} stroke={stroke} strokeWidth="2" />
          <path
            d="M12 46L26 22L36 38L42 29L52 46H12Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M22 29L26 32L30 29" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M16 50C22 48 28 52 34 50C40 48 44 51 48 49"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {type === 'family' && (
        <>
          <circle cx="32" cy="28" r="12" fill={fillWarm} stroke={stroke} strokeWidth="2.2" />
          <circle cx="28" cy="27" r="1.5" fill={stroke} />
          <circle cx="36" cy="27" r="1.5" fill={stroke} />
          <path
            d="M27.5 32.5C29 34.8 35 34.8 36.5 32.5"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="24" cy="30.5" r="2" fill={fillCoral} />
          <circle cx="40" cy="30.5" r="2" fill={fillCoral} />
          <path
            d="M21 47C23 42 27 40 32 40C37 40 41 42 43 47"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
      {type === 'rocket' && (
        <>
          <path
            d="M32 14C39 20 41 30 39 40H25C23 30 25 20 32 14Z"
            fill={fillSoft}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="28" r="4" fill={fillAccent} stroke={stroke} strokeWidth="2" />
          <path
            d="M25 35L18 42L25 41M39 35L46 42L39 41"
            fill={fillCoral}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M28 43L32 50L36 43"
            fill={fillWarm}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      )}
      {type === 'sprout' && (
        <>
          <path d="M32 48V28" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M32 33C23 33 17 27 18 19C26 19 32 24 32 33Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M32 29C41 29 47 23 46 15C38 15 32 20 32 29Z"
            fill={fillWarm}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M20 48H44" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {type === 'house' && (
        <>
          <path
            d="M15 31L32 16L49 31"
            fill={fillCoral}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="20"
            y="30"
            width="24"
            height="18"
            rx="2"
            fill={fillSoft}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <rect
            x="28"
            y="37"
            width="8"
            height="11"
            rx="1.5"
            fill={fillWarm}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <circle cx="32" cy="25" r="2.5" fill={fillAccent} stroke={stroke} strokeWidth="1.6" />
        </>
      )}
      {type === 'book' && (
        <>
          <path
            d="M16 21C22 19 28 20 32 23C36 20 42 19 48 21V44C42 42 36 43 32 46C28 43 22 42 16 44V21Z"
            fill={fillSoft}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M32 23V46" stroke={stroke} strokeWidth="2" />
          <path
            d="M20 28H27M20 34H27M37 28H44M37 34H44"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
      {type === 'crown' && (
        <>
          <path
            d="M16 43L19 23L27 32L32 19L37 32L45 23L48 43H16Z"
            fill={fillWarm}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="21" r="2.2" fill={fillCoral} stroke={stroke} strokeWidth="1.6" />
          <circle cx="32" cy="17" r="2.5" fill={fillCoral} stroke={stroke} strokeWidth="1.6" />
          <circle cx="45" cy="21" r="2.2" fill={fillCoral} stroke={stroke} strokeWidth="1.6" />
          <path d="M18 47H46" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

export const CheckInPosterSheets: React.FC<CheckInPosterSheetsProps> = ({
  pack,
  theme,
  showPinyin,
  syncProgress,
  recognizedChars,
  masteredRadicals,
}) => {
  const isColoring = theme === 'coloring-line';

  const radicalPosters = useMemo(
    () => buildCheckInRadicalPosters(RADICALS_FEATURED_ORDER, masteredRadicals),
    [masteredRadicals]
  );

  const dailyPosters = useMemo(
    () => buildCheckInDailyPosters(DAILY_800_CHARACTERS, DAILY_800_GROUPS, recognizedChars),
    [recognizedChars]
  );

  const showRadicals = pack === 'all' || pack === 'radicals-80';
  const showDaily = pack === 'all' || pack === 'daily-800';
  const showCertificate = pack === 'all' || pack === 'certificate';

  const totalRecognized800 = useMemo(
    () => DAILY_800_CHARACTERS.filter((c) => recognizedChars.has(c.char)).length,
    [recognizedChars]
  );

  return (
    <>
      {/* PART A: 80 Radicals Treasure Check-In Wall Posters (2 A4 Pages, 40 per page, 5x8 grid) */}
      {showRadicals &&
        radicalPosters.map((poster) => {
          const partCls = RADICAL_PART_CLASSES[poster.partIndex - 1] ?? RADICAL_PART_CLASSES[0];

          return (
            <section
              key={`radical-checkin-${poster.partIndex}`}
              data-testid={`checkin-radical-page-${poster.partIndex}`}
              className={`print-page rounded-2xl border-2 bg-white p-5 shadow-sm ${
                isColoring ? 'border-slate-700' : partCls.pageBorder
              }`}
            >
              {/* Storybook Poster Header */}
              <div
                className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 mb-3.5 ${
                  isColoring
                    ? 'bg-white border-slate-500'
                    : `${partCls.headerBg} ${partCls.headerBorder}`
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChapterEmblemSvg
                    type="treasure"
                    accent={poster.accent}
                    isColoring={isColoring}
                    size={52}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2
                        className={`text-lg font-bold tracking-tight ${
                          isColoring ? 'text-slate-900' : partCls.titleText
                        }`}
                      >
                        {poster.partTitle}
                      </h2>
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        {poster.rangeLabel} · 字趣启蒙
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                      {poster.subtitle}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right space-y-1 text-[11px] text-slate-700">
                  <div>姓名：____________</div>
                  <div className="tabular-nums">
                    已点亮：
                    <strong className={isColoring ? 'text-slate-900' : 'text-[#C62828]'}>
                      {syncProgress ? poster.masteredCount : '____'}
                    </strong>{' '}
                    / {poster.totalCount}
                  </div>
                </div>
              </div>

              {/* 5 Columns × 8 Rows Radical Treasure Grid */}
              <div className="grid grid-cols-5 gap-2">
                {poster.radicals.map((rad, idx) => {
                  const displayNo = (poster.partIndex - 1) * 40 + idx + 1;
                  const stamped = syncProgress && masteredRadicals.has(rad.id);
                  const samplePair = rad.examples
                    .slice(0, 2)
                    .map((e) => e.char)
                    .join(' · ');

                  return (
                    <div
                      key={rad.id}
                      className={`avoid-break relative rounded-xl border px-2 py-2 flex flex-col justify-between min-h-[104px] ${
                        stamped
                          ? isColoring
                            ? 'border-slate-900 bg-slate-100'
                            : 'border-red-300 bg-rose-50/70'
                          : isColoring
                            ? 'border-slate-500 bg-white'
                            : 'border-slate-300 bg-white'
                      }`}
                    >
                      {/* Top Strip: Serial & Star Check Circle */}
                      <div className="flex items-center justify-between text-[10px] leading-none">
                        <span className="font-semibold text-slate-400 tabular-nums">
                          {String(displayNo).padStart(2, '0')}
                        </span>
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[10px] leading-none ${
                            stamped
                              ? isColoring
                                ? 'border-slate-900 bg-slate-200 text-slate-900'
                                : 'border-red-600 bg-red-100 text-red-600'
                              : 'border-slate-300 bg-white text-slate-400'
                          }`}
                          aria-label={stamped ? '已掌握' : '待打卡'}
                        >
                          {stamped ? '★' : '☆'}
                        </span>
                      </div>

                      {/* Center: Large Crisp Radical Glyph + Name */}
                      <div className="my-1 flex items-center justify-center gap-1.5">
                        <span
                          className={`font-kai text-[28px] font-bold leading-none ${
                            isColoring ? 'text-slate-900' : 'text-[#C62828]'
                          }`}
                        >
                          {rad.symbol}
                        </span>
                        <div className="text-left min-w-0">
                          <div className="text-[11px] font-bold text-slate-900 leading-tight truncate">
                            {rad.name}
                          </div>
                          <div className="text-[9px] text-slate-500 leading-tight truncate">
                            {rad.meaningTag}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Example Chars + Stroke Count */}
                      <div className="flex items-center justify-between border-t border-dashed border-slate-200 pt-1 text-[9.5px] text-slate-600">
                        <span className="font-kai tracking-wider">{samplePair}</span>
                        <span className="text-slate-400 tabular-nums">{rad.strokes}画</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer Check-In & Parent Reward Strip */}
              <div className="mt-3.5 pt-2.5 border-t border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <span>
                  {isColoring
                    ? '涂色玩法：每认识 1 个偏旁，把方框涂成喜欢的颜色并点亮右上角小星星！'
                    : '贴纸玩法：每认识 1 个偏旁，在右上角小圆圈贴一枚小红花或画一颗五角星！'}
                </span>
                <span className="font-medium text-slate-700">
                  家长奖章 / 签名：________________
                </span>
              </div>
            </section>
          );
        })}

      {/* PART B: 800 Characters 8-Island Adventure Check-In Posters (8 A4 Pages, 100 chars per page) */}
      {showDaily &&
        dailyPosters.map((poster) => {
          const { chapter } = poster;
          const cls = CHAPTER_CLASSES[chapter.index] ?? CHAPTER_CLASSES[1];

          return (
            <section
              key={`daily-checkin-${chapter.index}`}
              data-testid={`checkin-daily-page-${chapter.index}`}
              className={`print-page rounded-2xl border-2 bg-white p-5 shadow-sm ${
                isColoring ? 'border-slate-700' : cls.pageBorder
              }`}
            >
              {/* Illustrated Island Header */}
              <div
                className={`rounded-xl border px-4 py-2.5 flex items-center justify-between gap-3 mb-3 ${
                  isColoring
                    ? 'bg-white border-slate-500'
                    : `${cls.headerBg} ${cls.headerBorder}`
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChapterEmblemSvg
                    type={chapter.emblem}
                    accent={chapter.accent}
                    isColoring={isColoring}
                    size={50}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2
                        className={`text-lg font-bold tracking-tight ${
                          isColoring ? 'text-slate-900' : cls.titleText
                        }`}
                      >
                        {chapter.islandTitle}
                      </h2>
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        高频字 {poster.rangeLabel} · 幼升小800字打卡册
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                      {chapter.motto}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right space-y-1 text-[11px] text-slate-700">
                  <div>小勇士：__________ · 日期：____/____</div>
                  <div className="flex items-center justify-end gap-1 text-[10px] text-slate-500 tabular-nums">
                    <span>每满1行亮1星</span>
                    <span
                      className={`tracking-widest ${
                        isColoring ? 'text-slate-600' : cls.starAccent
                      }`}
                    >
                      ☆☆☆☆☆☆☆☆☆☆
                    </span>
                  </div>
                </div>
              </div>

              {/* 10 Rows × 10 Characters Adventure Grid + Row Star Column */}
              <div className="space-y-1.5">
                {poster.rows.map((rowChars, rowIdx) => {
                  const rowAllStamped =
                    syncProgress &&
                    rowChars.length > 0 &&
                    rowChars.every((c) => recognizedChars.has(c.char));

                  return (
                    <div
                      key={rowIdx}
                      className="avoid-break grid grid-cols-[22px_repeat(10,minmax(0,1fr))_22px] items-stretch gap-1.5"
                    >
                      {/* Row Index Badge */}
                      <div
                        className={`flex items-center justify-center rounded-md text-[10px] font-bold tabular-nums ${
                          isColoring
                            ? 'bg-slate-50 text-slate-700 border border-slate-300'
                            : cls.rowBadge
                        }`}
                      >
                        {String(rowIdx + 1).padStart(2, '0')}
                      </div>

                      {/* 10 Character Check-In Cells */}
                      {rowChars.map((item) => {
                        const stamped = syncProgress && recognizedChars.has(item.char);
                        return (
                          <div
                            key={item.id}
                            className={`relative rounded-lg border px-1 py-1.5 flex flex-col items-center justify-center min-h-[76px] text-center ${
                              stamped
                                ? isColoring
                                  ? 'border-slate-900 bg-slate-100'
                                  : `${cls.stampBorder} ${cls.stampBg}`
                                : isColoring
                                  ? 'border-slate-500 bg-white'
                                  : 'border-slate-300 bg-white'
                            }`}
                          >
                            {/* Top-left mini rank + top-right star stamp */}
                            <span className="absolute top-0.5 left-1 text-[8px] font-medium text-slate-400 tabular-nums leading-none">
                              {item.rank}
                            </span>
                            <span
                              className={`absolute top-0.5 right-1 text-[9.5px] leading-none ${
                                stamped
                                  ? isColoring
                                    ? 'text-slate-900'
                                    : 'text-red-600'
                                  : 'text-slate-300'
                              }`}
                              aria-hidden="true"
                            >
                              {stamped ? '★' : '○'}
                            </span>

                            {/* Optional Pinyin */}
                            {showPinyin && (
                              <span
                                className={`text-[9.5px] font-medium leading-none mt-2 mb-0.5 truncate max-w-full ${
                                  isColoring ? 'text-slate-600' : cls.pinyinText
                                }`}
                              >
                                {item.pinyin}
                              </span>
                            )}

                            {/* Main Large KaiTi Character */}
                            <span
                              className={`font-kai font-bold text-slate-900 leading-none ${
                                showPinyin ? 'text-[24px]' : 'text-[27px] mt-1.5'
                              }`}
                            >
                              {item.char}
                            </span>
                          </div>
                        );
                      })}

                      {/* Row Milestone Star */}
                      <div
                        className={`flex items-center justify-center rounded-md border text-sm leading-none ${
                          rowAllStamped
                            ? isColoring
                              ? 'border-slate-900 bg-slate-200 text-slate-900'
                              : 'border-amber-500 bg-amber-100 text-amber-600'
                            : 'border-slate-300 bg-white text-slate-300'
                        }`}
                        title={`第 ${rowIdx + 1} 行打卡星`}
                      >
                        {rowAllStamped ? '★' : '☆'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer Milestone & Reward Strip */}
              <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
                <span className="tabular-nums">
                  本关战绩：已打卡{' '}
                  <strong className={isColoring ? 'text-slate-900' : cls.titleText}>
                    {syncProgress ? poster.recognizedCount : '____'}
                  </strong>{' '}
                  / {poster.totalCount} 字
                </span>
                <span>通关小奖励：__________________________</span>
                <span>家长盖章 / 签名：____________</span>
              </div>
            </section>
          );
        })}

      {/* PART C: Graduation Honor Certificate (1 A4 Page) */}
      {showCertificate && (
        <section
          data-testid="checkin-certificate-page"
          className={`print-page rounded-2xl border-[3px] bg-white p-6 shadow-sm min-h-[1040px] flex flex-col justify-between ${
            isColoring ? 'border-slate-700' : 'border-amber-600'
          }`}
        >
          <div
            className={`flex-1 rounded-xl border-2 border-dashed p-8 flex flex-col items-center justify-between text-center ${
              isColoring
                ? 'border-slate-500 bg-white'
                : 'border-amber-400 bg-[#FFFDF7]'
            }`}
          >
            {/* Top Ribbon & Laurel Medal */}
            <div className="space-y-3">
              <div className="flex justify-center">
                <svg
                  width="96"
                  height="96"
                  viewBox="0 0 96 96"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="48"
                    cy="44"
                    r="34"
                    fill={isColoring ? '#FFFFFF' : '#FEF3C7'}
                    stroke={isColoring ? '#334155' : '#D97706'}
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="48"
                    cy="44"
                    r="26"
                    fill={isColoring ? '#FFFFFF' : '#FFFBEB'}
                    stroke={isColoring ? '#475569' : '#F59E0B'}
                    strokeWidth="1.8"
                    strokeDasharray="4 3"
                  />
                  <path
                    d="M34 49L37 33L44 40L48 29L52 40L59 33L62 49H34Z"
                    fill={isColoring ? '#FFFFFF' : '#FBBF24'}
                    stroke={isColoring ? '#334155' : '#B45309'}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M36 74L32 90L42 84L46 90L48 76M60 74L64 90L54 84L50 90L48 76"
                    fill={isColoring ? '#FFFFFF' : '#FCA5A5'}
                    stroke={isColoring ? '#334155' : '#B91C1C'}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p
                className={`text-sm font-bold tracking-[0.28em] ${
                  isColoring ? 'text-slate-600' : 'text-[#157A6E]'
                }`}
              >
                字趣启蒙 · 幼升小自主阅读成长计划
              </p>
              <h1
                className={`font-kai text-5xl font-bold tracking-[0.2em] ${
                  isColoring ? 'text-slate-900' : 'text-amber-700'
                }`}
              >
                荣 誉 奖 状
              </h1>
            </div>

            {/* Personalized Award Body */}
            <div className="max-w-xl space-y-5 my-6">
              <p className="text-xl font-bold text-slate-900">
                亲爱的 <span className="inline-block border-b-2 border-slate-500 px-10">&nbsp;</span> 小朋友：
              </p>
              <p className="text-base leading-8 text-slate-700">
                你在幼升小识字闯关之旅中认真专注、坚持每天打卡，成功挑战{' '}
                <strong className={isColoring ? 'text-slate-900' : 'text-[#C62828]'}>
                  80 个常用偏旁
                </strong>{' '}
                与{' '}
                <strong className={isColoring ? 'text-slate-900' : 'text-[#157A6E]'}>
                  800 个高频汉字
                </strong>
                ，正式晋级为「识字小博士」！特颁此状，愿你在绘本与书海里自由翱翔！
              </p>

              {/* 8 Island Stamp Medals + 80 Radicals Medal */}
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-500 mb-3">
                  通关印章收集区（每完成 1 关即可盖章或贴上小红花）
                </p>
                <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
                  {dailyPosters.map((dp) => {
                    const cls = CHAPTER_CLASSES[dp.chapter.index] ?? CHAPTER_CLASSES[1];
                    const completed = syncProgress && dp.recognizedCount >= dp.totalCount;
                    return (
                      <div
                        key={dp.chapter.index}
                        className={`rounded-xl border border-dashed px-2.5 py-2 flex items-center justify-between text-left ${
                          completed
                            ? isColoring
                              ? 'border-slate-900 bg-slate-100'
                              : `${cls.pageBorder} ${cls.headerBg}`
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-800 truncate">
                            第{dp.chapter.index}关 · {dp.chapter.theme}
                          </div>
                          <div className="text-[10px] text-slate-500 tabular-nums">
                            {syncProgress ? `${dp.recognizedCount}/100 字` : '0/100 字'}
                          </div>
                        </div>
                        <span
                          className={`text-base leading-none shrink-0 ${
                            completed
                              ? isColoring
                                ? 'text-slate-900'
                                : 'text-amber-600'
                              : 'text-slate-300'
                          }`}
                        >
                          {completed ? '★' : '☆'}
                        </span>
                      </div>
                    );
                  })}

                  {/* 9th Slot: 80 Radicals Medal */}
                  <div
                    className={`rounded-xl border border-dashed px-2.5 py-2 flex items-center justify-between text-left ${
                      syncProgress && masteredRadicals.size >= 80
                        ? isColoring
                          ? 'border-slate-900 bg-slate-100'
                          : 'border-red-500 bg-rose-50'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-800 truncate">
                        80 偏旁大满贯
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        {syncProgress ? `${masteredRadicals.size}/80 偏旁` : '0/80 偏旁'}
                      </div>
                    </div>
                    <span
                      className={`text-base leading-none shrink-0 ${
                        syncProgress && masteredRadicals.size >= 80
                          ? isColoring
                            ? 'text-slate-900'
                            : 'text-[#C62828]'
                          : 'text-slate-300'
                      }`}
                    >
                      {syncProgress && masteredRadicals.size >= 80 ? '★' : '☆'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Signature & Progress Summary */}
            <div className="w-full max-w-lg space-y-4 pt-4">
              {syncProgress && (
                <p className="text-xs text-slate-500 tabular-nums">
                  当前学习足迹：已掌握 {masteredRadicals.size}/80 个偏旁 · 已认识{' '}
                  {totalRecognized800}/800 个高频字
                </p>
              )}
              <div className="grid grid-cols-2 gap-8 text-sm text-slate-700 pt-2">
                <div className="border-b border-slate-400 pb-1.5 text-left">
                  特邀颁奖人（爸爸/妈妈）：
                </div>
                <div className="border-b border-slate-400 pb-1.5 text-left">
                  颁奖日期：____ 年 __ 月 __ 日
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
};
