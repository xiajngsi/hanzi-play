import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Hand,
  Layers,
  RotateCcw,
  RotateCw,
  Scissors,
  Volume2,
} from 'lucide-react';
import type { RadicalItem } from '../types/literacy';
import {
  getRadicalCraftStructure,
  RADICAL_CRAFT_META,
  type CraftComboEntry,
  type CraftComponentRole,
  type EpsonMaterialProfile,
  type PullStripRefillRow,
  type StemWheelData,
} from '../utils/radicalCraftEngine';
import {
  resolveCraftVisualTheme,
  type CraftToyThemeId,
} from '../utils/craftThemeEngine';
import { playCraftToySound } from '../utils/craftSoundFx';
import { RadicalVectorArt } from './RadicalVectorArt';
import { makeIllustrationKey } from '../services/illustrationStore';

/**
 * Shared Epson L4266 top material + physical component banner printed clearly on EVERY A4 sheet.
 */
export const EpsonPageMaterialBanner: React.FC<{
  material: EpsonMaterialProfile;
  componentCode: string;
  componentName: string;
  dimensionSpec: string;
  pageTitle: string;
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({
  material,
  componentCode,
  componentName,
  dimensionSpec,
  pageTitle,
  pageIndex,
  totalPages,
  batchLabel,
}) => {
  return (
    <div
      className={`rounded-lg border ${material.borderClass} ${material.bgClass} px-3.5 py-2 flex items-center justify-between gap-3 shrink-0`}
      data-testid="epson-page-material-banner"
    >
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2 flex-wrap text-[11px]">
          <span
            className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0"
            style={{ backgroundColor: material.accentHex }}
          >
            Epson L4266 · {material.shortName}
          </span>
          <span className="inline-flex items-center rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-800 shrink-0">
            {componentCode} · {componentName}
          </span>
          <span className={`font-bold ${material.textClass} truncate`}>{pageTitle}</span>
          {batchLabel && (
            <span className="text-[10px] text-slate-500 font-medium">({batchLabel})</span>
          )}
        </div>
        <div className="text-[9.5px] text-slate-600 font-medium">
          1:1 配合尺寸：{dimensionSpec}
        </div>
      </div>

      <div className="text-[10px] text-slate-700 shrink-0 text-right leading-tight">
        <div className="font-semibold">
          {material.driverPaperType} · 第 {pageIndex}/{totalPages} 页
        </div>
        <div className="text-[9px] text-slate-500">{material.duplexAdvice}</div>
      </div>
    </div>
  );
};



/**
 * Shared Assembly vs Exploded-Components Switcher bar shown inside EVERY interactive toy preview
 */
const PreviewViewModeBar: React.FC<{
  viewMode: 'assembled' | 'exploded';
  onChange: (next: 'assembled' | 'exploded') => void;
  partALabel: string;
  partBLabel: string;
  interactionHint: string;
}> = ({ viewMode, onChange, partALabel, partBLabel, interactionHint }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
    <div
      role="tablist"
      aria-label="预览模式切换"
      className="inline-flex items-center p-1 rounded-lg bg-slate-100"
    >
      <button
        type="button"
        role="tab"
        aria-selected={viewMode === 'assembled'}
        data-testid="preview-mode-assembled"
        onClick={() => onChange('assembled')}
        className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
          viewMode === 'assembled'
            ? 'bg-white text-[#157A6E] shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <Hand className="h-3.5 w-3.5" />
        <span>组装试玩</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={viewMode === 'exploded'}
        data-testid="preview-mode-exploded"
        onClick={() => onChange('exploded')}
        className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
          viewMode === 'exploded'
            ? 'bg-white text-[#C2410C] shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span>拆件看 2 个打印零件</span>
      </button>
    </div>

    <span className="text-[11px] font-medium text-slate-500">
      {viewMode === 'assembled' ? interactionHint : `拆分打印：${partALabel} + ${partBLabel}`}
    </span>
  </div>
);

/**
 * Exact 50mm millimeter verification ruler printed on A4 sheets so parents can check 100% actual size.
 */
const MillimeterCalibrationRuler: React.FC = () => (
  <div className="flex items-center gap-3 text-[9.5px] text-slate-600">
    <span className="font-semibold text-slate-700 shrink-0">1:1 实寸校验尺（实测应为 50mm）：</span>
    <svg viewBox="0 0 54 11" style={{ width: '54mm', height: '11mm' }} aria-label="50毫米实寸校验尺">
      <line x1="2" y1="6" x2="52" y2="6" stroke="#334155" strokeWidth="0.4" />
      {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map((mm) => (
        <g key={mm}>
          <line
            x1={2 + mm}
            y1={mm % 10 === 0 ? 1.5 : 3.5}
            x2={2 + mm}
            y2="6"
            stroke="#334155"
            strokeWidth={mm % 10 === 0 ? '0.45' : '0.3'}
          />
          {mm % 10 === 0 && (
            <text
              x={2 + mm}
              y="10"
              textAnchor="middle"
              fontSize="2.8"
              fontWeight="600"
              fill="#475569"
            >
              {mm}
            </text>
          )}
        </g>
      ))}
    </svg>
  </div>
);

/* ============================================================================
 * 1) 偏旁识字抽拉卡 — REFINED MONTESSORI PAPER-CRAFT CUTOUT CARD + DRAGGABLE STRIP
 * ============================================================================ */

export const PullStripInteractivePreview: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  themeId?: CraftToyThemeId;
  soundEnabled?: boolean;
  customImages?: Record<string, string>;
  onSpeakText: (text: string) => void;
}> = ({
  radical,
  entries,
  themeId = 'auto-animal',
  soundEnabled = true,
  customImages = {},
  onSpeakText,
}) => {
  const stripItems = entries.slice(0, 6);
  const count = Math.max(1, stripItems.length);
  const [viewMode, setViewMode] = useState<'assembled' | 'exploded'>('assembled');
  const [activeIdx, setActiveIdx] = useState(0);
  const [dragDeltaPx, setDragDeltaPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragStartRef = useRef<{ pointerX: number; startIdx: number } | null>(null);

  const safeIdx = Math.min(activeIdx, count - 1);
  const active = stripItems[safeIdx];
  const layout = getRadicalCraftStructure(radical);
  const theme = resolveCraftVisualTheme(themeId, radical);
  const p = theme.palette;
  const [compA, compB] = RADICAL_CRAFT_META['pull-strip'].components;
  const radicalOriginImg = customImages[makeIllustrationKey(radical.id, 'origin')];

  // Refined Montessori SVG geometry (viewBox 600 x 304):
  // Card occupies x=144..456 (w=312), y=20..284 (h=264).
  // Left side displays the radical's watercolor illustration; right side centers a compact
  // pure-typography cutout window (pinyin + Kai glyph + word) tightly fused with the red radical.
  const hole =
    layout === 'enclosure'
      ? { x: 316, y: 112, w: 72, h: 100 }
      : layout === 'top-bottom'
        ? { x: 322, y: 122, w: 80, h: 98 }
        : { x: 338, y: 102, w: 78, h: 100 };

  const isNarrowLeftRadical = '氵亻扌讠纟钅阝冫忄犭饣彳礻衤刂'.includes(radical.symbol);

  const holeCenterX = hole.x + hole.w / 2;
  const stripY = hole.y - 2;
  const stripH = hole.h + 4;
  // Strictly CELL_W (86) > hole.w (78) so ONLY ONE character ever appears inside the cutout window
  const CELL_W = 86;
  const HANDLE_W = 54;
  const stripTotalW = HANDLE_W + count * CELL_W + HANDLE_W;

  const baseTranslateX = holeCenterX - (HANDLE_W + safeIdx * CELL_W + CELL_W / 2);
  const minTranslateX = holeCenterX - (HANDLE_W + (count - 1) * CELL_W + CELL_W / 2) - 22;
  const maxTranslateX = holeCenterX - (HANDLE_W + CELL_W / 2) + 22;
  const rawTranslateX = baseTranslateX + dragDeltaPx;
  const clampedTranslateX = Math.max(minTranslateX, Math.min(maxTranslateX, rawTranslateX));

  const selectIndex = (idx: number, speak = true) => {
    const clamped = Math.max(0, Math.min(count - 1, idx));
    setActiveIdx(clamped);
    setDragDeltaPx(0);
    playCraftToySound(themeId, 'pull', soundEnabled);
    const hit = stripItems[clamped];
    if (speak && hit) {
      onSpeakText(`${hit.char}，${hit.words[0]}。${hit.mnemonic}`);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { pointerX: e.clientX, startIdx: safeIdx };
    setIsDragging(true);
    setDragDeltaPx(0);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!dragStartRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = rect.width > 0 ? 600 / rect.width : 1;
    const deltaSvg = (e.clientX - dragStartRef.current.pointerX) * scaleX;
    setDragDeltaPx(deltaSvg);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!dragStartRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    const movedCells = Math.round(-dragDeltaPx / CELL_W);
    const nextIdx = Math.max(0, Math.min(count - 1, dragStartRef.current.startIdx + movedCells));
    dragStartRef.current = null;
    setIsDragging(false);
    setDragDeltaPx(0);
    if (nextIdx !== safeIdx) {
      selectIndex(nextIdx, true);
    }
  };

  const uid = `${radical.id}-${themeId}`;
  const maskId = `pull-card-hole-mask-${uid}`;
  const shadowId = `pull-card-paper-shadow-${uid}`;
  const leftFadeId = `pull-strip-fade-left-${uid}`;
  const rightFadeId = `pull-strip-fade-right-${uid}`;

  if (!active) return null;

  const cleanMeaning = radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '');

  return (
    <div className="space-y-3" data-testid="craft-pull-strip-preview">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="左右拖动纸条，观察偏旁与部件紧贴合体拼出新字"
        />

        {/* Calm Montessori Editorial Word Strip (no clashing cartoon costume chatter) */}
        <div
          className="rounded-xl border px-3.5 py-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs"
          style={{
            backgroundColor: '#FAF9F6',
            borderColor: `${p.cardStroke}33`,
          }}
        >
          <span className="font-bold" style={{ color: p.cardStroke }}>
            {radical.name}（{radical.symbol}）
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="font-semibold text-slate-800">
            {active.char}（{active.pinyin}）· {active.words[0]}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="text-slate-600">{active.mnemonic}</span>
        </div>

        {viewMode === 'assembled' ? (
          <>
            {/* REFINED 2-LAYER PAPER-CRAFT CUTOUT CARD + SOFTLY VEILED SLIDING STRIP */}
            <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F8F7F4] p-2">
              <svg
                ref={svgRef}
                viewBox="0 0 600 304"
                className="w-full h-auto block select-none"
                style={{ touchAction: 'none' }}
                aria-label="偏旁图解拼字抽拉卡可拖动互动预览"
              >
                <defs>
                  {/* REAL CUTOUT HOLE MASK: white = solid opaque cardstock, black = real die-cut window */}
                  <mask id={maskId}>
                    <rect x="0" y="0" width="600" height="304" fill="white" />
                    <rect
                      x={hole.x}
                      y={hole.y}
                      width={hole.w}
                      height={hole.h}
                      rx="11"
                      fill="black"
                    />
                  </mask>
                  {/* Subtle tactile paper elevation shadow */}
                  <filter id={shadowId} x="-8%" y="-8%" width="116%" height="120%">
                    <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.09" />
                  </filter>
                  {/* Soft edge vignette fades so off-window cells quietly recede instead of competing */}
                  <linearGradient id={leftFadeId} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#F8F7F4" stopOpacity="1" />
                    <stop offset="22%" stopColor="#F8F7F4" stopOpacity="0.96" />
                    <stop offset="65%" stopColor="#F8F7F4" stopOpacity="0.58" />
                    <stop offset="100%" stopColor="#F8F7F4" stopOpacity="0.18" />
                  </linearGradient>
                  <linearGradient id={rightFadeId} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#F8F7F4" stopOpacity="0.18" />
                    <stop offset="35%" stopColor="#F8F7F4" stopOpacity="0.58" />
                    <stop offset="78%" stopColor="#F8F7F4" stopOpacity="0.96" />
                    <stop offset="100%" stopColor="#F8F7F4" stopOpacity="1" />
                  </linearGradient>
                  {/* Rounded clip for left radical storybook illustration */}
                  <clipPath id={`pull-origin-clip-${uid}`}>
                    <rect
                      x={layout === 'enclosure' ? 162 : 165}
                      y={layout === 'enclosure' ? 84 : 78}
                      width={layout === 'enclosure' ? 82 : 108}
                      height={layout === 'enclosure' ? 124 : 132}
                      rx="10"
                    />
                  </clipPath>
                </defs>

                {/* Subtle horizontal sliding track guide behind strip */}
                <rect
                  x="16"
                  y={stripY + 6}
                  width="568"
                  height={stripH - 12}
                  rx="10"
                  fill="#EFECE6"
                  opacity="0.6"
                />

                {/* LAYER 1 (BEHIND CARD): REFINED DRAGGABLE IVORY PAPER STRIP */}
                <g
                  transform={`translate(${clampedTranslateX}, ${stripY})`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  data-testid="pull-strip-draggable-track"
                  className={isDragging ? 'cursor-grabbing' : 'cursor-grab'}
                  style={{
                    transition: isDragging ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {/* Crisp ivory strip body */}
                  <rect
                    x="0"
                    y="0"
                    width={stripTotalW}
                    height={stripH}
                    rx="11"
                    fill="#FFFFFF"
                    stroke="#CBD5E1"
                    strokeWidth="1.4"
                  />

                  {/* Left minimal pull tab */}
                  <rect
                    x="2"
                    y="2"
                    width={HANDLE_W - 4}
                    height={stripH - 4}
                    rx="9"
                    fill={p.handleFill}
                    opacity="0.92"
                  />
                  <text
                    x={HANDLE_W / 2}
                    y={stripH / 2 + 4}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill={p.handleText}
                  >
                    {theme.pullStrip.leftHandle}
                  </text>

                  {/* 6 ultra-clean Montessori typographic cells: pinyin + generous Kai glyph + 2-char word */}
                  {stripItems.map((entry, idx) => {
                    const cellX = HANDLE_W + idx * CELL_W;
                    const cellCenter = cellX + CELL_W / 2;
                    const pinyinY = 23;
                    const glyphBaseline = stripH - 34;
                    const sepY = stripH - 22;
                    const wordY = stripH - 8;
                    return (
                      <g key={`${entry.char}-${idx}`}>
                        {idx > 0 && (
                          <line
                            x1={cellX}
                            y1="10"
                            x2={cellX}
                            y2={stripH - 10}
                            stroke="#E2E8F0"
                            strokeWidth="1"
                          />
                        )}

                        {/* Crisp pinyin */}
                        <text
                          x={cellCenter}
                          y={pinyinY}
                          textAnchor="middle"
                          fontSize="13"
                          fontWeight="700"
                          fill="#B45309"
                        >
                          {entry.pinyin}
                        </text>

                        {/* Generous centered Kai partner glyph */}
                        <text
                          x={cellCenter}
                          y={glyphBaseline}
                          textAnchor="middle"
                          fontSize="47"
                          fontWeight="700"
                          className="font-kai"
                          fill="#0F172A"
                        >
                          {entry.partner}
                        </text>

                        {/* Subtle editorial divider + word cue */}
                        <line
                          x1={cellCenter - 18}
                          y1={sepY}
                          x2={cellCenter + 18}
                          y2={sepY}
                          stroke="#E2E8F0"
                          strokeWidth="1"
                        />
                        <text
                          x={cellCenter}
                          y={wordY}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="600"
                          fill="#64748B"
                        >
                          {entry.words[0]}
                        </text>
                      </g>
                    );
                  })}

                  {/* Right minimal pull tab */}
                  <rect
                    x={HANDLE_W + count * CELL_W + 2}
                    y="2"
                    width={HANDLE_W - 4}
                    height={stripH - 4}
                    rx="9"
                    fill={p.handleFill}
                    opacity="0.92"
                  />
                  <text
                    x={HANDLE_W + count * CELL_W + HANDLE_W / 2}
                    y={stripH / 2 + 4}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill={p.handleText}
                  >
                    {theme.pullStrip.rightHandle}
                  </text>
                </g>

                {/* Soft translucent side veils so exposed off-window cells feel calm & subordinate */}
                <rect
                  x="0"
                  y={stripY - 2}
                  width="144"
                  height={stripH + 4}
                  fill={`url(#${leftFadeId})`}
                  style={{ pointerEvents: 'none' }}
                />
                <rect
                  x="456"
                  y={stripY - 2}
                  width="144"
                  height={stripH + 4}
                  fill={`url(#${rightFadeId})`}
                  style={{ pointerEvents: 'none' }}
                />

                {/* LAYER 2 (FRONT): REFINED MATTE CARDSTOCK BASE CARD WITH REAL DIE-CUT WINDOW */}
                <g mask={`url(#${maskId})`} style={{ pointerEvents: 'none' }}>
                  {/* Tactile cardstock slab with soft elevation shadow */}
                  <rect
                    x="144"
                    y="20"
                    width="312"
                    height="264"
                    rx="22"
                    fill={p.cardFill}
                    stroke={p.cardStroke}
                    strokeWidth="1.6"
                    strokeOpacity="0.45"
                    filter={`url(#${shadowId})`}
                  />

                  {/* Delicate inner editorial hairline border */}
                  <rect
                    x="153"
                    y="29"
                    width="294"
                    height="246"
                    rx="15"
                    fill="none"
                    stroke={p.cardStroke}
                    strokeWidth="0.9"
                    strokeOpacity="0.2"
                  />

                  {/* Clean Editorial Header Bar (unboxed typography — zero loud pills!) */}
                  <text
                    x="170"
                    y="52"
                    fontSize="14"
                    fontWeight="700"
                    fill={p.cardStroke}
                  >
                    {radical.name}
                  </text>
                  <text
                    x="220"
                    y="52"
                    fontSize="11.5"
                    fontWeight="500"
                    fill="#64748B"
                  >
                    · 与{cleanMeaning}有关
                  </text>
                  <text
                    x="430"
                    y="52"
                    textAnchor="end"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#64748B"
                  >
                    蒙氏图解
                  </text>
                  <line
                    x1="168"
                    y1="62"
                    x2="432"
                    y2="62"
                    stroke={p.cardStroke}
                    strokeOpacity="0.14"
                    strokeWidth="1"
                  />

                  {/* Left Radical Storybook Illustration Window (real watercolor from DB or built-in vector art) */}
                  <g data-testid="pull-strip-origin-illustration">
                    <rect
                      x={layout === 'enclosure' ? 160 : 163}
                      y={layout === 'enclosure' ? 82 : 76}
                      width={layout === 'enclosure' ? 86 : 112}
                      height={layout === 'enclosure' ? 144 : 152}
                      rx="12"
                      fill="#FFFFFF"
                      stroke={p.cardStroke}
                      strokeOpacity="0.24"
                      strokeWidth="1"
                    />
                    {radicalOriginImg ? (
                      <image
                        href={radicalOriginImg}
                        x={layout === 'enclosure' ? 162 : 165}
                        y={layout === 'enclosure' ? 84 : 78}
                        width={layout === 'enclosure' ? 82 : 108}
                        height={layout === 'enclosure' ? 124 : 132}
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={`url(#pull-origin-clip-${uid})`}
                      />
                    ) : (
                      <foreignObject
                        x={layout === 'enclosure' ? 162 : 165}
                        y={layout === 'enclosure' ? 84 : 78}
                        width={layout === 'enclosure' ? 82 : 108}
                        height={layout === 'enclosure' ? 124 : 132}
                      >
                        <div className="w-full h-full overflow-hidden rounded-[10px] bg-[#FAF8F3]">
                          <RadicalVectorArt radical={radical} slot="origin" />
                        </div>
                      </foreignObject>
                    )}
                    <text
                      x={layout === 'enclosure' ? 203 : 219}
                      y={layout === 'enclosure' ? 221 : 223}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fill="#64748B"
                    >
                      象形来历 · {cleanMeaning}
                    </text>
                  </g>

                  {/* Fixed Radical Position tightly fused & vertically centered with the compact cutout window */}
                  {layout === 'enclosure' ? (
                    <g transform="translate(352, 206) scale(1.12, 0.96) translate(-352, -206)">
                      <text
                        x="352"
                        y="206"
                        textAnchor="middle"
                        fontSize="148"
                        className="font-kai"
                        fill="#1E293B"
                      >
                        {radical.symbol}
                      </text>
                    </g>
                  ) : layout === 'top-bottom' ? (
                    <text
                      x="362"
                      y="114"
                      textAnchor="middle"
                      fontSize="42"
                      fontWeight="700"
                      className="font-kai"
                      fill="#B91C1C"
                    >
                      {radical.symbol}
                    </text>
                  ) : (
                    /* Vertically centered on the EXACT same baseline (y=170) as the Kai glyph inside the compact cutout window */
                    <text
                      x={isNarrowLeftRadical ? hole.x - 10 : hole.x - 24}
                      y={stripY + stripH - 34}
                      textAnchor="middle"
                      fontSize="58"
                      fontWeight="700"
                      className="font-kai"
                      fill="#B91C1C"
                    >
                      {radical.symbol}
                    </text>
                  )}

                  {/* Refined Bottom Formula Bar (pure word-building formula, zero costume noise) */}
                  <rect
                    x="168"
                    y="238"
                    width="264"
                    height="28"
                    rx="8"
                    fill="#FFFFFF"
                    fillOpacity="0.92"
                    stroke={p.cardStroke}
                    strokeOpacity="0.2"
                    strokeWidth="1"
                  />
                  <text
                    x="300"
                    y="256"
                    textAnchor="middle"
                    fontSize="12.5"
                    fontWeight="600"
                    fill="#334155"
                  >
                    <tspan fill="#B91C1C" fontWeight="700">{radical.symbol}</tspan>
                    <tspan fill="#94A3B8"> + </tspan>
                    <tspan fill="#0F172A" fontWeight="700">{active.partner}</tspan>
                    <tspan fill="#94A3B8"> = </tspan>
                    <tspan fill="#0F172A" fontWeight="800" fontSize="14">{active.char}</tspan>
                    <tspan fill="#64748B">（{active.pinyin}）· {active.words[0]}</tspan>
                  </text>
                </g>

                {/* REFINED RECESSED DIE-CUT PAPER WINDOW FRAME (NO loud orange dashes or protruding red lines!) */}
                <rect
                  x={hole.x}
                  y={hole.y}
                  width={hole.w}
                  height={hole.h}
                  rx="11"
                  fill="none"
                  stroke={p.cardStroke}
                  strokeWidth="1.6"
                  strokeOpacity="0.55"
                  style={{ pointerEvents: 'none' }}
                />
                {/* Subtle inner top-edge recessed bevel shadow */}
                <path
                  d={`M ${hole.x + 11} ${hole.y + 1.5} H ${hole.x + hole.w - 11}`}
                  stroke="#0F172A"
                  strokeOpacity="0.12"
                  strokeWidth="2"
                  strokeLinecap="round"
                  style={{ pointerEvents: 'none' }}
                />
              </svg>
            </div>

            {/* Clean Step Controls + Read-Aloud */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectIndex(safeIdx - 1)}
                  disabled={safeIdx <= 0}
                  aria-label="向左拉动抽拉条"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>上一个</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectIndex(safeIdx + 1)}
                  disabled={safeIdx >= count - 1}
                  aria-label="向右拉动抽拉条"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <span>下一个</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playCraftToySound(themeId, 'pull', soundEnabled);
                  onSpeakText(`${active.char}，${active.words[0]}。${active.mnemonic}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-90"
                style={{ backgroundColor: p.ribbonFill }}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>
                  朗读：{active.char}（{active.pinyin}）· {active.words[0]}
                </span>
              </button>
            </div>

            {/* Pure Montessori Quick-Jump Word Tiles (crisp typography, zero clashing cartoon heads) */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {stripItems.map((entry, idx) => {
                const selected = idx === safeIdx;
                return (
                  <button
                    key={entry.char}
                    type="button"
                    onClick={() => selectIndex(idx)}
                    data-testid={`pull-strip-slot-${idx}`}
                    className={`rounded-xl border px-2 py-2.5 flex flex-col items-center gap-1 transition-all cursor-pointer ${
                      selected
                        ? 'shadow-xs'
                        : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                    style={
                      selected
                        ? {
                            borderColor: p.cardStroke,
                            backgroundColor: p.cardFill,
                            boxShadow: `0 0 0 1px ${p.cardStroke}30`,
                          }
                        : undefined
                    }
                  >
                    <span className="text-[10.5px] font-bold text-amber-700 leading-none">
                      {entry.pinyin}
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="font-kai text-xl font-bold text-slate-900 leading-none">
                        {entry.partner}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">→ {entry.char}</span>
                    </div>
                    <span className="text-[10.5px] font-medium text-slate-500 leading-none truncate max-w-full">
                      {entry.words[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          /* EXPLODED VIEW: SHOW THE 2 SEPARATE PRINTABLE PHYSICAL COMPONENTS */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="pull-strip-exploded-view">
            {/* Part A: Refined Cutout Hole Card */}
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#FAF9F6] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                <span>{compA.code}：{compA.name}</span>
                <span className="text-[10px] font-medium text-slate-500">每页 A4 印 1 份</span>
              </div>
              <div className="flex justify-center py-1">
                <div
                  className="w-[222px] h-[168px] rounded-2xl border p-2.5 flex flex-col justify-between shadow-xs"
                  style={{ backgroundColor: p.cardFill, borderColor: `${p.cardStroke}66` }}
                >
                  <div className="flex items-center justify-between text-[10px] border-b border-slate-900/10 pb-1">
                    <span className="font-bold" style={{ color: p.cardStroke }}>
                      {radical.name}
                    </span>
                    <span className="text-slate-500">· 与{cleanMeaning}有关</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="w-[64px] h-[84px] rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                      {radicalOriginImg ? (
                        <img
                          src={radicalOriginImg}
                          alt={`${radical.name}象形图`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <RadicalVectorArt radical={radical} slot="origin" />
                      )}
                    </div>
                    <div className="flex items-center justify-center gap-0.5 flex-1">
                      <span className="font-kai text-[38px] font-bold text-[#B91C1C] leading-none">
                        {radical.symbol}
                      </span>
                      <div className="w-[46px] h-[60px] rounded-lg border border-dashed border-red-500 bg-white flex flex-col items-center justify-center text-center px-0.5">
                        <span className="text-[8px] font-bold text-red-600 leading-tight">
                          镂空窗<br />25×36<br />mm
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[9px] text-center font-medium text-slate-600">
                    左图解 · 右拼字（紧凑方洞更耐拉）
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            {/* Part B: Refined Compact Montessori Sliding Strip */}
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#FAF9F6] p-3.5 space-y-2 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                <span>{compB.code}：{compB.name}</span>
                <span className="text-[10px] font-medium text-slate-500">每页 A4 印 1 份</span>
              </div>
              <div className="py-5">
                <div
                  className="w-full h-[68px] rounded-lg border bg-white flex items-stretch overflow-hidden shadow-xs"
                  style={{ borderColor: `${p.cardStroke}55` }}
                >
                  <div
                    className="w-7 shrink-0 flex items-center justify-center text-[7.5px] font-semibold text-white px-0.5 text-center leading-tight"
                    style={{ backgroundColor: p.handleFill }}
                  >
                    {theme.pullStrip.leftHandle}
                  </div>
                  <div
                    className="flex-1 grid"
                    style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
                  >
                    {stripItems.map((e) => (
                      <div
                        key={e.char}
                        className="border-r border-slate-200 last:border-r-0 flex flex-col items-center justify-center gap-0.5 py-1 bg-white"
                      >
                        <span className="text-[8px] font-bold text-amber-700 leading-none">{e.pinyin}</span>
                        <span className="font-kai text-xl font-bold text-slate-900 leading-none">
                          {e.partner}
                        </span>
                        <span className="text-[7.5px] font-medium text-slate-500 leading-none">
                          {e.words[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div
                    className="w-7 shrink-0 flex items-center justify-center text-[7.5px] font-semibold text-white px-0.5 text-center leading-tight"
                    style={{ backgroundColor: p.handleFill }}
                  >
                    {theme.pullStrip.rightHandle}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">{compB.dimensionSpec}</p>
            </div>
          </div>
        )}

        <p className="text-xs text-slate-600 bg-[#FAF9F6] border border-slate-200/80 rounded-xl px-3.5 py-2.5 leading-relaxed">
          <strong className="text-slate-800">趣味记忆口诀：</strong>
          {active.mnemonic}（常用词：{active.words.join('、')}）
        </p>
      </div>
    </div>
  );
};

/**
 * 1-PRINT) 1:1 MILLIMETER-CALIBRATED COMPONENT SHEETS FOR 偏旁识字抽拉卡
 * Strictly ONE complete copy per A4 page:
 * - part-a: 1 × 142×114mm refined cutout base card + 50mm ruler + assembly & word reference card
 * - part-b: 1 × 184×52mm refined sliding strip + 50mm ruler + parent play guide
 */
export const PullStripComponentPrintPage: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  material: EpsonMaterialProfile;
  componentRole: CraftComponentRole;
  themeId?: CraftToyThemeId;
  customImages?: Record<string, string>;
  refillStrips?: PullStripRefillRow[];
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({
  radical,
  entries,
  material,
  componentRole,
  themeId = 'auto-animal',
  customImages = {},
  refillStrips,
  pageIndex,
  totalPages,
  batchLabel,
}) => {
  const layout = getRadicalCraftStructure(radical);
  const theme = resolveCraftVisualTheme(themeId, radical);
  const p = theme.palette;
  const stripItems = entries.slice(0, 6);
  const [compA, compB] = RADICAL_CRAFT_META['pull-strip'].components;
  const activeComp =
    componentRole === 'refill-strips'
      ? {
          code: '替换拉条 ×4',
          name: '1 页 4 条替换抽拉条',
          dimensionSpec: '4 × 176×36mm 独立替换长条（穿入已剪好的同偏旁底卡复用）',
          cutTip:
            '分别沿 4 条长条的外虚线剪下，可直接替换穿入对应偏旁有洞底卡，省纸又耐玩',
        }
      : componentRole === 'combined'
        ? {
            code: '组件 ①+②',
            name: '底卡 + 抽拉条同页合打',
            dimensionSpec: '底卡 142×114mm + 抽拉条 176×36mm（1:1 实寸同页）',
            cutTip:
              '分别沿外虚线剪下上方底卡与下方抽拉条，挖空右侧 25×36mm 方洞并划开左右红线即可穿条拼字',
          }
        : componentRole === 'part-a'
          ? compA
          : compB;
  const cleanMeaning = radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '');
  const radicalOriginImg = customImages[makeIllustrationKey(radical.id, 'origin')];

  const renderCutoutBaseCard = () => (
    <div
      className="relative flex flex-col items-center"
      style={{ width: '146mm' }}
      data-testid="pull-strip-print-base-card"
    >
      <div className="w-full flex items-center justify-between text-[9.5px] font-semibold text-slate-600 mb-1.5">
        <span className="flex items-center gap-1">
          <Scissors className="h-3 w-3 text-slate-500" />
          <span>
            {radical.name}（{radical.symbol}）· 偏旁图解拼字底卡（每页 1 份 · 沿外虚线剪下，挖空红虚线窗并划开左右红线）
          </span>
        </span>
        <span className="text-slate-500 tabular-nums shrink-0">142×114mm</span>
      </div>

      {/* Exact 142mm x 114mm Refined Matte Cardstock Cutout Base Card */}
      <div
        className="rounded-[8mm] border-[0.55mm] border-dashed border-slate-500 p-[2.2mm] bg-white"
        style={{ width: '142mm', height: '114mm' }}
      >
        <div
          className="w-full h-full rounded-[6mm] border-[0.65mm] relative flex flex-col justify-between px-[6mm] py-[3.5mm]"
          style={{
            backgroundColor: p.cardFill,
            borderColor: `${p.cardStroke}80`,
          }}
        >
          {/* Subtle inner editorial hairline frame */}
          <div
            className="pointer-events-none absolute inset-[2mm] rounded-[4.5mm] border"
            style={{ borderColor: `${p.cardStroke}26` }}
          />

          {/* Refined unboxed card header */}
          <div
            className="relative flex items-center justify-between pb-[1.5mm] border-b"
            style={{ borderColor: `${p.cardStroke}24` }}
          >
            <div className="flex items-baseline gap-2">
              <span className="text-[12.5px] font-bold" style={{ color: p.cardStroke }}>
                {radical.name}
              </span>
              <span className="text-[9.5px] font-medium text-slate-600">
                · 与{cleanMeaning}有关
              </span>
            </div>
            <span className="text-[9px] font-medium text-slate-500">
              蒙氏图解 · 组件 ①
            </span>
          </div>

          {/* Left Radical Illustration + Right Tightly Fused Radical & 25mm x 36mm Cutout Window */}
          <div className="relative flex-1 flex items-center justify-between gap-[4mm] px-[2mm]">
            {/* Left Storybook Radical Illustration Frame */}
            <div
              className="shrink-0 rounded-[3mm] border bg-white p-[1.5mm] flex flex-col items-center justify-between"
              style={{
                width: layout === 'enclosure' ? '36mm' : '44mm',
                height: '58mm',
                borderColor: `${p.cardStroke}33`,
              }}
            >
              <div className="w-full flex-1 overflow-hidden rounded-[2mm] bg-[#FAF8F3]">
                {radicalOriginImg ? (
                  <img
                    src={radicalOriginImg}
                    alt={`${radical.name}象形来历`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <RadicalVectorArt radical={radical} slot="origin" />
                )}
              </div>
              <span className="text-[7.5px] font-semibold text-slate-500 mt-[1mm] leading-none">
                象形来历 · {cleanMeaning}
              </span>
            </div>

            {/* Right Character Fusion Zone (radical hugs the compact 25×36mm cutout window tightly!) */}
            <div className="flex-1 flex items-center justify-center">
              {layout === 'enclosure' ? (
                <div className="relative flex items-center justify-center" style={{ width: '74mm', height: '64mm' }}>
                  <span
                    className="font-kai leading-none text-slate-900 select-none"
                    style={{ fontSize: '154px', transform: 'translateY(-2px) scaleX(1.12)' }}
                  >
                    {radical.symbol}
                  </span>
                  <div
                    className="absolute bottom-[5mm] left-1/2 -translate-x-1/2 bg-white flex flex-col items-center justify-center text-center rounded-[2.5mm]"
                    style={{
                      width: '25mm',
                      height: '36mm',
                      border: '0.5mm dashed #DC2626',
                    }}
                  >
                    <div className="absolute -left-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '40mm' }} />
                    <div className="absolute -right-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '40mm' }} />
                    <span className="text-[8px] font-bold text-red-600 leading-tight px-1">
                      ✂ 挖空方洞<br />25×36mm
                    </span>
                    <span className="text-[7px] text-slate-500 mt-1 leading-tight">
                      拼音·单字·组词
                    </span>
                  </div>
                </div>
              ) : layout === 'top-bottom' ? (
                <div className="flex flex-col items-center gap-[1mm]">
                  <span className="font-kai text-[44px] leading-none font-bold text-[#B91C1C]">
                    {radical.symbol}
                  </span>
                  <div
                    className="relative bg-white flex flex-col items-center justify-center text-center rounded-[2.5mm]"
                    style={{
                      width: '25mm',
                      height: '36mm',
                      border: '0.5mm dashed #DC2626',
                    }}
                  >
                    <div className="absolute -left-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '40mm' }} />
                    <div className="absolute -right-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '40mm' }} />
                    <span className="text-[8px] font-bold text-red-600 leading-tight px-1">
                      ✂ 挖空方洞<br />25×36mm
                    </span>
                    <span className="text-[7px] text-slate-500 mt-1 leading-tight">
                      拼音·单字·组词
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-0">
                  <span
                    className="font-kai text-[52px] leading-none font-bold text-[#B91C1C]"
                    style={
                      '氵亻扌讠纟钅阝冫忄犭饣彳礻衤刂'.includes(radical.symbol)
                        ? { marginRight: '-4mm', transform: 'translateY(-0.5mm)' }
                        : { marginRight: '0.5mm', transform: 'translateY(-0.5mm)' }
                    }
                  >
                    {radical.symbol}
                  </span>
                  <div
                    className="relative bg-white flex flex-col items-center justify-center text-center rounded-[2.5mm]"
                    style={{
                      width: '25mm',
                      height: '36mm',
                      border: '0.5mm dashed #DC2626',
                    }}
                  >
                    <div className="absolute -left-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '40mm' }} />
                    <div className="absolute -right-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '40mm' }} />
                    <span className="text-[8px] font-bold text-red-600 leading-tight px-1">
                      ✂ 挖空方洞<br />25×36mm
                    </span>
                    <span className="text-[7px] text-slate-500 mt-1 leading-tight">
                      拼音·单字·组词
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Clean unboxed footer line */}
          <div
            className="relative w-full text-center text-[8.5px] font-medium text-slate-700 bg-white/90 rounded-[2mm] py-[1mm] px-2 border"
            style={{ borderColor: `${p.cardStroke}26` }}
          >
            可拼生字：{stripItems.map((e) => `${e.char}（${e.words[0]}）`).join(' · ')}
          </div>
        </div>
      </div>
    </div>
  );

  const renderSingleDraggableStrip = (
    stripRadical: RadicalItem,
    items: CraftComboEntry[],
    headerText: string,
    testId?: string
  ) => {
    const stripPalette = resolveCraftVisualTheme(themeId, stripRadical).palette;
    const paddedItems = items.slice(0, 6);
    return (
      <div className="flex flex-col items-center space-y-1" data-testid={testId}>
        <div className="w-[176mm] flex items-center justify-between text-[9px] text-slate-600">
          <span className="font-semibold flex items-center gap-1 truncate pr-2">
            <Scissors className="h-3 w-3 text-slate-500 shrink-0" />
            <span className="truncate">{headerText}</span>
          </span>
          <span className="text-slate-500 tabular-nums shrink-0">176×36mm · 每格 26mm</span>
        </div>

        {/* Exact 176mm x 36mm Refined Montessori Sliding Strip: 10mm + 6*26mm + 10mm */}
        <div
          className="border-[0.55mm] border-dashed bg-white flex items-stretch overflow-hidden rounded-[2mm]"
          style={{ width: '176mm', height: '36mm', borderColor: '#475569' }}
        >
          <div
            className="shrink-0 flex items-center justify-center font-semibold text-[8px] text-center leading-tight px-0.5"
            style={{ width: '10mm', backgroundColor: stripPalette.handleFill, color: stripPalette.handleText }}
          >
            <span style={{ writingMode: 'vertical-rl' }}>拉动</span>
          </div>

          <div className="flex-1 flex items-stretch">
            {paddedItems.map((entry, idx) => (
              <div
                key={`${entry.char}-${idx}`}
                className="border-r border-slate-200 last:border-r-0 flex flex-col items-center justify-between py-[2.5mm] relative bg-white"
                style={{ width: '26mm' }}
              >
                <span className="text-[10.5px] font-bold text-[#B45309] leading-none">
                  {entry.pinyin}
                </span>
                <span className="font-kai text-[48px] font-bold text-slate-900 leading-none">
                  {entry.partner}
                </span>
                <div className="flex flex-col items-center gap-[1mm]">
                  <div className="w-[12mm] h-px bg-slate-200/90" />
                  <span className="text-[8.5px] font-semibold text-slate-600 leading-none">
                    {entry.words[0]}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div
            className="shrink-0 flex items-center justify-center font-semibold text-[8px] text-center leading-tight px-0.5"
            style={{ width: '10mm', backgroundColor: stripPalette.handleFill, color: stripPalette.handleText }}
          >
            <span style={{ writingMode: 'vertical-rl' }}>{stripRadical.name}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderDraggableStrip = () =>
    renderSingleDraggableStrip(
      radical,
      stripItems,
      `${radical.name}（${radical.symbol}）· 极简拼字部件长条（每页 1 份 · 沿外虚线剪下，穿入组件①底卡切缝）`,
      'pull-strip-print-sliding-strip'
    );

  const refillRows: PullStripRefillRow[] =
    refillStrips && refillStrips.length > 0
      ? refillStrips.slice(0, 4)
      : [
          {
            stripIndex: 1,
            radical,
            stripTitle: `${radical.name}（${radical.symbol}）· 替换条 #1`,
            entries: stripItems,
          },
        ];

  return (
    <section
      className="print-page w-[210mm] min-w-[210mm] mx-auto rounded-lg border border-slate-300 bg-white px-[10mm] py-[9mm] shadow-sm flex flex-col justify-between min-h-[297mm] print:w-full print:min-w-0 print:px-0 print:py-0 print:min-h-[274mm]"
      data-testid={`craft-print-page-pull-strip-${componentRole}`}
    >
      <div className="flex-1 flex flex-col gap-3">
        <EpsonPageMaterialBanner
          material={material}
          componentCode={activeComp.code}
          componentName={activeComp.name}
          dimensionSpec={activeComp.dimensionSpec}
          pageTitle={
            componentRole === 'refill-strips'
              ? `${radical.symbol} ${radical.name} · 1 页 4 条替换抽拉条（省纸续玩版）`
              : `${radical.symbol} ${radical.name} · 偏旁图解拼字抽拉卡${componentRole === 'combined' ? '（1 页全套）' : '（每页 1 份）'}`
          }
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />

        {componentRole === 'refill-strips' ? (
          <div
            className="flex-1 flex flex-col items-center justify-between gap-2.5 py-1"
            data-testid="pull-strip-refill-sheet"
          >
            <div className="w-[176mm] flex flex-col items-center gap-3.5">
              {refillRows.map((row) => (
                <div key={`${row.radical.id}-${row.stripIndex}`} data-testid={`pull-strip-refill-row-${row.stripIndex}`}>
                  {renderSingleDraggableStrip(
                    row.radical,
                    row.entries,
                    `第 ${row.stripIndex} 条 · ${row.stripTitle} · 可拼：${row.entries.map((e) => e.char).join(' / ')}`
                  )}
                </div>
              ))}
            </div>

            <div
              className="rounded-xl border border-slate-200 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2"
              style={{ width: '176mm' }}
            >
              <span className="text-[10.5px] font-semibold text-slate-800">
                1 张 A4 印 {refillRows.length} 条 1:1 替换条 · 剪下即可插入对应偏旁有洞底卡继续拼读
              </span>
              <MillimeterCalibrationRuler />
            </div>
          </div>
        ) : componentRole === 'combined' ? (
          <div className="flex-1 flex flex-col items-center justify-between gap-2.5 py-1">
            {renderCutoutBaseCard()}

            <div className="w-[176mm] flex items-center gap-2 text-[9.5px] font-medium text-slate-500">
              <div className="flex-1 border-t border-dashed border-slate-300" />
              <span className="inline-flex items-center gap-1 shrink-0">
                <Scissors className="h-3 w-3 text-slate-400" />
                <span>上方剪底卡（挖空 25×36mm 方洞并划开红线）· 下方剪抽拉长条穿入试玩</span>
              </span>
              <div className="flex-1 border-t border-dashed border-slate-300" />
            </div>

            {renderDraggableStrip()}

            <div
              className="rounded-xl border border-slate-200 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-slate-700 space-y-2"
              style={{ width: '176mm' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80">
                <span className="font-bold text-slate-900 text-[11px]">
                  {radical.name}（{radical.symbol}）· 亲子陪玩拼读口诀（1:1 实寸校验）
                </span>
                <MillimeterCalibrationRuler />
              </div>
              <div className="grid grid-cols-3 gap-x-3 gap-y-1.5 text-[9.5px]">
                {stripItems.map((e) => (
                  <div key={e.char} className="leading-snug">
                    <strong className="text-slate-900">
                      {radical.symbol}+{e.partner}={e.char}
                    </strong>
                    <span className="text-slate-500">（{e.pinyin}·{e.words[0]}）</span>
                    <div className="text-slate-600 truncate">{e.mnemonic}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : componentRole === 'part-a' ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-2">
            {renderCutoutBaseCard()}

            <div className="w-full max-w-[164mm] rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3 text-xs text-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                <span className="font-bold text-slate-900">
                  制作与装配指引（搭配「组件② 可拖动拼字部件长条」）
                </span>
                <MillimeterCalibrationRuler />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[10.5px] leading-relaxed">
                <div>
                  <strong className="text-slate-900">1. 裁剪外框</strong>
                  <p className="mt-0.5 text-slate-600">沿最外圈虚线剪下 142×114mm 底卡，四边可略修圆角更护手。</p>
                </div>
                <div>
                  <strong className="text-slate-900">2. 挖洞与划缝</strong>
                  <p className="mt-0.5 text-slate-600">用美工刀挖空右侧 25×36mm 红色虚线窗，并沿窗左右红线略向上下各延伸 2mm 划开。</p>
                </div>
                <div>
                  <strong className="text-slate-900">3. 穿条试玩</strong>
                  <p className="mt-0.5 text-slate-600">将「组件② 长条」从底卡背面穿入左右红线切缝，左右抽拉即可逐字拼读组词。</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-2">
            {renderDraggableStrip()}

            <div
              className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 text-xs text-slate-700 space-y-3"
              style={{ width: '176mm' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                <span className="font-bold text-slate-900">
                  {radical.name}（{radical.symbol}）· 亲子陪玩拼读口诀（每拉 1 格读字并组词）
                </span>
                <MillimeterCalibrationRuler />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10.5px]">
                {stripItems.map((e) => (
                  <div key={e.char} className="leading-snug">
                    <strong className="text-slate-900">
                      {radical.symbol} + {e.partner} = {e.char}
                    </strong>
                    <span className="text-slate-500">（{e.pinyin} · {e.words[0]}）</span>
                    <div className="text-slate-600 mt-0.5">{e.mnemonic}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
        <span>{activeComp.cutTip}</span>
        <span className="font-semibold text-slate-700">
          字趣启蒙 · {activeComp.code}（100% 实际比例 ·{' '}
          {componentRole === 'refill-strips'
            ? `每页 ${refillRows.length} 条替换条`
            : componentRole === 'combined'
              ? '1 页全套'
              : '每页 1 份'}
          ）
        </span>
      </div>
    </section>
  );
};

/* ============================================================================
 * 2 & 3) 偏旁识字转盘 & 换偏旁转盘 — REAL SVG-MASKED CUTOUT DISC + DRAG-SPIN PETAL DISC
 * ============================================================================ */

export const RotaryWheelInteractivePreview: React.FC<{
  mode: 'radical-wheel' | 'stem-wheel';
  radical?: RadicalItem;
  radicalEntries?: CraftComboEntry[];
  stemData?: StemWheelData;
  themeId?: CraftToyThemeId;
  soundEnabled?: boolean;
  customImages?: Record<string, string>;
  onSpeakText: (text: string) => void;
}> = ({
  mode,
  radical,
  radicalEntries = [],
  stemData,
  themeId = 'auto-animal',
  soundEnabled = true,
  customImages = {},
  onSpeakText,
}) => {
  const [viewMode, setViewMode] = useState<'assembled' | 'exploded'>('assembled');
  const [step, setStep] = useState(0);
  const [dragAngleDelta, setDragAngleDelta] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragStartRef = useRef<{ startPointerDeg: number; startStep: number } | null>(null);

  const petals =
    mode === 'radical-wheel'
      ? radicalEntries.slice(0, 6).map((e) => ({
          char: e.char,
          pinyin: e.pinyin,
          slotGlyph: e.partner,
          words: e.words,
          wordPinyins: e.wordPinyins,
          mnemonic: e.mnemonic,
          isKnown: e.isKnown,
          radicalSymbol: radical?.symbol,
        }))
      : (stemData?.petals.slice(0, 6) ?? []).map((pItem) => ({
          char: pItem.char,
          pinyin: pItem.pinyin,
          slotGlyph: pItem.radicalSymbol,
          words: pItem.words,
          wordPinyins: pItem.wordPinyins,
          mnemonic: pItem.mnemonic,
          isKnown: pItem.isKnown,
          radicalSymbol: pItem.radicalSymbol,
        }));

  const count = Math.max(1, petals.length);
  const activeIdx = ((step % count) + count) % count;
  const active = petals[activeIdx];
  const stepAngle = 360 / count;
  const theme = resolveCraftVisualTheme(themeId, radical, stemData?.stem);
  const p = theme.palette;
  const [compA, compB] = RADICAL_CRAFT_META[mode].components;
  const radicalOriginImg = radical ? customImages[makeIllustrationKey(radical.id, 'origin')] : undefined;
  const cleanMeaning = radical
    ? radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')
    : '';

  // Window sits at 0 deg (right) for radical-wheel, 180 deg (left) for stem-wheel
  const windowDeg = mode === 'radical-wheel' ? 0 : 180;
  const currentRotation = -step * stepAngle + dragAngleDelta;
  const maskId = `wheel-cover-hole-${mode}-${themeId}-${radical?.id ?? stemData?.id ?? 'x'}`;
  const artClipId = `wheel-art-clip-${mode}-${radical?.id ?? 'x'}`;

  const slotR = 82;
  const holeCx = mode === 'radical-wheel' ? 190 + slotR : 190 - slotR;
  const holeCy = 190;
  const holeW = 48;
  const holeH = 68;

  const spinTo = (nextStep: number, speak = true) => {
    setStep(nextStep);
    setDragAngleDelta(0);
    playCraftToySound(themeId, 'spin', soundEnabled);
    const idx = ((nextStep % count) + count) % count;
    const hit = petals[idx];
    if (speak && hit) {
      onSpeakText(`${hit.char}，${hit.words[0]}，${hit.words[1]}。${hit.mnemonic}`);
    }
  };

  const getPointerAngleDeg = (clientX: number, clientY: number): number => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handleWheelPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      startPointerDeg: getPointerAngleDeg(e.clientX, e.clientY),
      startStep: step,
    };
    setIsDragging(true);
    setDragAngleDelta(0);
  };

  const handleWheelPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!dragStartRef.current) return;
    let diff = getPointerAngleDeg(e.clientX, e.clientY) - dragStartRef.current.startPointerDeg;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    setDragAngleDelta(diff);
  };

  const handleWheelPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!dragStartRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const deltaSteps = Math.round(-dragAngleDelta / stepAngle);
    const nextStep = dragStartRef.current.startStep + deltaSteps;
    dragStartRef.current = null;
    setIsDragging(false);
    setDragAngleDelta(0);
    if (nextStep !== step) {
      spinTo(nextStep, true);
    }
  };

  if (!active) return null;

  return (
    <div className="space-y-3" data-testid={`craft-${mode}-preview`}>
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3.5 shadow-xs">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="拨动花瓣转盘或点击下方按钮，窗口顺滑旋转拼出新字并组词"
        />

        {viewMode === 'assembled' ? (
          <div className="flex flex-col items-center gap-3.5">
            <div className="w-full max-w-[404px] mx-auto rounded-2xl p-2 border border-slate-200/70 bg-[#FAF9F5]">
              <svg
                ref={svgRef}
                viewBox="0 0 380 380"
                className="w-full h-auto block select-none"
                style={{ touchAction: 'none' }}
              >
                <defs>
                  <mask id={maskId}>
                    <rect x="0" y="0" width="380" height="380" fill="white" />
                    <rect
                      x={holeCx - holeW / 2}
                      y={holeCy - holeH / 2}
                      width={holeW}
                      height={holeH}
                      rx="11"
                      fill="black"
                    />
                  </mask>
                  <clipPath id={artClipId}>
                    <rect x="86" y="148" width="76" height="84" rx="12" />
                  </clipPath>
                </defs>

                {/* LAYER 1 (LOWER): DRAGGABLE ROTATING MONTESSORI PETAL DISC */}
                <g
                  transform={`rotate(${currentRotation} 190 190)`}
                  onPointerDown={handleWheelPointerDown}
                  onPointerMove={handleWheelPointerMove}
                  onPointerUp={handleWheelPointerUp}
                  onPointerCancel={handleWheelPointerUp}
                  className={isDragging ? 'cursor-grabbing' : 'cursor-grab'}
                  style={{
                    transition: isDragging
                      ? 'none'
                      : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <circle
                    cx="190"
                    cy="190"
                    r="128"
                    fill="#FFFFFF"
                    stroke={p.cardStroke}
                    strokeOpacity="0.65"
                    strokeWidth="2"
                  />

                  {petals.map((petal, idx) => {
                    const centerDeg = windowDeg + idx * stepAngle;
                    const startRad = ((centerDeg - stepAngle / 2 + 2) * Math.PI) / 180;
                    const endRad = ((centerDeg + stepAngle / 2 - 2) * Math.PI) / 180;
                    const rOuter = 184;
                    const rInner = 124;
                    const x1 = 190 + rOuter * Math.cos(startRad);
                    const y1 = 190 + rOuter * Math.sin(startRad);
                    const x2 = 190 + rOuter * Math.cos(endRad);
                    const y2 = 190 + rOuter * Math.sin(endRad);
                    const x3 = 190 + rInner * Math.cos(endRad);
                    const y3 = 190 + rInner * Math.sin(endRad);
                    const x4 = 190 + rInner * Math.cos(startRad);
                    const y4 = 190 + rInner * Math.sin(startRad);
                    const isPrimary = idx % 2 === 0;

                    const slotRad = (centerDeg * Math.PI) / 180;
                    const sx = 190 + slotR * Math.cos(slotRad);
                    const sy = 190 + slotR * Math.sin(slotRad);

                    return (
                      <g key={`${petal.char}-${idx}`}>
                        <path
                          d={`M ${x4} ${y4} L ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} Z`}
                          fill={isPrimary ? p.petalPrimary : p.petalSecondary}
                          stroke={isPrimary ? p.petalPrimaryStroke : p.petalSecondaryStroke}
                          strokeWidth="1.8"
                        />
                        {/* Clean Dual Words & Pinyin on Outer Petals */}
                        <g transform={`rotate(${centerDeg + 90} 190 190)`}>
                          <text
                            x="190"
                            y="30"
                            textAnchor="middle"
                            fontSize="12.5"
                            fontWeight="800"
                            fill={isPrimary ? p.petalPrimaryText : p.petalSecondaryText}
                          >
                            {petal.words[0]} · {petal.words[1]}
                          </text>
                          <text
                            x="190"
                            y="46"
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="600"
                            fill={isPrimary ? p.petalPrimarySubText : p.petalSecondarySubText}
                          >
                            {petal.wordPinyins[0]} / {petal.wordPinyins[1]}
                          </text>
                        </g>

                        {/* Clean Pure-Typography Inner Slot: Pinyin + Large Kai Glyph */}
                        <g transform={`translate(${sx}, ${sy}) rotate(${centerDeg - windowDeg})`}>
                          <text
                            x="0"
                            y="-15"
                            textAnchor="middle"
                            fontSize="11.5"
                            fontWeight="700"
                            fill="#B45309"
                          >
                            {petal.pinyin}
                          </text>
                          <text
                            x="0"
                            y="18"
                            textAnchor="middle"
                            fontSize="36"
                            fontWeight="700"
                            className="font-kai"
                            fill={mode === 'stem-wheel' ? '#B91C1C' : '#0F172A'}
                          >
                            {petal.slotGlyph}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>

                {/* LAYER 2 (UPPER): REFINED MONTESSORI COVER DISC WITH TRANSPARENT CUTOUT WINDOW */}
                <g mask={`url(#${maskId})`} style={{ pointerEvents: 'none' }}>
                  <circle
                    cx="190"
                    cy="190"
                    r="126"
                    fill={p.cardFill}
                    stroke={p.cardStroke}
                    strokeWidth="2.8"
                  />
                  <circle
                    cx="190"
                    cy="190"
                    r="119"
                    fill="none"
                    stroke={p.cardStroke}
                    strokeWidth="1"
                    strokeOpacity="0.28"
                  />

                  {mode === 'radical-wheel' ? (
                    <>
                      <text
                        x="190"
                        y="98"
                        textAnchor="middle"
                        fontSize="12.5"
                        fontWeight="800"
                        fill={p.cardStroke}
                      >
                        {radical?.name} · 拼字转盘
                      </text>
                      <line
                        x1="126"
                        y1="106"
                        x2="254"
                        y2="106"
                        stroke={p.cardStroke}
                        strokeOpacity="0.18"
                        strokeWidth="1"
                      />

                      {/* Left Framed Watercolor Radical Origin Art (or Result Card fallback) */}
                      <rect
                        x="84"
                        y="146"
                        width="80"
                        height="88"
                        rx="13"
                        fill="#FFFFFF"
                        stroke={p.cardStroke}
                        strokeOpacity="0.32"
                        strokeWidth="1.4"
                      />
                      {radicalOriginImg ? (
                        <image
                          href={radicalOriginImg}
                          x="86"
                          y="148"
                          width="76"
                          height="84"
                          preserveAspectRatio="xMidYMid slice"
                          clipPath={`url(#${artClipId})`}
                        />
                      ) : (
                        <g>
                          <text
                            x="124"
                            y="167"
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight="700"
                            fill="#B45309"
                          >
                            {active.pinyin}
                          </text>
                          <text
                            x="124"
                            y="206"
                            textAnchor="middle"
                            fontSize="40"
                            fontWeight="700"
                            className="font-kai"
                            fill="#0F172A"
                          >
                            {active.char}
                          </text>
                          <text
                            x="124"
                            y="224"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="600"
                            fill="#475569"
                          >
                            {active.words[0]}
                          </text>
                        </g>
                      )}

                      {/* Fixed Vermilion Radical Hugging Right Window */}
                      <text
                        x="228"
                        y="204"
                        textAnchor="middle"
                        fontSize="44"
                        fontWeight="700"
                        className="font-kai"
                        fill="#B91C1C"
                      >
                        {radical?.symbol}
                      </text>

                      {/* Clean Bottom Meaning Caption */}
                      <rect
                        x="114"
                        y="268"
                        width="152"
                        height="24"
                        rx="12"
                        fill="#FFFFFF"
                        stroke={p.cardStroke}
                        strokeOpacity="0.32"
                        strokeWidth="1.2"
                      />
                      <text
                        x="190"
                        y="284"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill="#334155"
                      >
                        大多与{cleanMeaning}有关
                      </text>
                    </>
                  ) : (
                    <>
                      <text
                        x="190"
                        y="98"
                        textAnchor="middle"
                        fontSize="12.5"
                        fontWeight="800"
                        fill={p.cardStroke}
                      >
                        换偏旁转盘 · 母字「{stemData?.stem}」
                      </text>
                      <line
                        x1="126"
                        y1="106"
                        x2="254"
                        y2="106"
                        stroke={p.cardStroke}
                        strokeOpacity="0.18"
                        strokeWidth="1"
                      />

                      {/* Fixed Phonetic Stem Immediately Right of Left Cutout Window */}
                      <text
                        x="152"
                        y="204"
                        textAnchor="middle"
                        fontSize="44"
                        fontWeight="700"
                        className="font-kai"
                        fill="#0F172A"
                      >
                        {stemData?.stem}
                      </text>

                      {/* Clean Pure-Typography Result Card on Right */}
                      <rect
                        x="214"
                        y="146"
                        width="80"
                        height="88"
                        rx="13"
                        fill="#FFFFFF"
                        stroke={p.cardStroke}
                        strokeOpacity="0.32"
                        strokeWidth="1.4"
                      />
                      <text
                        x="254"
                        y="167"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill="#B45309"
                      >
                        {active.pinyin}
                      </text>
                      <text
                        x="254"
                        y="206"
                        textAnchor="middle"
                        fontSize="40"
                        fontWeight="700"
                        className="font-kai"
                        fill="#0F766E"
                      >
                        {active.char}
                      </text>
                      <text
                        x="254"
                        y="224"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="#475569"
                      >
                        {active.words[0]}
                      </text>

                      <rect
                        x="116"
                        y="268"
                        width="148"
                        height="24"
                        rx="12"
                        fill="#FFFFFF"
                        stroke={p.cardStroke}
                        strokeOpacity="0.32"
                        strokeWidth="1.2"
                      />
                      <text
                        x="190"
                        y="284"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill="#334155"
                      >
                        声旁母字：{stemData?.stem}（{stemData?.stemPinyin}）
                      </text>
                    </>
                  )}
                </g>

                {/* Crisp Pointer Triangle & Window Frame */}
                <polygon
                  points={`${holeCx},${holeCy - holeH / 2 - 3} ${holeCx - 6},${holeCy - holeH / 2 - 11} ${holeCx + 6},${holeCy - holeH / 2 - 11}`}
                  fill={p.cardStroke}
                  style={{ pointerEvents: 'none' }}
                />
                <rect
                  x={holeCx - holeW / 2}
                  y={holeCy - holeH / 2}
                  width={holeW}
                  height={holeH}
                  rx="11"
                  fill="none"
                  stroke={p.cardStroke}
                  strokeWidth="2"
                  style={{ pointerEvents: 'none' }}
                />
                {/* Clean Brass Brad Center Pin */}
                <circle
                  cx="190"
                  cy="190"
                  r="7"
                  fill="#FDE68A"
                  stroke="#B45309"
                  strokeWidth="1.8"
                  style={{ pointerEvents: 'none' }}
                />
              </svg>
            </div>

            {/* Spin Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => spinTo(step - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>向左转一格</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onSpeakText(`${active.char}，${active.words[0]}，${active.words[1]}。${active.mnemonic}`)
                }
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-90"
                style={{ backgroundColor: p.ribbonFill }}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>
                  朗读：{active.char}（{active.pinyin}）· {active.words.join(' / ')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => spinTo(step + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <span>向右转一格</span>
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* EXPLODED VIEW: UPPER COVER DISC (PART A) & LOWER PETAL DISC (PART B) */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid={`wheel-exploded-${mode}`}>
            <div className="rounded-xl border-2 border-dashed border-teal-300 bg-white p-3 space-y-2 text-center">
              <div className="flex items-center justify-between text-xs font-bold text-teal-900">
                <span>{compA.code}：{compA.name}</span>
                <span className="text-[10px] text-slate-500">单独满页打印</span>
              </div>
              <svg viewBox="0 0 220 220" className="w-[178px] h-[178px] mx-auto">
                <circle
                  cx="110"
                  cy="110"
                  r="96"
                  fill={p.cardFill}
                  stroke={p.cardStroke}
                  strokeWidth="2"
                  strokeDasharray="5 3"
                />
                <text x="110" y="38" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={p.cardStroke}>
                  {mode === 'radical-wheel' ? `${radical?.name} · 拼字转盘` : `母字：${stemData?.stem}`}
                </text>
                {mode === 'radical-wheel' ? (
                  <>
                    <text x="128" y="124" textAnchor="middle" fontSize="40" fontWeight="700" className="font-kai" fill="#B91C1C">
                      {radical?.symbol}
                    </text>
                    <rect x="150" y="80" width="40" height="60" rx="8" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1.8" strokeDasharray="4 3" />
                    <text x="170" y="108" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#DC2626">
                      ✂ 挖空窗
                    </text>
                    <text x="170" y="121" textAnchor="middle" fontSize="8" fill="#DC2626">
                      24×34mm
                    </text>
                  </>
                ) : (
                  <>
                    <rect x="30" y="80" width="40" height="60" rx="8" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1.8" strokeDasharray="4 3" />
                    <text x="50" y="108" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#DC2626">
                      ✂ 挖空窗
                    </text>
                    <text x="50" y="121" textAnchor="middle" fontSize="8" fill="#DC2626">
                      24×34mm
                    </text>
                    <text x="94" y="124" textAnchor="middle" fontSize="40" fontWeight="700" className="font-kai" fill="#0F172A">
                      {stemData?.stem}
                    </text>
                  </>
                )}
                <circle cx="110" cy="110" r="5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.5" />
              </svg>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-white p-3 space-y-2 text-center">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                <span>{compB.code}：{compB.name}</span>
                <span className="text-[10px] text-slate-500">单独满页打印</span>
              </div>
              <svg viewBox="0 0 220 220" className="w-[178px] h-[178px] mx-auto">
                {petals.map((petalItem, idx) => {
                  const deg = windowDeg + idx * stepAngle;
                  const sRad = ((deg - stepAngle / 2 + 2) * Math.PI) / 180;
                  const eRad = ((deg + stepAngle / 2 - 2) * Math.PI) / 180;
                  const rO = 102;
                  const rI = 68;
                  const x1 = 110 + rO * Math.cos(sRad);
                  const y1 = 110 + rO * Math.sin(sRad);
                  const x2 = 110 + rO * Math.cos(eRad);
                  const y2 = 110 + rO * Math.sin(eRad);
                  const x3 = 110 + rI * Math.cos(eRad);
                  const y3 = 110 + rI * Math.sin(eRad);
                  const x4 = 110 + rI * Math.cos(sRad);
                  const y4 = 110 + rI * Math.sin(sRad);
                  const gRad = (deg * Math.PI) / 180;
                  const gx = 110 + 46 * Math.cos(gRad);
                  const gy = 110 + 46 * Math.sin(gRad);
                  return (
                    <g key={petalItem.char}>
                      <path
                        d={`M ${x4} ${y4} L ${x1} ${y1} A ${rO} ${rO} 0 0 1 ${x2} ${y2} L ${x3} ${y3} Z`}
                        fill={idx % 2 === 0 ? p.petalPrimary : p.petalSecondary}
                        stroke={idx % 2 === 0 ? p.petalPrimaryStroke : p.petalSecondaryStroke}
                        strokeWidth="1.2"
                      />
                      <g transform={`translate(${gx}, ${gy}) rotate(${deg - windowDeg})`}>
                        <text x="0" y="-5" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#B45309">
                          {petalItem.pinyin}
                        </text>
                        <text
                          x="0"
                          y="10"
                          textAnchor="middle"
                          fontSize="16"
                          fontWeight="700"
                          className="font-kai"
                          fill={mode === 'stem-wheel' ? '#B91C1C' : '#0F172A'}
                        >
                          {petalItem.slotGlyph}
                        </text>
                      </g>
                    </g>
                  );
                })}
                <circle cx="110" cy="110" r="68" fill="none" stroke="#94A3B8" strokeDasharray="3 3" />
                <circle cx="110" cy="110" r="5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.5" />
              </svg>
              <p className="text-[11px] text-slate-600">{compB.dimensionSpec}</p>
            </div>
          </div>
        )}

        <p className="w-full text-xs text-slate-700 bg-[#FAF9F6] border border-slate-200/80 rounded-xl px-3.5 py-2.5 leading-relaxed">
          <strong className="text-slate-900">当前拼字：</strong>
          {active.char}（{active.pinyin}） · 组词：{active.words.join('、')} · {active.mnemonic}
        </p>
      </div>
    </div>
  );
};

/**
 * 2 & 3-PRINT) SEPARATE 1:1 FULL-SCALE A4 COMPONENT SHEETS FOR ROTARY WHEELS
 * - part-a: 组件 ① 上层有洞固定罩盘 (Exact 136mm diameter, cutout window 24×34mm at R=44mm, center ⊕)
 * - part-b: 组件 ② 下层花瓣旋转底盘 (Exact 182mm diameter, 6 inner slots at R=44mm, 6 outer word petals)
 */
export const RotaryWheelComponentPrintPage: React.FC<{
  mode: 'radical-wheel' | 'stem-wheel';
  componentRole: CraftComponentRole;
  radical?: RadicalItem;
  radicalEntries?: CraftComboEntry[];
  stemData?: StemWheelData;
  themeId?: CraftToyThemeId;
  customImages?: Record<string, string>;
  material: EpsonMaterialProfile;
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({
  mode,
  componentRole,
  radical,
  radicalEntries = [],
  stemData,
  themeId = 'auto-animal',
  customImages = {},
  material,
  pageIndex,
  totalPages,
  batchLabel,
}) => {
  const petals =
    mode === 'radical-wheel'
      ? radicalEntries.slice(0, 6).map((e) => ({
          char: e.char,
          pinyin: e.pinyin,
          slotGlyph: e.partner,
          words: e.words,
          wordPinyins: e.wordPinyins,
          radicalSymbol: radical?.symbol,
        }))
      : (stemData?.petals.slice(0, 6) ?? []).map((pItem) => ({
          char: pItem.char,
          pinyin: pItem.pinyin,
          slotGlyph: pItem.radicalSymbol,
          words: pItem.words,
          wordPinyins: pItem.wordPinyins,
          radicalSymbol: pItem.radicalSymbol,
        }));

  const count = Math.max(1, petals.length);
  const stepAngle = 360 / count;
  const windowDeg = mode === 'radical-wheel' ? 0 : 180;
  const theme = resolveCraftVisualTheme(themeId, radical, stemData?.stem);
  const p = theme.palette;
  const [compA, compB] = RADICAL_CRAFT_META[mode].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;
  const radicalOriginImg = radical ? customImages[makeIllustrationKey(radical.id, 'origin')] : undefined;
  const cleanMeaning = radical
    ? radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')
    : '';
  const printClipId = `wheel-print-art-clip-${mode}-${radical?.id ?? 'x'}-${pageIndex}`;
  const titleText =
    mode === 'radical-wheel'
      ? `${radical?.symbol} ${radical?.name} · 偏旁识字转盘（蒙氏纯文字版）`
      : `${stemData?.title ?? '换偏旁识字转盘'}（蒙氏纯文字版）`;

  return (
    <section
      className="print-page w-[210mm] min-w-[210mm] mx-auto rounded-lg border border-slate-300 bg-white px-[10mm] py-[9mm] shadow-sm flex flex-col justify-between min-h-[297mm] print:w-full print:min-w-0 print:px-0 print:py-0 print:min-h-[274mm]"
      data-testid={`craft-print-page-${mode}-${componentRole}`}
    >
      <div className="flex-1 flex flex-col gap-3">
        <EpsonPageMaterialBanner
          material={material}
          componentCode={activeComp.code}
          componentName={activeComp.name}
          dimensionSpec={activeComp.dimensionSpec}
          pageTitle={titleText}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />

        {componentRole === 'part-a' ? (
          /* COMPONENT ①: EXACT 136mm x 136mm MONTESSORI UPPER COVER DISC WITH 24×34mm WINDOW AT R=44mm */
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-2">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Scissors className="h-4 w-4 text-slate-600" />
              <span>
                沿外圆虚线剪下上层罩盘（实寸 Ø136mm），挖空红色单字窗（24×34mm），中心 ⊕ 扎孔
              </span>
            </div>

            <svg viewBox="0 0 140 140" style={{ width: '140mm', height: '140mm' }}>
              <defs>
                <clipPath id={printClipId}>
                  <rect x="20" y="51" width="32" height="38" rx="4" />
                </clipPath>
              </defs>
              <circle
                cx="70"
                cy="70"
                r="68"
                fill={p.cardFill}
                stroke="#334155"
                strokeWidth="0.7"
                strokeDasharray="2.5 1.5"
              />
              <circle
                cx="70"
                cy="70"
                r="64"
                fill="none"
                stroke={p.cardStroke}
                strokeWidth="0.5"
                strokeOpacity="0.35"
              />

              {mode === 'radical-wheel' ? (
                <>
                  <text x="70" y="21" textAnchor="middle" fontSize="6" fontWeight="800" fill={p.cardStroke}>
                    {radical?.name} · 拼字转盘
                  </text>
                  <line x1="40" y1="25" x2="100" y2="25" stroke={p.cardStroke} strokeOpacity="0.22" strokeWidth="0.4" />

                  {/* Left Watercolor Origin Thumbnail (or clean radical meaning frame) */}
                  <rect x="19" y="50" width="34" height="40" rx="4.5" fill="#FFFFFF" stroke={p.cardStroke} strokeOpacity="0.35" strokeWidth="0.5" />
                  {radicalOriginImg ? (
                    <image
                      href={radicalOriginImg}
                      x="20"
                      y="51"
                      width="32"
                      height="38"
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#${printClipId})`}
                    />
                  ) : (
                    <>
                      <text x="36" y="67" textAnchor="middle" fontSize="5" fontWeight="700" fill={p.cardStroke}>
                        {radical?.name}
                      </text>
                      <text x="36" y="77" textAnchor="middle" fontSize="4.2" fill="#475569">
                        与{cleanMeaning}有关
                      </text>
                    </>
                  )}

                  <text
                    x="86"
                    y="77"
                    textAnchor="middle"
                    fontSize="24"
                    fontWeight="700"
                    className="font-kai"
                    fill="#B91C1C"
                  >
                    {radical?.symbol}
                  </text>

                  <polygon points="114,51 111.5,46.5 116.5,46.5" fill={p.cardStroke} />
                  <rect
                    x="102"
                    y="53"
                    width="24"
                    height="34"
                    rx="3.5"
                    fill="#FFFFFF"
                    stroke="#DC2626"
                    strokeWidth="0.7"
                    strokeDasharray="2 1.2"
                  />
                  <text x="114" y="68" textAnchor="middle" fontSize="3.8" fontWeight="700" fill="#DC2626">
                    ✂ 挖空方窗
                  </text>
                  <text x="114" y="75" textAnchor="middle" fontSize="3.2" fill="#64748B">
                    24×34mm
                  </text>

                  <rect
                    x="30"
                    y="110"
                    width="80"
                    height="10.5"
                    rx="5.2"
                    fill="#FFFFFF"
                    stroke={p.cardStroke}
                    strokeOpacity="0.35"
                    strokeWidth="0.5"
                  />
                  <text x="70" y="116.8" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#334155">
                    大多与{cleanMeaning}有关
                  </text>
                </>
              ) : (
                <>
                  <text x="70" y="21" textAnchor="middle" fontSize="5.8" fontWeight="800" fill={p.cardStroke}>
                    换偏旁转盘 · 母字「{stemData?.stem}」
                  </text>
                  <line x1="38" y1="25" x2="102" y2="25" stroke={p.cardStroke} strokeOpacity="0.22" strokeWidth="0.4" />

                  <polygon points="26,51 23.5,46.5 28.5,46.5" fill={p.cardStroke} />
                  <rect
                    x="14"
                    y="53"
                    width="24"
                    height="34"
                    rx="3.5"
                    fill="#FFFFFF"
                    stroke="#DC2626"
                    strokeWidth="0.7"
                    strokeDasharray="2 1.2"
                  />
                  <text x="26" y="68" textAnchor="middle" fontSize="3.8" fontWeight="700" fill="#DC2626">
                    ✂ 挖空偏旁窗
                  </text>
                  <text x="26" y="75" textAnchor="middle" fontSize="3.2" fill="#64748B">
                    24×34mm
                  </text>

                  <text
                    x="54"
                    y="77"
                    textAnchor="middle"
                    fontSize="24"
                    fontWeight="700"
                    className="font-kai"
                    fill="#0F172A"
                  >
                    {stemData?.stem}
                  </text>

                  <rect
                    x="86"
                    y="56"
                    width="34"
                    height="28"
                    rx="4"
                    fill="#FFFFFF"
                    stroke={p.cardStroke}
                    strokeOpacity="0.35"
                    strokeWidth="0.5"
                  />
                  <text x="103" y="67.5" textAnchor="middle" fontSize="5" fontWeight="700" fill="#0F172A">
                    母字：{stemData?.stem}
                  </text>
                  <text x="103" y="76" textAnchor="middle" fontSize="4.6" fontWeight="600" fill="#0F766E">
                    ({stemData?.stemPinyin})
                  </text>

                  <rect x="34" y="110" width="72" height="10.5" rx="5.2" fill="#FFFFFF" stroke={p.cardStroke} strokeOpacity="0.35" strokeWidth="0.5" />
                  <text x="70" y="116.8" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#334155">
                    转动换偏旁 · 对比字义读音
                  </text>
                </>
              )}

              {/* Exact center brad pin crosshair ⊕ */}
              <circle cx="70" cy="70" r="3.2" fill="#FDE68A" stroke="#B45309" strokeWidth="0.6" />
              <line x1="67.8" y1="70" x2="72.2" y2="70" stroke="#B45309" strokeWidth="0.5" />
              <line x1="70" y1="67.8" x2="70" y2="72.2" stroke="#B45309" strokeWidth="0.5" />
            </svg>

            <div className="w-full max-w-[168mm] rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5 text-xs text-slate-700 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80">
                <span className="font-bold text-slate-900">
                  双层拼字转盘 1:1 装配指引（搭配组件②下层花瓣底盘）
                </span>
                <MillimeterCalibrationRuler />
              </div>
              <p className="text-[10.5px]">1. 沿外圆虚线剪下上层罩盘，用美工刀挖空红色虚线方窗（24×34mm）。</p>
              <p className="text-[10.5px]">2. 剪下「组件②下层花瓣底盘」，将两片圆盘中心 ⊕ 重合并穿入 1 枚 8mm 铜两脚钉即可旋转。</p>
              <p className="text-[10.5px]">3. 窗口中心与内圈字格轨距均为精确 <strong>R = 44mm</strong>，每转 60° 窗内正中呈现 1 个新部件，外圈对应双注音组词。</p>
            </div>
          </div>
        ) : (
          /* COMPONENT ②: EXACT 182mm x 182mm MONTESSORI LOWER PETAL BASE DISC */
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-2">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Scissors className="h-4 w-4 text-slate-600" />
              <span>
                沿花瓣外轮廓剪下下层旋转底盘（实寸 Ø182mm），中心 ⊕ 与组件①叠合穿两脚钉
              </span>
            </div>

            <svg viewBox="0 0 186 186" style={{ width: '186mm', height: '186mm' }}>
              {petals.map((petal, idx) => {
                const centerDeg = windowDeg + idx * stepAngle;
                const startRad = ((centerDeg - stepAngle / 2 + 1.5) * Math.PI) / 180;
                const endRad = ((centerDeg + stepAngle / 2 - 1.5) * Math.PI) / 180;
                const rOuter = 91;
                const rInner = 66;
                const x1 = 93 + rOuter * Math.cos(startRad);
                const y1 = 93 + rOuter * Math.sin(startRad);
                const x2 = 93 + rOuter * Math.cos(endRad);
                const y2 = 93 + rOuter * Math.sin(endRad);
                const x3 = 93 + rInner * Math.cos(endRad);
                const y3 = 93 + rInner * Math.sin(endRad);
                const x4 = 93 + rInner * Math.cos(startRad);
                const y4 = 93 + rInner * Math.sin(startRad);
                const isPrimary = idx % 2 === 0;

                const slotRad = (centerDeg * Math.PI) / 180;
                const sx = 93 + 44 * Math.cos(slotRad);
                const sy = 93 + 44 * Math.sin(slotRad);

                return (
                  <g key={`${petal.char}-${idx}`}>
                    <path
                      d={`M ${x4} ${y4} L ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} Z`}
                      fill={isPrimary ? p.petalPrimary : p.petalSecondary}
                      stroke="#475569"
                      strokeWidth="0.6"
                      strokeDasharray="2 1"
                    />
                    <g transform={`rotate(${centerDeg + 90} 93 93)`}>
                      <text
                        x="93"
                        y="13"
                        textAnchor="middle"
                        fontSize="6"
                        fontWeight="800"
                        fill={isPrimary ? p.petalPrimaryText : p.petalSecondaryText}
                      >
                        {petal.words[0]} · {petal.words[1]}
                      </text>
                      <text
                        x="93"
                        y="20"
                        textAnchor="middle"
                        fontSize="4"
                        fontWeight="600"
                        fill={isPrimary ? p.petalPrimarySubText : p.petalSecondarySubText}
                      >
                        {petal.wordPinyins[0]} / {petal.wordPinyins[1]}
                      </text>
                    </g>

                    {/* Clean Pure-Typography Inner Slot at Exact R=44mm */}
                    <g transform={`translate(${sx}, ${sy}) rotate(${centerDeg - windowDeg})`}>
                      <text
                        x="0"
                        y="-7.5"
                        textAnchor="middle"
                        fontSize="4.8"
                        fontWeight="700"
                        fill="#B45309"
                      >
                        {petal.pinyin}
                      </text>
                      <text
                        x="0"
                        y="8.5"
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="700"
                        className="font-kai"
                        fill={mode === 'stem-wheel' ? '#B91C1C' : '#0F172A'}
                      >
                        {petal.slotGlyph}
                      </text>
                    </g>
                  </g>
                );
              })}

              <circle
                cx="93"
                cy="93"
                r="66"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="0.5"
                strokeDasharray="1.8 1.8"
              />
              <circle cx="93" cy="93" r="3.2" fill="#FDE68A" stroke="#B45309" strokeWidth="0.6" />
              <line x1="90.8" y1="93" x2="95.2" y2="93" stroke="#B45309" strokeWidth="0.5" />
              <line x1="93" y1="90.8" x2="93" y2="95.2" stroke="#B45309" strokeWidth="0.5" />
            </svg>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
        <span>{activeComp.cutTip}</span>
        <span className="font-semibold text-slate-700">
          字趣启蒙 · 蒙氏图解 · {activeComp.code}（100% 实际比例打印）
        </span>
      </div>
    </section>
  );
};

/* ============================================================================
 * 4) 偏旁翻翻洞洞猜字板 — COMPONENT ① CARTOON HINGED DOOR COVER + COMPONENT ② ALIGNED ANSWER BOARD
 * ============================================================================ */

export const FlipPeekInteractivePreview: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  themeId?: CraftToyThemeId;
  soundEnabled?: boolean;
  onSpeakText: (text: string) => void;
}> = ({ radical, entries, themeId = 'auto-animal', soundEnabled = true, onSpeakText }) => {
  const [viewMode, setViewMode] = useState<'assembled' | 'exploded'>('assembled');
  const [flippedMap, setFlippedMap] = useState<Record<string, boolean>>({});
  const items = entries.slice(0, 6);
  const theme = resolveCraftVisualTheme(themeId, radical);
  const p = theme.palette;
  const [compA, compB] = RADICAL_CRAFT_META['flip-peek'].components;

  return (
    <div className="space-y-3" data-testid="craft-flip-peek-preview">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3.5 shadow-xs">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="先读算式和线索猜一猜，再点击翻开小门核对汉字和组词"
        />

        {viewMode === 'assembled' ? (
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div
              className="px-4 py-2.5 flex items-center justify-between text-xs font-bold"
              style={{ backgroundColor: p.ribbonFill, color: p.ribbonText }}
            >
              <span>
                {radical.symbol} {radical.name} · 偏旁线索翻翻猜字板
              </span>
              <span className="text-[11px] opacity-90 hidden sm:inline">
                顶部粘合条 · 点击任意小门翻开核对
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-3.5 bg-[#FAF9F5]">
              {items.map((entry, idx) => {
                const open = Boolean(flippedMap[entry.char]);
                return (
                  <button
                    key={entry.char}
                    type="button"
                    data-testid={`flip-peek-door-${idx}`}
                    onClick={() => {
                      setFlippedMap((prev) => ({ ...prev, [entry.char]: !open }));
                      playCraftToySound(themeId, 'flip', soundEnabled);
                      if (!open) {
                        onSpeakText(`${entry.char}，${entry.words[0]}。${entry.mnemonic}`);
                      }
                    }}
                    className="relative h-[160px] rounded-xl text-left cursor-pointer"
                    style={{ perspective: '800px' }}
                  >
                    {/* LOWER LAYER: COMPONENT ② CLEAN MONTESSORI ANSWER CELL */}
                    <div
                      className="absolute inset-0 rounded-xl border-2 bg-white p-3 flex flex-col justify-between"
                      style={{ borderColor: p.cardStroke }}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-slate-500">答案 #{idx + 1}</span>
                        <span className="text-[#B45309] font-bold">{entry.pinyin}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-kai text-4xl font-bold text-slate-900 leading-none shrink-0">
                          {entry.char}
                        </span>
                        <div className="text-[11px] space-y-1 min-w-0 flex-1">
                          <div className="font-bold text-slate-900 leading-tight">
                            {entry.words.join(' · ')}
                          </div>
                          <div className="text-slate-600 line-clamp-2 leading-snug">
                            {entry.mnemonic}
                          </div>
                        </div>
                      </div>
                      <div className="text-[10.5px] text-teal-700 font-medium">再点一次合上翻门</div>
                    </div>

                    {/* UPPER LAYER: COMPONENT ① CLEAN HINGED CLUE DOOR */}
                    <div
                      className="absolute inset-0 rounded-xl border p-3 flex flex-col justify-between shadow-xs transition-transform duration-500"
                      style={{
                        backgroundColor: p.doorFill,
                        borderColor: `${p.cardStroke}70`,
                        transformOrigin: 'left center',
                        transform: open ? 'rotateY(-112deg)' : 'rotateY(0deg)',
                        backfaceVisibility: 'hidden',
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-600">线索卡片 #{idx + 1}</span>
                        <span className="font-semibold" style={{ color: p.cardStroke }}>
                          点此翻开 →
                        </span>
                      </div>
                      <div className="text-center font-kai text-3xl font-bold text-slate-900">
                        <span className="text-[#B91C1C]">{radical.symbol}</span> + {entry.partner} = ？
                      </div>
                      <p className="text-[11px] text-slate-700 bg-white/90 rounded-lg px-2.5 py-1.5 line-clamp-2 leading-snug">
                        线索：{entry.mnemonic.replaceAll(entry.char, '□')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="flip-peek-exploded-view">
            <div className="rounded-xl border-2 border-dashed border-amber-300 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-amber-900">{compA.code}：{compA.name}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {items.map((e) => (
                  <div
                    key={e.char}
                    className="rounded-lg border-2 border-dashed border-red-400 border-l-slate-400 p-2 text-center flex flex-col items-center gap-1"
                    style={{ backgroundColor: p.doorFill }}
                  >
                    <div className="font-kai text-lg font-bold text-slate-900">
                      <span className="text-[#B91C1C]">{radical.symbol}</span>+{e.partner}=?
                    </div>
                    <div className="text-[9px] text-red-600 font-semibold">✂ 剪开三边成翻门</div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            <div className="rounded-xl border-2 border-dashed border-teal-300 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-teal-900">{compB.code}：{compB.name}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {items.map((e) => (
                  <div
                    key={e.char}
                    className="rounded-lg border border-teal-300 bg-teal-50/35 p-2 flex items-center justify-center gap-2"
                  >
                    <span className="font-kai text-2xl font-bold text-slate-900">{e.char}</span>
                    <div className="text-left text-[9.5px]">
                      <div className="font-bold text-[#B45309]">{e.pinyin}</div>
                      <div className="text-slate-700">{e.words[0]}</div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-600">{compB.dimensionSpec}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const FlipPeekComponentPrintPage: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  themeId?: CraftToyThemeId;
  material: EpsonMaterialProfile;
  componentRole: CraftComponentRole;
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({
  radical,
  entries,
  themeId = 'auto-animal',
  material,
  componentRole,
  pageIndex,
  totalPages,
  batchLabel,
}) => {
  const items = entries.slice(0, 6);
  const theme = resolveCraftVisualTheme(themeId, radical);
  const p = theme.palette;
  const [compA, compB] = RADICAL_CRAFT_META['flip-peek'].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;

  return (
    <section
      className="print-page w-[210mm] min-w-[210mm] mx-auto rounded-lg border border-slate-300 bg-white px-[10mm] py-[9mm] shadow-sm flex flex-col justify-between min-h-[297mm] print:w-full print:min-w-0 print:px-0 print:py-0 print:min-h-[274mm]"
      data-testid={`craft-print-page-flip-peek-${componentRole}`}
    >
      <div className="flex-1 flex flex-col gap-3 items-center">
        <div className="w-full">
          <EpsonPageMaterialBanner
            material={material}
            componentCode={activeComp.code}
            componentName={activeComp.name}
            dimensionSpec={activeComp.dimensionSpec}
            pageTitle={`${radical.symbol} ${radical.name} · 偏旁线索翻翻猜字板`}
            pageIndex={pageIndex}
            totalPages={totalPages}
            batchLabel={batchLabel}
          />
        </div>

        {/* Exact 180mm x 226mm aligned board (same outer & cell coordinates on both Part A & Part B!) */}
        <div
          className="border-[0.65mm] border-dashed border-slate-600 rounded-xl overflow-hidden flex flex-col bg-white"
          style={{ width: '180mm', height: '226mm' }}
        >
          {/* Exact 14mm Top Alignment & Glue Strip */}
          <div
            className="shrink-0 px-3.5 flex items-center justify-between border-b-[0.55mm] border-dashed text-xs font-bold"
            style={
              componentRole === 'part-a'
                ? {
                    height: '14mm',
                    backgroundColor: p.ribbonFill,
                    borderColor: p.cardStroke,
                    color: p.ribbonText,
                  }
                : {
                    height: '14mm',
                    backgroundColor: '#FEF2F2',
                    borderColor: '#DC2626',
                    color: '#991B1B',
                  }
            }
          >
            <span>
              {componentRole === 'part-a'
                ? '▲ 顶部涂胶粘合条（与组件②底板顶部红框对齐粘牢）'
                : '▲ 涂胶对齐区（请将组件①上层翻门盖板顶部贴齐此框）'}
            </span>
            <span>
              {radical.symbol} {radical.name} · 蒙氏图解 · {activeComp.code}
            </span>
          </div>

          {/* Exact 2x3 Aligned Grid (6 cells x 86mm x 66mm) */}
          <div className="flex-1 grid grid-cols-2 grid-rows-3 gap-[3mm] p-[3mm]">
            {items.map((entry, idx) =>
              componentRole === 'part-a' ? (
                <div
                  key={`${entry.char}-${idx}`}
                  className="rounded-lg p-3 flex flex-col justify-between relative"
                  style={{
                    backgroundColor: p.doorFill,
                    borderTop: '0.65mm dashed #DC2626',
                    borderRight: '0.65mm dashed #DC2626',
                    borderBottom: '0.65mm dashed #DC2626',
                    borderLeft: '0.85mm dotted #475569',
                  }}
                >
                  <div className="flex items-center justify-between text-[9px] font-semibold">
                    <span className="text-slate-600">← 折痕勿剪 · 第 {idx + 1} 题</span>
                    <span className="text-red-600">✂ 剪红虚线三边</span>
                  </div>
                  <div className="text-center font-kai text-[42px] font-bold text-slate-900 leading-none">
                    <span className="text-[#B91C1C]">{radical.symbol}</span> + {entry.partner} = ？
                  </div>
                  <div className="text-[9.5px] text-slate-700 leading-snug bg-white/90 rounded px-2.5 py-1.5 border border-slate-200/80">
                    字义线索：{entry.mnemonic.replaceAll(entry.char, '□')}
                  </div>
                </div>
              ) : (
                <div
                  key={`${entry.char}-${idx}`}
                  className="border-[0.55mm] rounded-lg p-3 flex flex-col justify-between bg-white"
                  style={{ borderColor: `${p.cardStroke}80` }}
                >
                  <div className="flex items-center justify-between text-[9.5px] font-semibold">
                    <span className="text-slate-500">答案揭晓 #{idx + 1}</span>
                    <span className="text-xs font-bold text-[#B45309]">{entry.pinyin}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-[20mm] h-[22mm] rounded-lg border bg-[#FAF9F6] flex items-center justify-center shrink-0"
                      style={{ borderColor: `${p.cardStroke}55` }}
                    >
                      <span className="font-kai text-[48px] font-bold text-slate-900 leading-none">
                        {entry.char}
                      </span>
                    </div>
                    <div className="space-y-1 text-[10.5px] min-w-0">
                      <div className="font-bold text-slate-900">{entry.words.join(' · ')}</div>
                      <div className="text-[9.5px] text-slate-600 leading-snug">{entry.mnemonic}</div>
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-500">□ 会读  □ 会组词</div>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
        <span>{activeComp.cutTip}</span>
        <span className="font-semibold text-slate-700">
          字趣启蒙 · 蒙氏图解 · {activeComp.code}
        </span>
      </div>
    </section>
  );
};

/* ============================================================================
 * 5) 冰箱磁贴 / 不干胶拼字套装 — COMPONENT ① MONTESSORI PLAY BOARD + COMPONENT ② PURE-TYPOGRAPHY TILES
 * ============================================================================ */

export const MagnetStickerInteractivePreview: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  themeId?: CraftToyThemeId;
  soundEnabled?: boolean;
  partAMaterial: EpsonMaterialProfile;
  partBMaterial: EpsonMaterialProfile;
  onSpeakText: (text: string) => void;
}> = ({
  radical,
  entries,
  themeId = 'auto-animal',
  soundEnabled = true,
  partAMaterial,
  partBMaterial,
  onSpeakText,
}) => {
  const [viewMode, setViewMode] = useState<'assembled' | 'exploded'>('assembled');
  const tileEntries = entries.slice(0, 8);
  const [pickedPartner, setPickedPartner] = useState<string>(tileEntries[0]?.partner ?? '');
  const [dragOverSlot, setDragOverSlot] = useState(false);
  const matchedIdx = Math.max(
    0,
    tileEntries.findIndex((e) => e.partner === pickedPartner)
  );
  const matched = tileEntries[matchedIdx] ?? tileEntries[0];
  const theme = resolveCraftVisualTheme(themeId, radical);
  const p = theme.palette;
  const [compA, compB] = RADICAL_CRAFT_META['magnet-sticker'].components;

  const selectTile = (entry: CraftComboEntry) => {
    setPickedPartner(entry.partner);
    playCraftToySound(themeId, 'snap', soundEnabled);
    onSpeakText(`${entry.char}，${entry.words[0]}。${entry.mnemonic}`);
  };

  return (
    <div className="space-y-3" data-testid="craft-magnet-sticker-preview">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3.5 shadow-xs">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="拖入或点击下方「部件字块」，与朱红偏旁组合新字并朗读组词"
        />

        {viewMode === 'assembled' ? (
          <div className="space-y-4">
            {/* COMPONENT ① MONTESSORI PLAY BOARD DOCK */}
            <div className="rounded-2xl border border-slate-200 bg-[#FAF9F5] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900">
                    {radical.symbol} {radical.name} · 蒙氏拼字任务底板
                  </div>
                  <div className="text-[11px] text-slate-500">
                    组件 ① 底板（{partAMaterial.shortName}）· 左朱红偏旁 + 右墨色部件
                  </div>
                </div>
                {matched && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${matched.char}，${matched.words[0]}。${matched.mnemonic}`)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: p.ribbonFill }}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>朗读「{matched.char}」</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 py-1">
                <div className="w-[82px] h-[94px] sm:w-[90px] sm:h-[100px] rounded-xl border-2 border-[#B91C1C] bg-red-50/70 flex flex-col items-center justify-center">
                  <span className="text-[10px] font-semibold text-[#B91C1C]">朱红偏旁</span>
                  <span className="font-kai text-4xl font-bold text-[#B91C1C] leading-none mt-1">
                    {radical.symbol}
                  </span>
                </div>
                <span className="text-xl font-bold text-slate-400">+</span>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverSlot(true);
                  }}
                  onDragLeave={() => setDragOverSlot(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverSlot(false);
                    const partner = e.dataTransfer.getData('text/plain');
                    const hit = tileEntries.find((item) => item.partner === partner);
                    if (hit) selectTile(hit);
                  }}
                  className={`w-[86px] h-[94px] sm:w-[94px] sm:h-[100px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${
                    dragOverSlot ? 'scale-105' : ''
                  }`}
                  style={{
                    borderColor: dragOverSlot ? p.ribbonFill : p.cardStroke,
                    backgroundColor: dragOverSlot ? p.cardFill : '#FFFFFF',
                  }}
                >
                  <span className="text-[10.5px] font-bold text-[#B45309] leading-none">
                    {matched?.pinyin}
                  </span>
                  <span className="font-kai text-4xl font-bold text-slate-900 leading-none mt-1">
                    {matched?.partner}
                  </span>
                </div>
                <span className="text-xl font-bold text-slate-400">=</span>

                {matched && (
                  <div
                    className="min-w-[164px] sm:min-w-[188px] h-[94px] sm:h-[100px] rounded-xl border-2 bg-white px-4 flex items-center justify-center gap-3.5"
                    style={{ borderColor: p.cardStroke }}
                    data-testid="magnet-hero-transformation"
                  >
                    <span className="font-kai text-5xl font-bold text-slate-900 leading-none">
                      {matched.char}
                    </span>
                    <div className="flex flex-col items-start">
                      <span className="text-xs font-bold text-[#B45309]">{matched.pinyin}</span>
                      <span className="text-sm font-bold text-slate-900 mt-0.5">
                        {matched.words[0]}
                      </span>
                      <span className="text-[10.5px] text-slate-500">{matched.words[1]}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* COMPONENT ② DRAGGABLE / CLICKABLE PURE-TYPOGRAPHY MAGNET TILES */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-700">
                组件 ② 可移动部件字块（{partBMaterial.shortName} · 拖入上方虚线槽或点击拼字）：
              </div>
              <div className="grid grid-cols-4 gap-2 max-w-[440px] mx-auto">
                {tileEntries.map((entry, idx) => {
                  const isActive = matched?.char === entry.char;
                  return (
                    <button
                      key={entry.char}
                      type="button"
                      draggable
                      data-testid={`magnet-tile-${idx}`}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', entry.partner);
                      }}
                      onClick={() => selectTile(entry)}
                      className={`h-[80px] rounded-xl border-2 px-1.5 py-1.5 flex flex-col items-center justify-between transition-all cursor-grab active:cursor-grabbing ${
                        isActive ? 'shadow-sm scale-[1.02]' : 'bg-white hover:border-slate-400'
                      }`}
                      style={
                        isActive
                          ? { borderColor: p.cardStroke, backgroundColor: p.cardFill }
                          : { borderColor: '#CBD5E1', backgroundColor: '#FFFFFF' }
                      }
                    >
                      <span className="text-[10px] font-bold text-[#B45309] leading-none">
                        {entry.pinyin}
                      </span>
                      <span className="font-kai text-2xl font-bold text-slate-900 leading-none">
                        {entry.partner}
                      </span>
                      <span className="text-[9.5px] font-medium text-slate-500 leading-none truncate max-w-full">
                        {entry.words[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="magnet-exploded-view">
            <div className="rounded-xl border-2 border-dashed border-teal-300 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-teal-900">
                {compA.code}：{compA.name}（{partAMaterial.shortName}）
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#FAF9F5] p-3 flex items-center justify-center gap-2">
                <div className="w-12 h-12 rounded-lg border-2 border-dashed border-red-400 bg-white flex items-center justify-center text-[9.5px] text-red-700 font-bold text-center leading-tight">
                  朱红偏旁槽
                </div>
                <span>+</span>
                <div className="w-12 h-12 rounded-lg border-2 border-dashed border-slate-500 bg-white flex items-center justify-center text-[9.5px] text-slate-700 font-bold text-center leading-tight">
                  墨色部件槽
                </div>
                <span>=</span>
                <div
                  className="w-16 h-12 rounded-lg border flex items-center justify-center text-[9.5px] text-slate-900 font-bold text-center leading-tight px-1"
                  style={{ backgroundColor: p.cardFill, borderColor: p.cardStroke }}
                >
                  拼字展示区
                </div>
              </div>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            <div className="rounded-xl border-2 border-dashed border-blue-300 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-blue-900">
                {compB.code}：{compB.name}（{partBMaterial.shortName}）
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center py-1">
                <span className="w-11 h-11 rounded-lg border-2 border-dashed border-[#B91C1C] bg-red-50 font-kai text-xl font-bold text-[#B91C1C] flex items-center justify-center">
                  {radical.symbol}
                </span>
                {tileEntries.slice(0, 5).map((e) => (
                  <span
                    key={e.char}
                    className="w-11 h-11 rounded-lg border-2 border-dashed border-slate-400 bg-white flex flex-col items-center justify-center"
                  >
                    <span className="text-[8px] font-bold text-[#B45309] leading-none">{e.pinyin}</span>
                    <span className="font-kai text-base font-bold text-slate-900 leading-none mt-0.5">
                      {e.partner}
                    </span>
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-slate-600">{compB.dimensionSpec}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const MagnetStickerComponentPrintPage: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  themeId?: CraftToyThemeId;
  material: EpsonMaterialProfile;
  componentRole: CraftComponentRole;
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({
  radical,
  entries,
  themeId = 'auto-animal',
  material,
  componentRole,
  pageIndex,
  totalPages,
  batchLabel,
}) => {
  const theme = resolveCraftVisualTheme(themeId, radical);
  const p = theme.palette;
  const partnerItems = entries.slice(0, 8);
  const [compA, compB] = RADICAL_CRAFT_META['magnet-sticker'].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;

  return (
    <section
      className="print-page w-[210mm] min-w-[210mm] mx-auto rounded-lg border border-slate-300 bg-white px-[10mm] py-[9mm] shadow-sm flex flex-col justify-between min-h-[297mm] print:w-full print:min-w-0 print:px-0 print:py-0 print:min-h-[274mm]"
      data-testid={`craft-print-page-magnet-sticker-${componentRole}`}
    >
      <div className="flex-1 flex flex-col gap-4">
        <EpsonPageMaterialBanner
          material={material}
          componentCode={activeComp.code}
          componentName={activeComp.name}
          dimensionSpec={activeComp.dimensionSpec}
          pageTitle={`${radical.symbol} ${radical.name} · 蒙氏磁贴拼字套装`}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />

        {componentRole === 'part-a' ? (
          /* COMPONENT ①: MONTESSORI PLAY MAT & DOCKING SLOTS (44x44mm slots matching 40x40mm tiles!) */
          <div className="flex-1 flex flex-col justify-between gap-4 py-1">
            <div
              className="rounded-2xl border-[0.7mm] p-5 space-y-4 bg-[#FAF9F5]"
              style={{ borderColor: `${p.cardStroke}80` }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-bold text-slate-900">
                    {radical.symbol} {radical.name} · 蒙氏磁贴拼字底板
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    把「组件② 软磁/贴纸字块」放进下方 44×44mm 凹槽，组合新字并读出组词
                  </div>
                </div>
                <span
                  className="rounded-lg px-2.5 py-1 text-xs font-bold"
                  style={{ backgroundColor: p.ribbonFill, color: p.ribbonText }}
                >
                  组件 ① 底板
                </span>
              </div>

              {[1, 2].map((rowNum) => (
                <div
                  key={rowNum}
                  className="rounded-xl bg-white border border-slate-200 p-4 flex items-center justify-around"
                >
                  <div
                    className="rounded-xl border-[0.65mm] border-dashed border-[#B91C1C] bg-red-50/35 flex flex-col items-center justify-center text-center"
                    style={{ width: '44mm', height: '44mm' }}
                  >
                    <span className="text-[11px] font-bold text-[#B91C1C]">朱红偏旁槽</span>
                    <span className="text-[9.5px] text-slate-500 mt-1">放入「{radical.symbol}」字块</span>
                  </div>

                  <span className="text-3xl font-bold text-slate-400">+</span>

                  <div
                    className="rounded-xl border-[0.65mm] border-dashed flex flex-col items-center justify-center text-center bg-slate-50/40"
                    style={{
                      width: '44mm',
                      height: '44mm',
                      borderColor: p.cardStroke,
                    }}
                  >
                    <span className="text-[11px] font-bold text-slate-800">墨色部件槽</span>
                    <span className="text-[9.5px] text-slate-500 mt-1">放入 40×40mm 部件块</span>
                  </div>

                  <span className="text-3xl font-bold text-slate-400">=</span>

                  <div
                    className="rounded-xl border-[0.65mm] flex flex-col items-center justify-center text-center px-2"
                    style={{
                      width: '44mm',
                      height: '44mm',
                      borderColor: `${p.cardStroke}80`,
                      backgroundColor: p.cardFill,
                    }}
                  >
                    <span className="text-xs font-bold text-slate-900">拼字展示区</span>
                    <span className="text-[10px] text-slate-600 mt-1">读出新字并组 1 个词</span>
                    <span className="text-base text-amber-500 mt-2">☆ ☆ ☆</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-900">
                  亲子听写拼字打卡单（家长读词语，孩子用组件②字块在上方拼出对应汉字后打勾）：
                </span>
                <MillimeterCalibrationRuler />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {partnerItems.slice(0, 6).map((e, i) => (
                  <div
                    key={e.char}
                    className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-teal-800">第 {i + 1} 题</span>
                      <strong className="text-slate-900">{e.words[0]}</strong>
                      <span className="text-[10.5px] text-slate-500">（{e.pinyin}）</span>
                    </div>
                    <span className="text-slate-400 text-[11px] shrink-0">□ 已拼出</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* COMPONENT ②: EXACT 40x40mm PURE-TYPOGRAPHY MAGNET / STICKER TILES */
          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#B91C1C] flex items-center gap-1.5">
                <Scissors className="h-3.5 w-3.5" />
                <span>一、朱红偏旁字块 × 4（每块 40×40mm，精准落入组件①凹槽）</span>
              </div>
              <div className="grid grid-cols-4 gap-3 justify-items-center">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border-[0.65mm] border-dashed border-[#B91C1C] bg-red-50/40 flex flex-col items-center justify-center relative overflow-hidden"
                    style={{ width: '40mm', height: '40mm' }}
                  >
                    <div className="absolute top-0 inset-x-0 h-[1.8mm] bg-[#B91C1C]/75" />
                    <span className="text-[9.5px] font-bold text-[#B91C1C] mt-1">{radical.name}</span>
                    <span className="font-kai text-[54px] font-bold text-[#B91C1C] leading-none my-0.5">
                      {radical.symbol}
                    </span>
                    <span className="text-[8.5px] text-slate-500">{radical.meaningTag}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Scissors className="h-3.5 w-3.5" />
                <span>二、墨色楷体部件字块 × {partnerItems.length}（每块 40×40mm · 拼音 + 大号楷体 + 组词提示）</span>
              </div>
              <div className="grid grid-cols-4 gap-3 justify-items-center">
                {partnerItems.map((entry, idx) => (
                  <div
                    key={`${entry.char}-${idx}`}
                    className="rounded-xl border-[0.65mm] border-dashed border-slate-500 bg-white flex flex-col items-center justify-between py-[2.5mm] px-1 relative overflow-hidden"
                    style={{ width: '40mm', height: '40mm' }}
                  >
                    <span className="text-[10.5px] font-bold text-[#B45309] leading-none">
                      {entry.pinyin}
                    </span>
                    <span className="font-kai text-[46px] font-bold text-slate-900 leading-none">
                      {entry.partner}
                    </span>
                    <div className="flex flex-col items-center gap-[0.8mm]">
                      <div className="w-[14mm] h-px bg-slate-200" />
                      <span className="text-[8.5px] font-semibold text-slate-600 leading-none">
                        {entry.words[0]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 bg-[#FAF9F6] p-3 flex items-center justify-between">
              <span className="text-xs text-slate-800 font-semibold">
                剪下右侧奖励星标，孩子每独立拼对 2 个新字贴 1 颗在底板上鼓励：
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {['拼字小能手', '组词小达人', '声音最响亮', '认字大丰收'].map((badge) => (
                  <div
                    key={badge}
                    className="w-[16mm] h-[16mm] rounded-full border-[0.55mm] border-dashed bg-white flex items-center justify-center text-[8px] font-bold text-slate-800 text-center leading-tight px-1"
                    style={{ borderColor: p.cardStroke }}
                  >
                    ★<br />{badge}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
        <span>{activeComp.cutTip} · {material.dryTip}</span>
        <span className="font-semibold text-slate-700">
          字趣启蒙 · 蒙氏图解 · {activeComp.code}
        </span>
      </div>
    </section>
  );
};
