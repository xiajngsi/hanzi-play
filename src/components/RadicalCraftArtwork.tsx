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
  type StemWheelData,
} from '../utils/radicalCraftEngine';
import {
  resolveCraftVisualTheme,
  resolveSlotCostumes,
  type CraftToyThemeId,
} from '../utils/craftThemeEngine';
import { playCraftToySound } from '../utils/craftSoundFx';
import {
  CraftMascotSvg,
  SwappingCostumeHeadGroup,
  SwappingCostumeHeadSvg,
} from './CraftCartoonArt';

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
 * Refined unboxed story caption strip linking the toy character to the Chinese radical's meaning
 */
const MascotStoryRibbon: React.FC<{
  mascotName: string;
  mascotLine: string;
  costumeLabel?: string;
  costumeAccent?: string;
  ribbonFill: string;
  stageBg: string;
  cardStroke: string;
}> = ({ mascotName, mascotLine, costumeLabel, cardStroke }) => (
  <div
    className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-slate-200/80 bg-[#FAF9F6] px-3.5 py-2 text-xs text-slate-700"
    data-testid="craft-costume-story-ribbon"
  >
    <span className="font-semibold" style={{ color: cardStroke }}>
      {mascotName}
    </span>
    {costumeLabel && (
      <>
        <span className="text-slate-300" aria-hidden="true">·</span>
        <span className="font-medium text-slate-600">{costumeLabel}</span>
      </>
    )}
    <span className="text-slate-300" aria-hidden="true">·</span>
    <span className="text-slate-600 leading-snug">{mascotLine}</span>
  </div>
);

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
  onSpeakText: (text: string) => void;
}> = ({ radical, entries, themeId = 'auto-animal', soundEnabled = true, onSpeakText }) => {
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
  const costumes = resolveSlotCostumes(
    stripItems.map((e) => ({ char: e.char, word: e.words[0], radicalSymbol: radical.symbol }))
  );
  const activeCostume = costumes[safeIdx];

  // Refined SVG geometry (viewBox 600 x 304):
  // Card occupies x=144..456 (w=312), y=20..284 (h=264).
  // Unified recessed cutout window shows the swapping character head (top) + pinyin & Kai partner glyph (bottom).
  const hole =
    layout === 'enclosure'
      ? { x: 264, y: 98, w: 72, h: 132 }
      : layout === 'top-bottom'
        ? { x: 264, y: 106, w: 72, h: 126 }
        : { x: 306, y: 84, w: 74, h: 140 };

  const holeCenterX = hole.x + hole.w / 2;
  const stripY = hole.y - 2;
  const stripH = hole.h + 4;
  // Strictly CELL_W (86) > hole.w (74) so ONLY ONE character + glyph ever appears inside the cutout window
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

  if (!active || !activeCostume) return null;

  const cleanMeaning = radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '');

  return (
    <div className="space-y-3" data-testid="craft-pull-strip-preview">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="左右拖动纸条，观察洞口里角色换装并拼出新字"
        />

        <MascotStoryRibbon
          mascotName={theme.mascotName}
          costumeLabel={activeCostume.label}
          costumeAccent={activeCostume.accentHex}
          mascotLine={activeCostume.reactionLine}
          ribbonFill={p.ribbonFill}
          stageBg={p.stageBg}
          cardStroke={p.cardStroke}
        />

        {viewMode === 'assembled' ? (
          <>
            {/* REFINED 2-LAYER PAPER-CRAFT CUTOUT CARD + SOFTLY VEILED SLIDING STRIP */}
            <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F8F7F4] p-2">
              <svg
                ref={svgRef}
                viewBox="0 0 600 304"
                className="w-full h-auto block select-none"
                style={{ touchAction: 'none' }}
                aria-label="偏旁卡通变脸抽拉卡可拖动互动预览"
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

                  {/* 6 clean cells: circular pastel medallion + mascot head + pinyin + Kai glyph (ZERO noisy pills!) */}
                  {stripItems.map((entry, idx) => {
                    const cellX = HANDLE_W + idx * CELL_W;
                    const cellCenter = cellX + CELL_W / 2;
                    const cellCostume = costumes[idx];
                    const pinyinY = stripH - 55;
                    const glyphBaseline = stripH - 14;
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

                        {/* Soft circular backdrop medallion behind costumed head */}
                        <circle
                          cx={cellCenter}
                          cy="36"
                          r="24"
                          fill={cellCostume.bgHex}
                          opacity="0.62"
                        />

                        {/* Swapping cartoon character head */}
                        <g transform={`translate(${cellCenter - 27}, 9) scale(0.54)`}>
                          <SwappingCostumeHeadGroup
                            themeId={themeId}
                            mascotKind={theme.mascotKind}
                            costume={cellCostume}
                          />
                        </g>

                        {/* Clean hairline separator between illustration and character */}
                        <line
                          x1={cellCenter - 18}
                          y1="68"
                          x2={cellCenter + 18}
                          y2="68"
                          stroke="#E2E8F0"
                          strokeWidth="1"
                        />

                        {/* Crisp pinyin & generous Kai partner glyph */}
                        <text
                          x={cellCenter}
                          y={pinyinY}
                          textAnchor="middle"
                          fontSize="12.5"
                          fontWeight="700"
                          fill="#B45309"
                        >
                          {entry.pinyin}
                        </text>
                        <text
                          x={cellCenter}
                          y={glyphBaseline}
                          textAnchor="middle"
                          fontSize="43"
                          fontWeight="700"
                          className="font-kai"
                          fill="#0F172A"
                        >
                          {entry.partner}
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
                    {theme.mascotName}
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

                  {/* Fixed Radical Position matching Hanzi structure */}
                  {layout === 'enclosure' ? (
                    <g transform="translate(300, 208) scale(1.14, 0.98) translate(-300, -208)">
                      <text
                        x="300"
                        y="208"
                        textAnchor="middle"
                        fontSize="158"
                        className="font-kai"
                        fill="#1E293B"
                      >
                        {radical.symbol}
                      </text>
                    </g>
                  ) : layout === 'top-bottom' ? (
                    <text
                      x="300"
                      y="98"
                      textAnchor="middle"
                      fontSize="44"
                      fontWeight="700"
                      className="font-kai"
                      fill="#B91C1C"
                    >
                      {radical.symbol}
                    </text>
                  ) : (
                    <text
                      x="228"
                      y="186"
                      textAnchor="middle"
                      fontSize="98"
                      fontWeight="700"
                      className="font-kai"
                      fill="#B91C1C"
                    >
                      {radical.symbol}
                    </text>
                  )}

                  {/* Refined Bottom Formula Bar (clean ivory pill-free strip) */}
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
                    fontSize="12"
                    fontWeight="600"
                    fill="#334155"
                  >
                    <tspan fill="#B91C1C" fontWeight="700">{radical.symbol}</tspan>
                    <tspan fill="#94A3B8"> + </tspan>
                    <tspan fill="#0F172A" fontWeight="700">{active.partner}</tspan>
                    <tspan fill="#94A3B8"> = </tspan>
                    <tspan fill="#0F172A" fontWeight="800" fontSize="13.5">{active.char}</tspan>
                    <tspan fill="#64748B"> · {active.words[0]} · {activeCostume.label}</tspan>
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

            {/* Refined Minimal Quick-Jump Strip Tiles (zero rainbow pills!) */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {stripItems.map((entry, idx) => {
                const selected = idx === safeIdx;
                const c = costumes[idx];
                return (
                  <button
                    key={entry.char}
                    type="button"
                    onClick={() => selectIndex(idx)}
                    data-testid={`pull-strip-slot-${idx}`}
                    className={`rounded-xl border px-2 py-2 flex flex-col items-center gap-1 transition-all cursor-pointer ${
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
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: selected ? '#FFFFFF' : `${c.bgHex}80` }}
                    >
                      <SwappingCostumeHeadSvg
                        themeId={themeId}
                        mascotKind={theme.mascotKind}
                        costume={c}
                        size={30}
                      />
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-kai text-base font-bold text-slate-900 leading-none">
                        {entry.partner}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500">→ {entry.char}</span>
                    </div>
                    <span className="text-[10px] font-medium text-slate-500 leading-none truncate max-w-full">
                      {c.label}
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
                  className="w-[206px] h-[168px] rounded-2xl border p-3 flex flex-col justify-between shadow-xs"
                  style={{ backgroundColor: p.cardFill, borderColor: `${p.cardStroke}66` }}
                >
                  <div className="flex items-center justify-between text-[10px] border-b border-slate-900/10 pb-1">
                    <span className="font-bold" style={{ color: p.cardStroke }}>
                      {radical.name}
                    </span>
                    <span className="text-slate-500">{theme.mascotName}</span>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <span className="font-kai text-5xl font-bold text-[#B91C1C] leading-none">
                      {radical.symbol}
                    </span>
                    <div className="w-[46px] h-[84px] rounded-lg border border-dashed border-red-500 bg-white flex flex-col items-center justify-center text-center px-0.5">
                      <span className="text-[8px] font-bold text-red-600 leading-tight">
                        镂空窗<br />25×52<br />mm
                      </span>
                    </div>
                  </div>
                  <div className="text-[9px] text-center font-medium text-slate-600">
                    上露变脸 · 下露单字
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            {/* Part B: Refined Long Draggable Strip */}
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#FAF9F6] p-3.5 space-y-2 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                <span>{compB.code}：{compB.name}</span>
                <span className="text-[10px] font-medium text-slate-500">每页 A4 印 1 份</span>
              </div>
              <div className="py-3">
                <div
                  className="w-full h-[90px] rounded-lg border bg-white flex items-stretch overflow-hidden shadow-xs"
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
                    {stripItems.map((e, idx) => (
                      <div
                        key={e.char}
                        className="border-r border-slate-200 last:border-r-0 flex flex-col items-center justify-center gap-0.5 py-1 bg-white"
                      >
                        <SwappingCostumeHeadSvg
                          themeId={themeId}
                          mascotKind={theme.mascotKind}
                          costume={costumes[idx]}
                          size={26}
                        />
                        <span className="text-[7.5px] font-semibold text-amber-700 leading-none">{e.pinyin}</span>
                        <span className="font-kai text-lg font-bold text-slate-900 leading-none">
                          {e.partner}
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
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({
  radical,
  entries,
  material,
  componentRole,
  themeId = 'auto-animal',
  pageIndex,
  totalPages,
  batchLabel,
}) => {
  const layout = getRadicalCraftStructure(radical);
  const theme = resolveCraftVisualTheme(themeId, radical);
  const p = theme.palette;
  const stripItems = entries.slice(0, 6);
  const costumes = resolveSlotCostumes(
    stripItems.map((e) => ({ char: e.char, word: e.words[0], radicalSymbol: radical.symbol }))
  );
  const [compA, compB] = RADICAL_CRAFT_META['pull-strip'].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;
  const cleanMeaning = radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '');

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
            {radical.name} · {theme.mascotName}变脸底卡（每页 1 份 · 沿外虚线剪下，挖空中间红虚线窗并划开左右红线）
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
              {theme.mascotName} · 组件 ①
            </span>
          </div>

          {/* Center Fixed Radical + Exact 25mm x 52mm Unified Cutout Window */}
          <div className="relative flex-1 flex items-center justify-center">
            {layout === 'enclosure' ? (
              <div className="relative flex items-center justify-center" style={{ width: '84mm', height: '72mm' }}>
                <span
                  className="font-kai leading-none text-slate-900 select-none"
                  style={{ fontSize: '178px', transform: 'translateY(-3px) scaleX(1.16)' }}
                >
                  {radical.symbol}
                </span>
                <div
                  className="absolute bottom-[2mm] left-1/2 -translate-x-1/2 bg-white flex flex-col items-center justify-center text-center rounded-[2.5mm]"
                  style={{
                    width: '25mm',
                    height: '52mm',
                    border: '0.5mm dashed #DC2626',
                  }}
                >
                  <div className="absolute -left-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '56mm' }} />
                  <div className="absolute -right-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '56mm' }} />
                  <span className="text-[8px] font-bold text-red-600 leading-tight px-1">
                    ✂ 挖空方洞<br />25×52mm
                  </span>
                  <span className="text-[7px] text-slate-500 mt-1.5 leading-tight">
                    上露变脸<br />下露单字
                  </span>
                </div>
              </div>
            ) : layout === 'top-bottom' ? (
              <div className="flex flex-col items-center gap-[1.5mm]">
                <span className="font-kai text-[44px] leading-none font-bold text-[#B91C1C]">
                  {radical.symbol}
                </span>
                <div
                  className="relative bg-white flex flex-col items-center justify-center text-center rounded-[2.5mm]"
                  style={{
                    width: '25mm',
                    height: '52mm',
                    border: '0.5mm dashed #DC2626',
                  }}
                >
                  <div className="absolute -left-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '56mm' }} />
                  <div className="absolute -right-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '56mm' }} />
                  <span className="text-[8px] font-bold text-red-600 leading-tight px-1">
                    ✂ 挖空方洞<br />25×52mm
                  </span>
                  <span className="text-[7px] text-slate-500 mt-1.5 leading-tight">
                    上露变脸<br />下露单字
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-[5mm]">
                <span className="font-kai text-[100px] leading-none font-bold text-[#B91C1C]">
                  {radical.symbol}
                </span>
                <div
                  className="relative bg-white flex flex-col items-center justify-center text-center rounded-[2.5mm]"
                  style={{
                    width: '25mm',
                    height: '52mm',
                    border: '0.5mm dashed #DC2626',
                  }}
                >
                  <div className="absolute -left-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '56mm' }} />
                  <div className="absolute -right-[0.5mm] -top-[2mm] w-[0.45mm] bg-red-600" style={{ height: '56mm' }} />
                  <span className="text-[8px] font-bold text-red-600 leading-tight px-1">
                    ✂ 挖空方洞<br />25×52mm
                  </span>
                  <span className="text-[7px] text-slate-500 mt-1.5 leading-tight">
                    上露变脸<br />下露单字
                  </span>
                </div>
              </div>
            )}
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

  const renderDraggableStrip = () => (
    <div
      className="flex flex-col items-center space-y-1.5"
      data-testid="pull-strip-print-sliding-strip"
    >
      <div className="w-[184mm] flex items-center justify-between text-[9.5px] text-slate-600">
        <span className="font-semibold flex items-center gap-1">
          <Scissors className="h-3 w-3 text-slate-500" />
          <span>
            {radical.name}（{radical.symbol}）· 变装部件长条（每页 1 份 · 沿外虚线剪下，穿入组件①底卡切缝）
          </span>
        </span>
        <span className="text-slate-500 tabular-nums shrink-0">184×52mm · 每格 26mm</span>
      </div>

      {/* Exact 184mm x 52mm Refined Ivory Sliding Strip: 14mm left handle + 6*26mm cells + 14mm right handle */}
      <div
        className="border-[0.55mm] border-dashed bg-white flex items-stretch overflow-hidden rounded-[2mm]"
        style={{ width: '184mm', height: '52mm', borderColor: '#475569' }}
      >
        <div
          className="shrink-0 flex items-center justify-center font-semibold text-[8.5px] text-center leading-tight px-0.5"
          style={{ width: '14mm', backgroundColor: p.handleFill, color: p.handleText }}
        >
          {theme.pullStrip.leftHandle}
        </div>

        <div className="flex-1 flex items-stretch">
          {stripItems.map((entry, idx) => {
            const c = costumes[idx];
            return (
              <div
                key={`${entry.char}-${idx}`}
                className="border-r border-slate-200 last:border-r-0 flex flex-col items-center justify-between py-[2mm] relative bg-white"
                style={{ width: '26mm' }}
              >
                <div className="flex flex-col items-center gap-[1mm]">
                  <div
                    className="w-[17.5mm] h-[17.5mm] rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${c.bgHex}99` }}
                  >
                    <SwappingCostumeHeadSvg
                      themeId={themeId}
                      mascotKind={theme.mascotKind}
                      costume={c}
                      size={56}
                    />
                  </div>
                  <span className="text-[7.5px] font-semibold text-slate-500 leading-none">
                    {c.label}
                  </span>
                </div>
                <div className="w-[12mm] h-px bg-slate-200/80" />
                <div className="flex flex-col items-center leading-none pb-[0.5mm]">
                  <span className="text-[10px] font-bold text-[#B45309] leading-none mb-[0.6mm]">
                    {entry.pinyin}
                  </span>
                  <span className="font-kai text-[32px] font-bold text-slate-900 leading-none">
                    {entry.partner}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="shrink-0 flex items-center justify-center font-semibold text-[8.5px] text-center leading-tight px-0.5"
          style={{ width: '14mm', backgroundColor: p.handleFill, color: p.handleText }}
        >
          <span style={{ writingMode: 'vertical-rl' }}>{radical.name}</span>
        </div>
      </div>
    </div>
  );

  return (
    <section
      className="print-page rounded-lg border border-slate-300 bg-white p-4 shadow-sm flex flex-col justify-between min-h-[1060px] print:min-h-[274mm]"
      data-testid={`craft-print-page-pull-strip-${componentRole}`}
    >
      <div className="flex-1 flex flex-col gap-4">
        <EpsonPageMaterialBanner
          material={material}
          componentCode={activeComp.code}
          componentName={activeComp.name}
          dimensionSpec={activeComp.dimensionSpec}
          pageTitle={`${radical.symbol} ${radical.name} · ${theme.themeName}变脸抽拉卡（每页 1 份）`}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />

        {componentRole === 'part-a' ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-2">
            {renderCutoutBaseCard()}

            <div
              className="w-full max-w-[164mm] rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3 text-xs text-slate-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                <span className="font-bold text-slate-900">
                  制作与装配指引（搭配「组件② 可拖动变装部件长条」）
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
                  <p className="mt-0.5 text-slate-600">用美工刀挖空中间 25×52mm 红色虚线窗，并沿窗左右红线略向上下各延伸 2mm 划开。</p>
                </div>
                <div>
                  <strong className="text-slate-900">3. 穿条试玩</strong>
                  <p className="mt-0.5 text-slate-600">将「组件② 长条」从底卡背面穿入左右红线切缝，左右抽拉即可逐字变脸拼读。</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-2">
            {renderDraggableStrip()}

            <div
              className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 text-xs text-slate-700 space-y-3"
              style={{ width: '184mm' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                <span className="font-bold text-slate-900">
                  {theme.mascotName} · 亲子陪玩拼读口诀（每拉 1 格读字并组词）
                </span>
                <MillimeterCalibrationRuler />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10.5px]">
                {stripItems.map((e, idx) => (
                  <div key={e.char} className="leading-snug">
                    <strong className="text-slate-900">
                      {radical.symbol} + {e.partner} = {e.char}
                    </strong>
                    <span className="text-slate-500">（{e.pinyin} · {e.words[0]} · {costumes[idx].label}）</span>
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
          字趣启蒙 · {theme.themeName} · {activeComp.code}（100% 实际比例 · 每页 1 份）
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
  onSpeakText: (text: string) => void;
}> = ({
  mode,
  radical,
  radicalEntries = [],
  stemData,
  themeId = 'auto-animal',
  soundEnabled = true,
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
  const costumes = resolveSlotCostumes(
    petals.map((pt) => ({
      char: pt.char,
      word: pt.words[0],
      radicalSymbol: pt.radicalSymbol,
    }))
  );
  const activeCostume = costumes[activeIdx];

  // Window sits at 0 deg (right) for radical-wheel, 180 deg (left) for stem-wheel
  const windowDeg = mode === 'radical-wheel' ? 0 : 180;
  const currentRotation = -step * stepAngle + dragAngleDelta;
  const maskId = `wheel-cover-hole-${mode}-${themeId}-${radical?.id ?? stemData?.id ?? 'x'}`;

  // Tall unified face-swap + glyph window at exact R = 82 (zero bleed from 60-deg neighbors!)
  const slotR = 82;
  const holeCx = mode === 'radical-wheel' ? 190 + slotR : 190 - slotR;
  const holeCy = 190;
  const holeW = 52;
  const holeH = 78;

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

  if (!active || !activeCostume) return null;

  return (
    <div className="space-y-3" data-testid={`craft-${mode}-preview`}>
      <div
        className="rounded-2xl border-2 bg-[#FFFDF8] p-4 space-y-3"
        style={{ borderColor: `${p.cardStroke}55` }}
      >
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="拨动花瓣转盘：窗口同步旋转变脸换装 + 拼出新字！"
        />

        <MascotStoryRibbon
          mascotName={theme.mascotName}
          costumeLabel={activeCostume.label}
          costumeAccent={activeCostume.accentHex}
          mascotLine={activeCostume.reactionLine}
          ribbonFill={p.ribbonFill}
          stageBg={p.stageBg}
          cardStroke={p.cardStroke}
        />

        {viewMode === 'assembled' ? (
          <div className="flex flex-col items-center gap-3">
            {/* REAL 2-LAYER CARTOON FACE-SWAP ROTARY WHEEL */}
            <div
              className="w-full max-w-[404px] mx-auto rounded-2xl p-2 border"
              style={{ backgroundColor: p.stageBg, borderColor: `${p.cardStroke}33` }}
            >
              <svg
                ref={svgRef}
                viewBox="0 0 380 380"
                className="w-full h-auto block select-none"
                style={{ touchAction: 'none' }}
              >
                <defs>
                  {/* REAL HOLE CUTOUT IN UPPER COVER DISC */}
                  <mask id={maskId}>
                    <rect x="0" y="0" width="380" height="380" fill="white" />
                    <rect
                      x={holeCx - holeW / 2}
                      y={holeCy - holeH / 2}
                      width={holeW}
                      height={holeH}
                      rx="13"
                      fill="black"
                    />
                  </mask>
                </defs>

                {/* Subtle stage corner sparkles / notes */}
                <g opacity="0.55" style={{ pointerEvents: 'none' }}>
                  <circle cx="24" cy="28" r="6" fill={p.sparkleHex} />
                  <circle cx="356" cy="34" r="5" fill={p.petalPrimary} />
                  <circle cx="28" cy="350" r="5" fill={p.petalPrimary} />
                  <circle cx="354" cy="346" r="6.5" fill={p.sparkleHex} />
                  {themeId === 'beatbox' && (
                    <>
                      <text x="16" y="64" fontSize="16" fontWeight="900" fill="#7C3AED">♪</text>
                      <text x="348" y="68" fontSize="15" fontWeight="900" fill="#EC4899">♫</text>
                      <text x="18" y="328" fontSize="15" fontWeight="900" fill="#06B6D4">♫</text>
                      <text x="348" y="324" fontSize="16" fontWeight="900" fill="#F59E0B">♪</text>
                    </>
                  )}
                </g>

                {/* LAYER 1 (LOWER): DRAGGABLE ROTATING CARTOON PETAL + FACE-SWAP DISC */}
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
                  {/* Inner solid base disc */}
                  <circle
                    cx="190"
                    cy="190"
                    r="128"
                    fill="#FFFFFF"
                    stroke={p.cardStroke}
                    strokeWidth="2.5"
                  />

                  {/* Subtle vinyl record grooves in Beatbox mode */}
                  {themeId === 'beatbox' && (
                    <g opacity="0.14">
                      <circle cx="190" cy="190" r="120" fill="none" stroke="#1E1B4B" strokeWidth="1.5" />
                      <circle cx="190" cy="190" r="110" fill="none" stroke="#1E1B4B" strokeWidth="1" />
                      <circle cx="190" cy="190" r="50" fill="none" stroke="#1E1B4B" strokeWidth="1" />
                    </g>
                  )}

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
                    const slotCostume = costumes[idx];

                    // Inner slot positioned at exact radius R = 82 (matches upper face-swap window!)
                    const slotRad = (centerDeg * Math.PI) / 180;
                    const sx = 190 + slotR * Math.cos(slotRad);
                    const sy = 190 + slotR * Math.sin(slotRad);

                    return (
                      <g key={`${petal.char}-${idx}`}>
                        <path
                          d={`M ${x4} ${y4} L ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} Z`}
                          fill={isPrimary ? p.petalPrimary : p.petalSecondary}
                          stroke={isPrimary ? p.petalPrimaryStroke : p.petalSecondaryStroke}
                          strokeWidth="2.4"
                        />
                        {/* Outer petal words & costume name */}
                        <g transform={`rotate(${centerDeg + 90} 190 190)`}>
                          <text
                            x="190"
                            y="26"
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="800"
                            fill={isPrimary ? p.petalPrimaryText : p.petalSecondaryText}
                          >
                            {petal.words[0]} · {petal.words[1]}
                          </text>
                          <text
                            x="190"
                            y="40"
                            textAnchor="middle"
                            fontSize="8.8"
                            fontWeight="700"
                            fill={isPrimary ? p.petalPrimarySubText : p.petalSecondarySubText}
                          >
                            {petal.wordPinyins[0]}
                          </text>
                          <rect
                            x="160"
                            y="44"
                            width="60"
                            height="12"
                            rx="6"
                            fill={slotCostume.accentHex}
                            opacity="0.92"
                          />
                          <text
                            x="190"
                            y="52.6"
                            textAnchor="middle"
                            fontSize="7.6"
                            fontWeight="800"
                            fill="#FFFFFF"
                          >
                            {slotCostume.label}
                          </text>
                        </g>

                        {/* Inner slot: SWAPPING COSTUME HEAD directly above PINYIN + GLYPH! */}
                        <g transform={`translate(${sx}, ${sy}) rotate(${centerDeg - windowDeg})`}>
                          <rect
                            x="-22"
                            y="-35"
                            width="44"
                            height="35"
                            rx="9"
                            fill={slotCostume.bgHex}
                            opacity="0.72"
                          />
                          <g transform="translate(-19, -36) scale(0.38)">
                            <SwappingCostumeHeadGroup
                              themeId={themeId}
                              mascotKind={theme.mascotKind}
                              costume={slotCostume}
                            />
                          </g>
                          <text
                            x="0"
                            y="8"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="800"
                            fill="#C2410C"
                          >
                            {petal.pinyin}
                          </text>
                          <text
                            x="0"
                            y="33"
                            textAnchor="middle"
                            fontSize="29"
                            fontWeight="700"
                            className="font-kai"
                            fill={mode === 'stem-wheel' ? '#C62828' : '#0F172A'}
                          >
                            {petal.slotGlyph}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>

                {/* LAYER 2 (UPPER): OPAQUE CARTOON COVER DISC WITH REAL TRANSPARENT FACE-SWAP WINDOW */}
                <g mask={`url(#${maskId})`} style={{ pointerEvents: 'none' }}>
                  <circle
                    cx="190"
                    cy="190"
                    r="126"
                    fill={p.cardFill}
                    stroke={p.cardStroke}
                    strokeWidth="4"
                  />
                  {/* Inner decorative storybook ring */}
                  <circle
                    cx="190"
                    cy="190"
                    r="118"
                    fill="none"
                    stroke={themeId === 'beatbox' ? '#8B5CF6' : p.cardStroke}
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                    opacity="0.55"
                  />

                  {mode === 'radical-wheel' ? (
                    <>
                      {/* Top Theme Ribbon */}
                      <rect
                        x="104"
                        y="82"
                        width="172"
                        height="24"
                        rx="12"
                        fill={p.ribbonFill}
                      />
                      <text
                        x="190"
                        y="98"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="800"
                        fill={p.ribbonText}
                      >
                        {radical?.name} · 变脸拼字转盘
                      </text>

                      {/* Live Result Card on Left Side of Cover Disc */}
                      <rect
                        x="86"
                        y="148"
                        width="78"
                        height="84"
                        rx="16"
                        fill="#FFFFFF"
                        stroke={p.cardStroke}
                        strokeWidth="2.2"
                      />
                      <text
                        x="125"
                        y="165"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="800"
                        fill="#C2410C"
                      >
                        {active.pinyin}
                      </text>
                      <text
                        x="125"
                        y="204"
                        textAnchor="middle"
                        fontSize="40"
                        fontWeight="700"
                        className="font-kai"
                        fill="#0F172A"
                      >
                        {active.char}
                      </text>
                      <rect
                        x="94"
                        y="212"
                        width="62"
                        height="15"
                        rx="7.5"
                        fill={activeCostume.accentHex}
                      />
                      <text
                        x="125"
                        y="222.5"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fill="#FFFFFF"
                      >
                        {activeCostume.label}
                      </text>

                      {/* Fixed Radical immediately left of the right-hand cutout hole */}
                      <text
                        x="225"
                        y="206"
                        textAnchor="middle"
                        fontSize="44"
                        fontWeight="700"
                        className="font-kai"
                        fill="#C62828"
                      >
                        {radical?.symbol}
                      </text>

                      {/* Bottom Radical Meaning Ribbon */}
                      <rect
                        x="112"
                        y="268"
                        width="156"
                        height="24"
                        rx="12"
                        fill="#FFFFFF"
                        stroke={p.cardStroke}
                        strokeWidth="1.8"
                      />
                      <text
                        x="190"
                        y="284"
                        textAnchor="middle"
                        fontSize="10.8"
                        fontWeight="800"
                        fill="#0F172A"
                      >
                        大多与{radical?.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')}有关
                      </text>
                    </>
                  ) : (
                    <>
                      {/* Top Theme Ribbon */}
                      <rect
                        x="114"
                        y="82"
                        width="152"
                        height="24"
                        rx="12"
                        fill={p.ribbonFill}
                      />
                      <text
                        x="190"
                        y="98"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="800"
                        fill={p.ribbonText}
                      >
                        换偏旁变脸 · {theme.themeName}
                      </text>

                      {/* Fixed Phonetic Stem immediately right of the left-hand cutout hole */}
                      <text
                        x="155"
                        y="206"
                        textAnchor="middle"
                        fontSize="44"
                        fontWeight="700"
                        className="font-kai"
                        fill="#0F172A"
                      >
                        {stemData?.stem}
                      </text>

                      {/* Live Result + Costume Card on Right */}
                      <rect
                        x="216"
                        y="148"
                        width="78"
                        height="84"
                        rx="16"
                        fill="#FFFFFF"
                        stroke={p.cardStroke}
                        strokeWidth="2.2"
                      />
                      <text
                        x="255"
                        y="165"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="800"
                        fill="#C2410C"
                      >
                        {active.pinyin}
                      </text>
                      <text
                        x="255"
                        y="204"
                        textAnchor="middle"
                        fontSize="40"
                        fontWeight="700"
                        className="font-kai"
                        fill="#0F766E"
                      >
                        {active.char}
                      </text>
                      <rect
                        x="224"
                        y="212"
                        width="62"
                        height="15"
                        rx="7.5"
                        fill={activeCostume.accentHex}
                      />
                      <text
                        x="255"
                        y="222.5"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fill="#FFFFFF"
                      >
                        {activeCostume.label}
                      </text>

                      {/* Bottom Ribbon */}
                      <rect
                        x="118"
                        y="268"
                        width="144"
                        height="24"
                        rx="12"
                        fill="#FFFFFF"
                        stroke={p.cardStroke}
                        strokeWidth="1.8"
                      />
                      <text
                        x="190"
                        y="284"
                        textAnchor="middle"
                        fontSize="10.8"
                        fontWeight="800"
                        fill="#0F172A"
                      >
                        母字：{stemData?.stem}（{stemData?.stemPinyin}）
                      </text>
                    </>
                  )}
                </g>

                {/* Directional Cute Pointer Arrow above Cutout Window */}
                <polygon
                  points={`${holeCx},${holeCy - holeH / 2 - 2} ${holeCx - 7},${holeCy - holeH / 2 - 12} ${holeCx + 7},${holeCy - holeH / 2 - 12}`}
                  fill="#F97316"
                  stroke="#9A3412"
                  strokeWidth="1.5"
                  style={{ pointerEvents: 'none' }}
                />

                {/* Cutout window dashed border + Cartoon Star Brass Brad Pin */}
                <rect
                  x={holeCx - holeW / 2}
                  y={holeCy - holeH / 2}
                  width={holeW}
                  height={holeH}
                  rx="13"
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="2.8"
                  strokeDasharray="6 3"
                  style={{ pointerEvents: 'none' }}
                />
                <g style={{ pointerEvents: 'none' }}>
                  <circle
                    cx="190"
                    cy="190"
                    r="8.5"
                    fill="#FDE047"
                    stroke="#B45309"
                    strokeWidth="2.2"
                  />
                  <polygon
                    points="190,184.5 191.6,188.1 195.5,188.5 192.5,191 193.3,194.9 190,192.9 186.7,194.9 187.5,191 184.5,188.5 188.4,188.1"
                    fill="#B45309"
                  />
                </g>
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
                <span>{theme.wheel.spinLeftLabel}</span>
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
                <span>{theme.wheel.spinRightLabel}</span>
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* EXPLODED VIEW: SEPARATE FACE-SWAP COVER DISC (PART A) & BASE PETAL DISC (PART B) */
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
                  strokeWidth="2.5"
                  strokeDasharray="5 3"
                />
                <rect x="58" y="26" width="104" height="18" rx="9" fill={p.ribbonFill} />
                <text x="110" y="38.5" textAnchor="middle" fontSize="10" fontWeight="800" fill={p.ribbonText}>
                  {mode === 'radical-wheel' ? `${radical?.name}·变脸转盘` : `母字：${stemData?.stem}`}
                </text>
                {mode === 'radical-wheel' ? (
                  <>
                    <text x="128" y="124" textAnchor="middle" fontSize="40" fontWeight="700" className="font-kai" fill="#C62828">
                      {radical?.symbol}
                    </text>
                    <rect x="150" y="76" width="42" height="68" rx="9" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2" strokeDasharray="4 3" />
                    <text x="171" y="106" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#DC2626">
                      ✂️ 变脸
                    </text>
                    <text x="171" y="120" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#DC2626">
                      +单字窗
                    </text>
                  </>
                ) : (
                  <>
                    <rect x="28" y="76" width="42" height="68" rx="9" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2" strokeDasharray="4 3" />
                    <text x="49" y="106" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#DC2626">
                      ✂️ 变脸
                    </text>
                    <text x="49" y="120" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#DC2626">
                      +偏旁窗
                    </text>
                    <text x="94" y="124" textAnchor="middle" fontSize="40" fontWeight="700" className="font-kai" fill="#0F172A">
                      {stemData?.stem}
                    </text>
                  </>
                )}
                <circle cx="110" cy="110" r="5" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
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
                        strokeWidth="1.4"
                      />
                      <g transform={`translate(${gx}, ${gy}) rotate(${deg - windowDeg})`}>
                        <g transform="translate(-9, -18) scale(0.18)">
                          <SwappingCostumeHeadGroup
                            themeId={themeId}
                            mascotKind={theme.mascotKind}
                            costume={costumes[idx]}
                          />
                        </g>
                        <text x="0" y="14" textAnchor="middle" fontSize="14" fontWeight="700" className="font-kai" fill="#0F172A">
                          {petalItem.slotGlyph}
                        </text>
                      </g>
                    </g>
                  );
                })}
                <circle cx="110" cy="110" r="68" fill="none" stroke="#94A3B8" strokeDasharray="3 3" />
                <circle cx="110" cy="110" r="5" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
              </svg>
              <p className="text-[11px] text-slate-600">{compB.dimensionSpec}</p>
            </div>
          </div>
        )}

        <p
          className="w-full text-xs text-slate-800 border rounded-lg px-3 py-2 text-center"
          style={{ backgroundColor: p.stageBg, borderColor: `${p.cardStroke}33` }}
        >
          <strong>{theme.mascotName}转出「{activeCostume.label}」新字：</strong>
          {active.char}（{active.pinyin}） · 组词：{active.words.join('、')} · {active.mnemonic}
        </p>
      </div>
    </div>
  );
};

/**
 * 2 & 3-PRINT) SEPARATE 1:1 FULL-SCALE A4 COMPONENT SHEETS FOR ROTARY WHEELS
 * - part-a: 组件 ① 上层有洞固定罩盘 (Exact 132mm diameter, cutout window at R=42mm, center ⊕)
 * - part-b: 组件 ② 下层花瓣旋转底盘 (Exact 178mm diameter, 6 inner slots at R=42mm, 6 outer word petals)
 */
export const RotaryWheelComponentPrintPage: React.FC<{
  mode: 'radical-wheel' | 'stem-wheel';
  componentRole: CraftComponentRole;
  radical?: RadicalItem;
  radicalEntries?: CraftComboEntry[];
  stemData?: StemWheelData;
  themeId?: CraftToyThemeId;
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
  const costumes = resolveSlotCostumes(
    petals.map((pt) => ({
      char: pt.char,
      word: pt.words[0],
      radicalSymbol: pt.radicalSymbol,
    }))
  );
  const [compA, compB] = RADICAL_CRAFT_META[mode].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;
  const titleText =
    mode === 'radical-wheel'
      ? `${radical?.symbol} ${radical?.name} · ${theme.themeName}变脸转盘`
      : `${stemData?.title ?? '换偏旁识字转盘'} · ${theme.themeName}变脸版`;

  return (
    <section
      className="print-page rounded-lg border border-slate-300 bg-white p-4 shadow-sm flex flex-col justify-between min-h-[1060px] print:min-h-[274mm]"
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
          /* COMPONENT ①: EXACT 136mm x 136mm CARTOON UPPER COVER DISC WITH UNIFIED FACE-SWAP + GLYPH WINDOW (24x38mm at R=44mm) */
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-2">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Scissors className="h-4 w-4 text-red-600" />
              <span>
                沿外圆虚线剪下「{theme.themeName}」上层罩盘（实寸 Ø136mm），挖空红色变脸单字窗，中心 ⊕ 扎孔
              </span>
            </div>

            {/* 1 viewBox unit = 1mm! viewBox 140x140 -> width 140mm, center (70,70), disc R=68mm, window R=44mm */}
            <svg viewBox="0 0 140 140" style={{ width: '140mm', height: '140mm' }}>
              <circle
                cx="70"
                cy="70"
                r="68"
                fill={p.cardFill}
                stroke="#334155"
                strokeWidth="0.9"
                strokeDasharray="2.5 1.5"
              />
              <circle
                cx="70"
                cy="70"
                r="64"
                fill="none"
                stroke={p.cardStroke}
                strokeWidth="0.8"
                strokeDasharray="2 2"
                opacity="0.65"
              />

              {mode === 'radical-wheel' ? (
                <>
                  <rect x="34" y="12" width="72" height="11" rx="5.5" fill={p.ribbonFill} />
                  <text x="70" y="19.5" textAnchor="middle" fontSize="5.6" fontWeight="800" fill={p.ribbonText}>
                    {radical?.name} · 变脸拼字转盘
                  </text>

                  {/* Radical-linked Cartoon Mascot badge on Left */}
                  <g transform="translate(18, 49) scale(0.45)">
                    <CraftMascotSvg
                      kind={theme.mascotKind}
                      accessory={theme.beatboxAccessory}
                      size={84}
                    />
                  </g>

                  <text
                    x="84"
                    y="78"
                    textAnchor="middle"
                    fontSize="24"
                    fontWeight="700"
                    className="font-kai"
                    fill="#C62828"
                  >
                    {radical?.symbol}
                  </text>

                  {/* Pointer triangle above cutout window */}
                  <polygon points="114,49.5 111,44.5 117,44.5" fill="#F97316" />

                  {/* Unified Face-Swap + Glyph Cutout Window centered at x = 70 + 44 = 114mm (w=24mm, h=38mm) */}
                  <rect
                    x="102"
                    y="51"
                    width="24"
                    height="38"
                    rx="4"
                    fill="#FEF2F2"
                    stroke="#DC2626"
                    strokeWidth="1"
                    strokeDasharray="2.2 1.4"
                  />
                  <text x="114" y="65" textAnchor="middle" fontSize="4.1" fontWeight="800" fill="#DC2626">
                    ✂️ 挖空此窗
                  </text>
                  <text x="114" y="72.5" textAnchor="middle" fontSize="3.4" fill="#DC2626">
                    上露变脸头像
                  </text>
                  <text x="114" y="78.5" textAnchor="middle" fontSize="3.4" fill="#DC2626">
                    下露部件单字
                  </text>

                  <rect
                    x="30"
                    y="109"
                    width="80"
                    height="11"
                    rx="5.5"
                    fill="#FFFFFF"
                    stroke={p.cardStroke}
                    strokeWidth="0.7"
                  />
                  <text x="70" y="116.2" textAnchor="middle" fontSize="4.8" fontWeight="800" fill="#0F172A">
                    大多与{radical?.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')}有关
                  </text>
                </>
              ) : (
                <>
                  <rect x="34" y="12" width="72" height="11" rx="5.5" fill={p.ribbonFill} />
                  <text x="70" y="19.5" textAnchor="middle" fontSize="5.4" fontWeight="800" fill={p.ribbonText}>
                    换偏旁变脸 · {theme.themeName}
                  </text>

                  {/* Pointer triangle above left cutout window */}
                  <polygon points="26,49.5 23,44.5 29,44.5" fill="#F97316" />

                  {/* Left Cutout Window centered at x = 70 - 44 = 26mm (w=24mm, h=38mm) */}
                  <rect
                    x="14"
                    y="51"
                    width="24"
                    height="38"
                    rx="4"
                    fill="#FEF2F2"
                    stroke="#DC2626"
                    strokeWidth="1"
                    strokeDasharray="2.2 1.4"
                  />
                  <text x="26" y="65" textAnchor="middle" fontSize="4.1" fontWeight="800" fill="#DC2626">
                    ✂️ 挖空此窗
                  </text>
                  <text x="26" y="72.5" textAnchor="middle" fontSize="3.4" fill="#DC2626">
                    上露变脸头像
                  </text>
                  <text x="26" y="78.5" textAnchor="middle" fontSize="3.4" fill="#DC2626">
                    下露偏旁部件
                  </text>

                  <text
                    x="55"
                    y="78"
                    textAnchor="middle"
                    fontSize="24"
                    fontWeight="700"
                    className="font-kai"
                    fill="#0F172A"
                  >
                    {stemData?.stem}
                  </text>

                  <rect
                    x="84"
                    y="56"
                    width="36"
                    height="28"
                    rx="4.5"
                    fill="#FFFFFF"
                    stroke={p.cardStroke}
                    strokeWidth="0.7"
                  />
                  <text x="102" y="67.5" textAnchor="middle" fontSize="5.2" fontWeight="800" fill="#0F172A">
                    母字：{stemData?.stem}
                  </text>
                  <text x="102" y="76" textAnchor="middle" fontSize="4.8" fontWeight="700" fill="#0F766E">
                    ({stemData?.stemPinyin})
                  </text>

                  <rect x="34" y="109" width="72" height="11" rx="5.5" fill="#FFFFFF" stroke={p.cardStroke} strokeWidth="0.7" />
                  <text x="70" y="116.2" textAnchor="middle" fontSize="4.8" fontWeight="800" fill="#0F172A">
                    转动换偏旁 · 一字一变装
                  </text>
                </>
              )}

              {/* Exact center brad pin crosshair ⊕ */}
              <circle cx="70" cy="70" r="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="0.7" />
              <line x1="67.5" y1="70" x2="72.5" y2="70" stroke="#B45309" strokeWidth="0.6" />
              <line x1="70" y1="67.5" x2="70" y2="72.5" stroke="#B45309" strokeWidth="0.6" />
            </svg>

            {/* Assembly Guide Box */}
            <div
              className="w-full max-w-[168mm] rounded-xl border p-3.5 text-xs text-slate-700 space-y-1.5"
              style={{ backgroundColor: p.stageBg, borderColor: `${p.cardStroke}45` }}
            >
              <div className="font-bold text-slate-900">
                {theme.mascotName}双层变脸转盘 1:1 装配说明（搭配组件②下层变装花瓣底盘）：
              </div>
              <p>1. 沿外圆虚线剪下本页「组件①上层罩盘」，并用美工刀挖空红色虚线「变脸+单字」方窗（24×38mm）。</p>
              <p>2. 剪下「组件②下层变装花瓣底盘」，将两片圆盘中心 ⊕ 重合，穿入 1 枚 8mm 铜两脚钉即可旋转。</p>
              <p>3. 窗口中心距圆心均为精确 <strong>R = 44mm</strong>，每转 60° 窗内同时换出新变装头像与汉字，外圈对应双注音组词。</p>
            </div>
          </div>
        ) : (
          /* COMPONENT ②: EXACT 182mm x 182mm CARTOON LOWER FACE-SWAP PETAL BASE DISC */
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-2">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Scissors className="h-4 w-4 text-emerald-700" />
              <span>
                沿花瓣外轮廓剪下「{theme.themeName}」下层变装旋转底盘（实寸 Ø182mm），中心 ⊕ 与组件①叠合穿两脚钉
              </span>
            </div>

            {/* 1 viewBox unit = 1mm! viewBox 186x186 -> width 186mm, center (93,93), outer R=91mm, inner disc R=66mm, slot R=44mm */}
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
                const slotCostume = costumes[idx];

                // EXACT R = 44mm matching Component ① cutout window radius!
                const slotRad = (centerDeg * Math.PI) / 180;
                const sx = 93 + 44 * Math.cos(slotRad);
                const sy = 93 + 44 * Math.sin(slotRad);

                return (
                  <g key={`${petal.char}-${idx}`}>
                    <path
                      d={`M ${x4} ${y4} L ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} Z`}
                      fill={isPrimary ? p.petalPrimary : p.petalSecondary}
                      stroke="#334155"
                      strokeWidth="0.7"
                      strokeDasharray="2 1"
                    />
                    <g transform={`rotate(${centerDeg + 90} 93 93)`}>
                      <text
                        x="93"
                        y="11"
                        textAnchor="middle"
                        fontSize="5.8"
                        fontWeight="800"
                        fill={isPrimary ? p.petalPrimaryText : p.petalSecondaryText}
                      >
                        {petal.words[0]} · {petal.words[1]}
                      </text>
                      <text
                        x="93"
                        y="17.2"
                        textAnchor="middle"
                        fontSize="3.8"
                        fontWeight="600"
                        fill={isPrimary ? p.petalPrimarySubText : p.petalSecondarySubText}
                      >
                        {petal.wordPinyins[0]} / {petal.wordPinyins[1]}
                      </text>
                      <rect
                        x="78"
                        y="19.2"
                        width="30"
                        height="5.4"
                        rx="2.7"
                        fill={slotCostume.accentHex}
                      />
                      <text
                        x="93"
                        y="23.1"
                        textAnchor="middle"
                        fontSize="3.4"
                        fontWeight="800"
                        fill="#FFFFFF"
                      >
                        {slotCostume.label}
                      </text>
                    </g>

                    {/* Inner rotating FACE-SWAP HEAD + PINYIN + GLYPH at exact R = 44mm (upright inside cutout window!) */}
                    <g transform={`translate(${sx}, ${sy}) rotate(${centerDeg - windowDeg})`}>
                      <rect
                        x="-10.5"
                        y="-17.5"
                        width="21"
                        height="17"
                        rx="3.5"
                        fill={slotCostume.bgHex}
                        opacity="0.75"
                      />
                      <g transform="translate(-9, -17.5) scale(0.18)">
                        <SwappingCostumeHeadGroup
                          themeId={themeId}
                          mascotKind={theme.mascotKind}
                          costume={slotCostume}
                        />
                      </g>
                      <text
                        x="0"
                        y="3.8"
                        textAnchor="middle"
                        fontSize="4.2"
                        fontWeight="800"
                        fill="#C2410C"
                      >
                        {petal.pinyin}
                      </text>
                      <text
                        x="0"
                        y="15.8"
                        textAnchor="middle"
                        fontSize="13.5"
                        fontWeight="700"
                        className="font-kai"
                        fill={mode === 'stem-wheel' ? '#C62828' : '#0F172A'}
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
              {themeId === 'beatbox' && (
                <circle
                  cx="93"
                  cy="93"
                  r="61"
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth="0.4"
                  opacity="0.3"
                />
              )}
              {/* Center brad pin crosshair ⊕ */}
              <circle cx="93" cy="93" r="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="0.7" />
              <line x1="90.5" y1="93" x2="95.5" y2="93" stroke="#B45309" strokeWidth="0.6" />
              <line x1="93" y1="90.5" x2="93" y2="95.5" stroke="#B45309" strokeWidth="0.6" />
            </svg>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
        <span>{activeComp.cutTip}</span>
        <span className="font-semibold text-slate-700">
          字趣启蒙 · {theme.themeName} · {activeComp.code}（100% 实际比例打印）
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
  const costumes = resolveSlotCostumes(
    items.map((e) => ({ char: e.char, word: e.words[0], radicalSymbol: radical.symbol }))
  );

  return (
    <div className="space-y-3" data-testid="craft-flip-peek-preview">
      <div
        className="rounded-2xl border-2 bg-[#FFFDF8] p-4 space-y-3"
        style={{ borderColor: `${p.cardStroke}55` }}
      >
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="点击任意戴着「?」面罩的小门，掀开揭晓变装与新字！"
        />

        <MascotStoryRibbon
          mascotName={theme.mascotName}
          mascotLine={`猜猜「?」面罩下面藏着哪套字义变装？点击小门立刻揭晓！`}
          ribbonFill={p.ribbonFill}
          stageBg={p.stageBg}
          cardStroke={p.cardStroke}
        />

        {viewMode === 'assembled' ? (
          <div
            className="rounded-2xl border-2 bg-white overflow-hidden shadow-xs"
            style={{ borderColor: p.cardStroke }}
          >
            {/* Top Glue Binding Strip with Cartoon Mascot */}
            <div
              className="px-3.5 py-2 flex items-center justify-between text-xs font-extrabold"
              style={{ backgroundColor: p.ribbonFill, color: p.ribbonText }}
            >
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-white/95 p-0.5 shrink-0">
                  <CraftMascotSvg
                    kind={theme.mascotKind}
                    accessory={theme.beatboxAccessory}
                    size={30}
                  />
                </div>
                <span>
                  【{radical.symbol} {radical.name} · 神秘变装翻翻猜字板】
                </span>
              </div>
              <span className="text-[10.5px] opacity-95 hidden sm:inline">
                顶部粘合条 · 点小门摘面罩变装
              </span>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-3"
              style={{ backgroundColor: p.stageBg }}
            >
              {items.map((entry, idx) => {
                const open = Boolean(flippedMap[entry.char]);
                const slotCostume = costumes[idx];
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
                    className="relative h-[168px] rounded-2xl text-left cursor-pointer"
                    style={{ perspective: '800px' }}
                  >
                    {/* LOWER LAYER: COMPONENT ② UNMASKED COSTUME REVEAL ANSWER CELL */}
                    <div
                      className="absolute inset-0 rounded-2xl border-2 bg-white p-3 flex flex-col justify-between shadow-inner"
                      style={{ borderColor: slotCostume.accentHex }}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-white"
                          style={{ backgroundColor: slotCostume.accentHex }}
                        >
                          变装：{slotCostume.label}
                        </span>
                        <span className="text-[#C2410C] font-extrabold">{entry.pinyin}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div
                          className="rounded-xl p-1 shrink-0"
                          style={{ backgroundColor: slotCostume.bgHex }}
                        >
                          <SwappingCostumeHeadSvg
                            themeId={themeId}
                            mascotKind={theme.mascotKind}
                            costume={slotCostume}
                            mystery={false}
                            size={44}
                          />
                        </div>
                        <span className="font-kai text-3xl font-bold text-slate-900 leading-none shrink-0">
                          {entry.char}
                        </span>
                        <div className="text-[10.5px] space-y-0.5 min-w-0 flex-1">
                          <div className="font-extrabold text-slate-900 leading-tight">
                            {entry.words.join('·')}
                          </div>
                          <div className="text-slate-600 line-clamp-2 leading-tight">
                            {entry.mnemonic}
                          </div>
                        </div>
                      </div>
                      <div className="text-[10px] text-teal-700 font-semibold">再点一次合上神秘门</div>
                    </div>

                    {/* UPPER LAYER: COMPONENT ① MYSTERY ? VISOR HINGED FLIP DOOR */}
                    <div
                      className="absolute inset-0 rounded-2xl border-2 p-3 flex flex-col justify-between shadow-xs transition-transform duration-500"
                      style={{
                        backgroundColor: p.doorFill,
                        borderColor: p.doorStroke,
                        transformOrigin: 'left center',
                        transform: open ? 'rotateY(-112deg)' : 'rotateY(0deg)',
                        backfaceVisibility: 'hidden',
                      }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <SwappingCostumeHeadSvg
                            themeId={themeId}
                            mascotKind={theme.mascotKind}
                            costume={slotCostume}
                            mystery={true}
                            size={40}
                          />
                          <span className="text-[11px] font-extrabold text-slate-800 truncate">
                            神秘变装 #{idx + 1}
                          </span>
                        </div>
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold shrink-0"
                          style={{ backgroundColor: p.ribbonFill, color: p.ribbonText }}
                        >
                          掀开变装
                        </span>
                      </div>
                      <div className="text-center font-kai text-3xl font-bold text-slate-900">
                        <span className="text-[#C62828]">{radical.symbol}</span> + {entry.partner} = ？
                      </div>
                      <p className="text-[10.5px] text-slate-700 bg-white/85 rounded-lg px-2 py-1 line-clamp-2">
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
                {items.map((e, idx) => (
                  <div
                    key={e.char}
                    className="rounded-lg border-2 border-dashed border-red-400 border-l-slate-400 p-2 text-center flex flex-col items-center gap-0.5"
                    style={{ backgroundColor: p.doorFill }}
                  >
                    <SwappingCostumeHeadSvg
                      themeId={themeId}
                      mascotKind={theme.mascotKind}
                      costume={costumes[idx]}
                      mystery={true}
                      size={30}
                    />
                    <div className="font-kai text-lg font-bold text-slate-900">
                      <span className="text-[#C62828]">{radical.symbol}</span>+{e.partner}=?
                    </div>
                    <div className="text-[9px] text-red-600 font-semibold">✂️ 剪开三边成翻门</div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            <div className="rounded-xl border-2 border-dashed border-teal-300 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-teal-900">{compB.code}：{compB.name}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {items.map((e, idx) => (
                  <div
                    key={e.char}
                    className="rounded-lg border border-teal-400 bg-teal-50/40 p-2 flex items-center justify-center gap-1.5"
                  >
                    <SwappingCostumeHeadSvg
                      themeId={themeId}
                      mascotKind={theme.mascotKind}
                      costume={costumes[idx]}
                      mystery={false}
                      size={30}
                    />
                    <span className="font-kai text-2xl font-bold text-slate-900">{e.char}</span>
                    <div className="text-left text-[9px]">
                      <div className="font-bold text-[#C2410C]">{e.pinyin}</div>
                      <div className="text-slate-700">{costumes[idx].label}</div>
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
  const costumes = resolveSlotCostumes(
    items.map((e) => ({ char: e.char, word: e.words[0], radicalSymbol: radical.symbol }))
  );
  const [compA, compB] = RADICAL_CRAFT_META['flip-peek'].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;

  return (
    <section
      className="print-page rounded-lg border border-slate-300 bg-white p-4 shadow-sm flex flex-col justify-between min-h-[1060px] print:min-h-[274mm]"
      data-testid={`craft-print-page-flip-peek-${componentRole}`}
    >
      <div className="flex-1 flex flex-col gap-3 items-center">
        <div className="w-full">
          <EpsonPageMaterialBanner
            material={material}
            componentCode={activeComp.code}
            componentName={activeComp.name}
            dimensionSpec={activeComp.dimensionSpec}
            pageTitle={`${radical.symbol} ${radical.name} · 神秘变装翻翻猜字板`}
            pageIndex={pageIndex}
            totalPages={totalPages}
            batchLabel={batchLabel}
          />
        </div>

        {/* Exact 180mm x 226mm aligned board (same outer & cell coordinates on both Part A & Part B!) */}
        <div
          className="border-[0.8mm] border-dashed border-slate-700 rounded-xl overflow-hidden flex flex-col bg-white"
          style={{ width: '180mm', height: '226mm' }}
        >
          {/* Exact 14mm Top Alignment & Glue Strip */}
          <div
            className="shrink-0 px-3 flex items-center justify-between border-b-[0.6mm] border-dashed text-xs font-extrabold"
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
            <span className="flex items-center gap-2">
              {componentRole === 'part-a' && (
                <span className="rounded bg-white/95 p-0.5 inline-flex">
                  <CraftMascotSvg
                    kind={theme.mascotKind}
                    accessory={theme.beatboxAccessory}
                    size={26}
                  />
                </span>
              )}
              <span>
                {componentRole === 'part-a'
                  ? '▲ 顶部涂胶粘合条（与组件②底板顶部红框对齐粘牢）'
                  : '▲ 涂胶对齐区（请将组件①上层翻门盖板顶部贴齐此框）'}
              </span>
            </span>
            <span>
              {radical.symbol} {radical.name} · {theme.themeName} · {activeComp.code}
            </span>
          </div>

          {/* Exact 2x3 Aligned Grid (6 cells x 86mm x 66mm) */}
          <div className="flex-1 grid grid-cols-2 grid-rows-3 gap-[3mm] p-[3mm]">
            {items.map((entry, idx) => {
              const c = costumes[idx];
              return componentRole === 'part-a' ? (
                <div
                  key={`${entry.char}-${idx}`}
                  className="rounded-lg p-2.5 flex flex-col justify-between relative"
                  style={{
                    backgroundColor: p.doorFill,
                    borderTop: '0.7mm dashed #DC2626',
                    borderRight: '0.7mm dashed #DC2626',
                    borderBottom: '0.7mm dashed #DC2626',
                    borderLeft: '0.9mm dotted #475569',
                  }}
                >
                  <div className="flex items-center justify-between text-[9px] font-bold">
                    <div className="flex items-center gap-1.5">
                      <SwappingCostumeHeadSvg
                        themeId={themeId}
                        mascotKind={theme.mascotKind}
                        costume={c}
                        mystery={true}
                        size={38}
                      />
                      <span className="text-slate-700 leading-tight">
                        ← 折痕勿剪<br />神秘面罩 #{idx + 1}
                      </span>
                    </div>
                    <span className="text-red-600">✂️ 剪红虚线三边</span>
                  </div>
                  <div className="text-center font-kai text-[40px] font-bold text-slate-900 leading-none">
                    <span className="text-[#C62828]">{radical.symbol}</span> + {entry.partner} = ？
                  </div>
                  <div className="text-[9.5px] text-slate-700 leading-snug bg-white/85 rounded px-2 py-1 border border-slate-200/70">
                    掀门摘面罩线索：{entry.mnemonic.replaceAll(entry.char, '□')}
                  </div>
                </div>
              ) : (
                <div
                  key={`${entry.char}-${idx}`}
                  className="border-[0.6mm] rounded-lg p-2.5 flex flex-col justify-between"
                  style={{ backgroundColor: c.bgHex, borderColor: c.accentHex }}
                >
                  <div className="flex items-center justify-between text-[9.5px] font-bold">
                    <span
                      className="rounded-md px-1.5 py-0.5 text-[9px] font-extrabold text-white"
                      style={{ backgroundColor: c.accentHex }}
                    >
                      变装揭晓：{c.label}
                    </span>
                    <span className="text-xs font-extrabold text-[#C2410C]">{entry.pinyin}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-white p-1 border border-slate-200 shrink-0">
                      <SwappingCostumeHeadSvg
                        themeId={themeId}
                        mascotKind={theme.mascotKind}
                        costume={c}
                        mystery={false}
                        size={48}
                      />
                    </div>
                    <div
                      className="w-[18mm] h-[20mm] rounded-lg border-2 bg-white flex items-center justify-center shrink-0"
                      style={{ borderColor: c.accentHex }}
                    >
                      <span className="font-kai text-[44px] font-bold text-slate-900 leading-none">
                        {entry.char}
                      </span>
                    </div>
                    <div className="space-y-0.5 text-[10.5px] min-w-0">
                      <div className="font-extrabold text-slate-900">{entry.words.join(' · ')}</div>
                      <div className="text-[9.5px] text-slate-700 leading-snug">{entry.mnemonic}</div>
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-600">□ 猜对变装  □ 会读会组词</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
        <span>{activeComp.cutTip}</span>
        <span className="font-semibold text-slate-700">
          字趣启蒙 · {theme.themeName} · {activeComp.code}
        </span>
      </div>
    </section>
  );
};

/* ============================================================================
 * 5) 冰箱磁贴 / 不干胶拼字套装 — COMPONENT ① CARTOON PLAY BOARD + COMPONENT ② MOVABLE TILES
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
  const costumes = resolveSlotCostumes(
    tileEntries.map((e) => ({ char: e.char, word: e.words[0], radicalSymbol: radical.symbol }))
  );
  const matchedCostume = costumes[matchedIdx];

  const selectTile = (entry: CraftComboEntry) => {
    setPickedPartner(entry.partner);
    playCraftToySound(themeId, 'snap', soundEnabled);
    onSpeakText(`${entry.char}，${entry.words[0]}。${entry.mnemonic}`);
  };

  return (
    <div className="space-y-3" data-testid="craft-magnet-sticker-preview">
      <div
        className="rounded-2xl border-2 p-4 space-y-3"
        style={{ borderColor: `${p.cardStroke}66`, backgroundColor: p.stageBg }}
      >
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint={`拖入或点击下方「变装磁贴字块」，让${theme.mascotName}在舞台瞬间换装拼新字！`}
        />

        <MascotStoryRibbon
          mascotName={theme.mascotName}
          costumeLabel={matchedCostume?.label}
          costumeAccent={matchedCostume?.accentHex}
          mascotLine={matchedCostume?.reactionLine ?? theme.mascotLine}
          ribbonFill={p.ribbonFill}
          stageBg={p.stageBg}
          cardStroke={p.cardStroke}
        />

        {viewMode === 'assembled' ? (
          <div className="space-y-4">
            {/* COMPONENT ① CARTOON DRESS-UP PLAY BOARD DOCK */}
            <div
              className="rounded-2xl border-2 bg-white p-4 space-y-3 shadow-xs"
              style={{ borderColor: p.cardStroke }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-extrabold text-slate-900">
                  <CraftMascotSvg
                    kind={theme.mascotKind}
                    accessory={theme.beatboxAccessory}
                    size={34}
                  />
                  <div>
                    <div>{theme.magnet.stageTitle} · 变装拼字舞台</div>
                    <div className="text-[10.5px] font-medium text-slate-500">
                      组件 ① 底板（{partAMaterial.shortName}）
                    </div>
                  </div>
                </div>
                {matched && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${matched.char}，${matched.words[0]}。${matched.mnemonic}`)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: p.ribbonFill }}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>朗读「{matched.char}」</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-1">
                <div
                  className="w-[78px] h-[94px] sm:w-[88px] sm:h-[100px] rounded-2xl border-2 border-[#C62828] bg-red-50/80 shadow-xs flex flex-col items-center justify-center"
                >
                  <span className="text-[10px] font-bold text-[#C62828]">{theme.magnet.leftSlotLabel}</span>
                  <span className="font-kai text-4xl font-bold text-[#C62828] leading-none mt-1">
                    {radical.symbol}
                  </span>
                </div>
                <span className="text-xl font-black text-slate-400">+</span>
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
                  className={`w-[86px] h-[94px] sm:w-[96px] sm:h-[100px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${
                    dragOverSlot ? 'scale-105' : ''
                  }`}
                  style={{
                    borderColor: dragOverSlot ? p.ribbonFill : p.cardStroke,
                    backgroundColor: dragOverSlot ? p.cardFill : p.stageBg,
                  }}
                >
                  {matchedCostume && (
                    <SwappingCostumeHeadSvg
                      themeId={themeId}
                      mascotKind={theme.mascotKind}
                      costume={matchedCostume}
                      size={36}
                    />
                  )}
                  <span className="text-[10px] font-bold text-[#C2410C] leading-none mt-0.5">
                    {matched?.pinyin}
                  </span>
                  <span className="font-kai text-3xl font-bold text-slate-900 leading-none">
                    {matched?.partner}
                  </span>
                </div>
                <span className="text-xl font-black text-slate-400">=</span>

                {/* BIG LIVE DRESS-UP TRANSFORMATION SHOWCASE */}
                {matched && matchedCostume && (
                  <div
                    className="min-w-[168px] sm:min-w-[196px] h-[94px] sm:h-[100px] rounded-2xl border-2 px-3 flex items-center justify-center gap-3 shadow-xs"
                    style={{
                      borderColor: matchedCostume.accentHex,
                      backgroundColor: matchedCostume.bgHex,
                    }}
                    data-testid="magnet-hero-transformation"
                  >
                    <SwappingCostumeHeadSvg
                      themeId={themeId}
                      mascotKind={theme.mascotKind}
                      costume={matchedCostume}
                      size={74}
                    />
                    <div className="flex flex-col items-center">
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold text-white"
                        style={{ backgroundColor: matchedCostume.accentHex }}
                      >
                        {matchedCostume.label}
                      </span>
                      <span className="font-kai text-4xl font-bold text-slate-900 leading-none mt-1">
                        {matched.char}
                      </span>
                      <span className="text-[11px] font-extrabold text-slate-800 mt-0.5">
                        {matched.words[0]}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* COMPONENT ② DRAGGABLE / CLICKABLE COSTUMED CARTOON MAGNET TILES */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-800">
                组件 ② 变装可移动字块（{partBMaterial.shortName} · 拖入或点击换装）：
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-[440px] mx-auto">
                {tileEntries.map((entry, idx) => {
                  const isActive = matched?.char === entry.char;
                  const c = costumes[idx];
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
                      className={`h-[86px] rounded-2xl border-2 px-1.5 py-1.5 flex flex-col items-center justify-between transition-all cursor-grab active:cursor-grabbing ${
                        isActive ? 'shadow-md scale-[1.03]' : 'bg-white/95 hover:scale-[1.03]'
                      }`}
                      style={
                        isActive
                          ? { borderColor: c.accentHex, backgroundColor: c.bgHex }
                          : { borderColor: `${p.cardStroke}66`, backgroundColor: '#FFFFFF' }
                      }
                    >
                      <SwappingCostumeHeadSvg
                        themeId={themeId}
                        mascotKind={theme.mascotKind}
                        costume={c}
                        size={34}
                      />
                      <span className="font-kai text-xl font-bold text-slate-900 leading-none">
                        {entry.partner}
                      </span>
                      <span
                        className="rounded px-1 text-[8.5px] font-extrabold text-white leading-tight truncate max-w-full"
                        style={{ backgroundColor: c.accentHex }}
                      >
                        {c.label}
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
              <div
                className="rounded-lg border p-3 flex items-center justify-center gap-2"
                style={{ backgroundColor: p.stageBg, borderColor: `${p.cardStroke}55` }}
              >
                <div className="w-12 h-12 rounded-lg border-2 border-dashed border-red-400 bg-white flex items-center justify-center text-[9.5px] text-red-700 font-bold text-center leading-tight">
                  {theme.magnet.leftSlotLabel}
                </div>
                <span>+</span>
                <div className="w-12 h-12 rounded-lg border-2 border-dashed border-slate-500 bg-white flex items-center justify-center text-[9.5px] text-slate-700 font-bold text-center leading-tight">
                  变装部件
                </div>
                <span>=</span>
                <div
                  className="w-16 h-12 rounded-lg border-2 flex items-center justify-center text-[9.5px] text-slate-900 font-bold text-center leading-tight px-1"
                  style={{ backgroundColor: p.cardFill, borderColor: p.cardStroke }}
                >
                  变身舞台
                </div>
              </div>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            <div className="rounded-xl border-2 border-dashed border-blue-300 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-blue-900">
                {compB.code}：{compB.name}（{partBMaterial.shortName}）
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center py-1">
                <span className="w-11 h-11 rounded-lg border-2 border-dashed border-[#C62828] bg-red-50 font-kai text-xl font-bold text-[#C62828] flex items-center justify-center">
                  {radical.symbol}
                </span>
                {tileEntries.slice(0, 5).map((e, idx) => (
                  <span
                    key={e.char}
                    className="w-11 h-11 rounded-lg border-2 border-dashed bg-white flex flex-col items-center justify-center"
                    style={{ borderColor: p.cardStroke }}
                  >
                    <SwappingCostumeHeadSvg
                      themeId={themeId}
                      mascotKind={theme.mascotKind}
                      costume={costumes[idx]}
                      size={18}
                    />
                    <span className="font-kai text-sm font-bold text-slate-900 leading-none">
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
  const costumes = resolveSlotCostumes(
    partnerItems.map((e) => ({ char: e.char, word: e.words[0], radicalSymbol: radical.symbol }))
  );
  const [compA, compB] = RADICAL_CRAFT_META['magnet-sticker'].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;

  return (
    <section
      className="print-page rounded-lg border border-slate-300 bg-white p-4 shadow-sm flex flex-col justify-between min-h-[1060px] print:min-h-[274mm]"
      data-testid={`craft-print-page-magnet-sticker-${componentRole}`}
    >
      <div className="flex-1 flex flex-col gap-4">
        <EpsonPageMaterialBanner
          material={material}
          componentCode={activeComp.code}
          componentName={activeComp.name}
          dimensionSpec={activeComp.dimensionSpec}
          pageTitle={`${radical.symbol} ${radical.name} · ${theme.magnet.stageTitle}（变装拼字版）`}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />

        {componentRole === 'part-a' ? (
          /* COMPONENT ①: CARTOON PLAY MAT & DOCKING SLOTS (44x44mm slots matching 40x40mm tiles!) */
          <div className="flex-1 flex flex-col justify-between gap-4 py-1">
            {/* Hero Assembly Stage */}
            <div
              className="rounded-2xl border-[0.9mm] p-5 space-y-4"
              style={{ borderColor: p.cardStroke, backgroundColor: p.stageBg }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CraftMascotSvg
                    kind={theme.mascotKind}
                    accessory={theme.beatboxAccessory}
                    size={56}
                  />
                  <div>
                    <div className="text-lg font-extrabold text-slate-900">
                      【{radical.symbol} {radical.name}】{theme.magnet.stageTitle} · 变装拼字舞台
                    </div>
                    <div className="text-xs text-slate-700">
                      把「组件② 变装软磁/贴纸字块」放进下方 44×44mm 凹槽，角色秒换装拼出新字！
                    </div>
                  </div>
                </div>
                <span
                  className="rounded-lg px-2.5 py-1 text-xs font-extrabold"
                  style={{ backgroundColor: p.ribbonFill, color: p.ribbonText }}
                >
                  组件 ① 底板
                </span>
              </div>

              {/* 2 Parallel Assembly Rows */}
              {[1, 2].map((rowNum) => (
                <div
                  key={rowNum}
                  className="rounded-xl bg-white border p-4 flex items-center justify-around"
                  style={{ borderColor: `${p.cardStroke}55` }}
                >
                  <div
                    className="rounded-xl border-[0.7mm] border-dashed border-[#C62828] bg-red-50/40 flex flex-col items-center justify-center text-center"
                    style={{ width: '44mm', height: '44mm' }}
                  >
                    <span className="text-[11px] font-extrabold text-[#C62828]">
                      {theme.magnet.leftSlotLabel}
                    </span>
                    <span className="text-[9.5px] text-slate-500 mt-1">放入「{radical.symbol}」字块</span>
                  </div>

                  <span className="text-3xl font-black text-slate-400">+</span>

                  <div
                    className="rounded-xl border-[0.7mm] border-dashed flex flex-col items-center justify-center text-center"
                    style={{
                      width: '44mm',
                      height: '44mm',
                      borderColor: p.cardStroke,
                      backgroundColor: p.stageBg,
                    }}
                  >
                    <span className="text-[11px] font-extrabold text-slate-800">
                      变装部件槽
                    </span>
                    <span className="text-[9.5px] text-slate-500 mt-1">放入带头像字块</span>
                  </div>

                  <span className="text-3xl font-black text-slate-400">=</span>

                  <div
                    className="rounded-xl border-[0.8mm] flex flex-col items-center justify-center text-center px-2"
                    style={{
                      width: '44mm',
                      height: '44mm',
                      borderColor: p.cardStroke,
                      backgroundColor: p.cardFill,
                    }}
                  >
                    <span className="text-xs font-extrabold text-slate-900">
                      变身新字舞台
                    </span>
                    <span className="text-[10px] text-slate-700 mt-1">说出装扮并组 1 个词</span>
                    <span className="text-base text-amber-500 mt-2">☆ ☆ ☆</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Parent Dictation Challenge Checklist with Costume Clues */}
            <div className="rounded-2xl border border-slate-300 bg-white p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                {theme.mascotName}变装闯关任务单（家长读词语与装扮提示，宝宝用组件②字块拼出对应汉字后打勾）：
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {partnerItems.slice(0, 6).map((e, i) => (
                  <div
                    key={e.char}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-teal-800">关 {i + 1}</span>
                      <strong className="text-slate-900">{e.words[0]}</strong>
                      <span
                        className="rounded px-1 text-[9.5px] font-bold text-white"
                        style={{ backgroundColor: costumes[i].accentHex }}
                      >
                        {costumes[i].label}
                      </span>
                    </div>
                    <span className="text-slate-400 text-[11px] shrink-0">□ 已拼出</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* COMPONENT ②: EXACT 40x40mm CARTOON COSTUMED CUTOUT MAGNET / STICKER TILES */
          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#C62828] flex items-center gap-1.5">
                <Scissors className="h-3.5 w-3.5" />
                <span>一、朱红偏旁磁贴/贴纸块 × 4（每块 40×40mm，精准落入组件①凹槽）</span>
              </div>
              <div className="grid grid-cols-4 gap-3 justify-items-center">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border-[0.7mm] border-dashed border-[#C62828] bg-red-50/50 flex flex-col items-center justify-center relative overflow-hidden"
                    style={{ width: '40mm', height: '40mm' }}
                  >
                    <div
                      className="absolute top-0 inset-x-0 h-[2mm]"
                      style={{ backgroundColor: '#DC2626', opacity: 0.7 }}
                    />
                    <span className="text-[10px] font-bold text-[#C62828] mt-1">{radical.name}</span>
                    <span className="font-kai text-[56px] font-bold text-[#C62828] leading-none my-0.5">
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
                <span>二、{theme.themeName}变装部件磁贴/贴纸块 × {partnerItems.length}（每块 40×40mm，含字义变装头像）</span>
              </div>
              <div className="grid grid-cols-4 gap-3 justify-items-center">
                {partnerItems.map((entry, idx) => {
                  const c = costumes[idx];
                  return (
                    <div
                      key={`${entry.char}-${idx}`}
                      className="rounded-xl border-[0.7mm] border-dashed flex flex-col items-center justify-between py-[1.8mm] px-1 relative overflow-hidden"
                      style={{
                        width: '40mm',
                        height: '40mm',
                        borderColor: c.accentHex,
                        backgroundColor: c.bgHex,
                      }}
                    >
                      <SwappingCostumeHeadSvg
                        themeId={themeId}
                        mascotKind={theme.mascotKind}
                        costume={c}
                        size={52}
                      />
                      <span
                        className="rounded-full px-1.5 py-[0.2mm] text-[7.5px] font-extrabold text-white leading-none"
                        style={{ backgroundColor: c.accentHex }}
                      >
                        {c.label}
                      </span>
                      <div className="flex items-baseline gap-1 leading-none">
                        <span className="text-[10px] font-bold text-[#C2410C]">{entry.pinyin}</span>
                        <span className="font-kai text-[32px] font-bold text-slate-900 leading-none">
                          {entry.partner}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="rounded-xl border border-dashed p-3 flex items-center justify-between"
              style={{ borderColor: p.cardStroke, backgroundColor: p.stageBg }}
            >
              <div className="text-xs text-slate-900 font-semibold flex items-center gap-2">
                <CraftMascotSvg
                  kind={theme.mascotKind}
                  accessory={theme.beatboxAccessory}
                  size={34}
                />
                <span>剪下右侧「{theme.themeName}」奖励小贴，孩子每拼对 2 个变装字奖励 1 颗贴在底板上：</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {theme.magnet.rewardBadges.map((badge) => (
                  <div
                    key={badge}
                    className="w-[16mm] h-[16mm] rounded-full border-[0.6mm] border-dashed bg-white flex items-center justify-center text-[8.5px] font-extrabold text-slate-900 text-center leading-tight px-1"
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
          字趣启蒙 · {theme.themeName} · {activeComp.code}
        </span>
      </div>
    </section>
  );
};
