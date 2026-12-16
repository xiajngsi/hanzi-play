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
  getRadicalCardMotif,
  getRadicalCraftStructure,
  RADICAL_CRAFT_META,
  type CraftComboEntry,
  type CraftComponentRole,
  type EpsonMaterialProfile,
  type RadicalCardMotif,
  type StemWheelData,
} from '../utils/radicalCraftEngine';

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
      className={`rounded-lg border-2 ${material.borderClass} ${material.bgClass} px-3 py-1.5 flex items-center justify-between gap-2 shrink-0`}
      data-testid="epson-page-material-banner"
    >
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
          <span
            className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white shrink-0"
            style={{ backgroundColor: material.accentHex }}
          >
            Epson L4266：{material.shortName}
          </span>
          <span className="inline-flex items-center rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
            {componentCode} · {componentName}
          </span>
          <span className={`font-bold ${material.textClass} truncate`}>{pageTitle}</span>
          {batchLabel && (
            <span className="text-[10px] text-slate-600 font-medium">({batchLabel})</span>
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
 * Cute storybook vector motif for themed radical cards & wheel covers
 */
const RadicalMotifSvg: React.FC<{
  motif: RadicalCardMotif;
  size?: number;
}> = ({ motif, size = 64 }) => {
  if (motif === 'water-drop') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
        <path
          d="M40 8 C40 8 15 36 15 51 C15 65 26 74 40 74 C54 74 65 65 65 51 C65 36 40 8 40 8 Z"
          fill="#E0F2FE"
          stroke="#0284C7"
          strokeWidth="3"
        />
        <ellipse cx="30" cy="48" rx="3.2" ry="4" fill="#1E293B" />
        <ellipse cx="50" cy="48" rx="3.2" ry="4" fill="#1E293B" />
        <circle cx="24" cy="54" r="3.5" fill="#FDA4AF" opacity="0.7" />
        <circle cx="56" cy="54" r="3.5" fill="#FDA4AF" opacity="0.7" />
        <path d="M35 56 Q40 61 45 56" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M27 33 Q24 41 26 45" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (motif === 'sun') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={i}
            x1="40"
            y1="8"
            x2="40"
            y2="16"
            stroke="#F59E0B"
            strokeWidth="3.5"
            strokeLinecap="round"
            transform={`rotate(${i * 30} 40 40)`}
          />
        ))}
        <circle cx="40" cy="40" r="22" fill="#FEF08A" stroke="#EA580C" strokeWidth="3" />
        <circle cx="33" cy="37" r="2.8" fill="#1E293B" />
        <circle cx="47" cy="37" r="2.8" fill="#1E293B" />
        <circle cx="27" cy="43" r="3" fill="#FB923C" opacity="0.65" />
        <circle cx="53" cy="43" r="3" fill="#FB923C" opacity="0.65" />
        <path d="M35 45 Q40 50 45 45" fill="none" stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (motif === 'door') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
        <path
          d="M16 70 L16 32 C16 16 26 10 40 10 C54 10 64 16 64 32 L64 70 Z"
          fill="#FEF3C7"
          stroke="#D97706"
          strokeWidth="3"
        />
        <line x1="40" y1="14" x2="40" y2="70" stroke="#D97706" strokeWidth="2.5" />
        <circle cx="34" cy="44" r="3" fill="#B45309" />
        <circle cx="46" cy="44" r="3" fill="#B45309" />
      </svg>
    );
  }
  if (motif === 'tree-stump') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
        <path
          d="M22 20 L58 20 L64 68 L16 68 Z"
          fill="#D97706"
          stroke="#78350F"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="40" cy="20" rx="18" ry="6" fill="#FDE68A" stroke="#78350F" strokeWidth="2.5" />
        <circle cx="33" cy="40" r="4.5" fill="#FFF" />
        <circle cx="47" cy="40" r="4.5" fill="#FFF" />
        <circle cx="34" cy="40" r="2.2" fill="#1E293B" />
        <circle cx="46" cy="40" r="2.2" fill="#1E293B" />
        <path d="M31 50 Q40 45 49 50" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M62 56 Q72 44 68 38 Q60 44 60 54" fill="#84CC16" stroke="#3F6212" strokeWidth="2" />
      </svg>
    );
  }
  if (motif === 'crescent-moon') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
        <path
          d="M48 12 C28 14 14 28 14 46 C14 62 28 72 46 72 C55 72 62 68 67 62 C52 63 39 53 39 38 C39 26 44 18 48 12 Z"
          fill="#FDE047"
          stroke="#CA8A04"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <polygon
          points="57,24 59,30 65,30 60,34 62,40 57,36 52,40 54,34 49,30 55,30"
          fill="#FB923C"
        />
      </svg>
    );
  }
  if (motif === 'cloud') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
        <path
          d="M22 50 C14 50 10 44 12 37 C14 31 20 28 26 30 C29 21 38 17 47 20 C54 22 58 28 59 34 C66 35 70 40 68 46 C66 50 61 50 57 50 Z"
          fill="#E0F2FE"
          stroke="#0284C7"
          strokeWidth="3"
        />
        <line x1="28" y1="57" x2="25" y2="66" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        <line x1="42" y1="57" x2="39" y2="66" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        <line x1="56" y1="57" x2="53" y2="66" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (motif === 'flower') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
        {[0, 72, 144, 216, 288].map((deg) => (
          <circle
            key={deg}
            cx="40"
            cy="22"
            r="12"
            fill="#BBF7D0"
            stroke="#16A34A"
            strokeWidth="2.5"
            transform={`rotate(${deg} 40 40)`}
          />
        ))}
        <circle cx="40" cy="40" r="12" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.5" />
      </svg>
    );
  }
  if (motif === 'flame') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
        <path
          d="M40 10 C56 26 62 42 58 56 C55 66 47 72 40 72 C31 72 22 65 21 53 C20 40 28 31 32 25 C32 32 36 33 38 30 C39 24 38 16 40 10 Z"
          fill="#FED7AA"
          stroke="#EA580C"
          strokeWidth="3"
        />
        <path
          d="M40 36 C48 45 50 56 46 63 C44 66 42 68 40 68 C35 68 31 63 32 55 C33 48 37 42 40 36 Z"
          fill="#FDE047"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="28" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />
      <circle cx="32" cy="36" r="3" fill="#1E293B" />
      <circle cx="48" cy="36" r="3" fill="#1E293B" />
      <circle cx="25" cy="42" r="3.5" fill="#FDA4AF" opacity="0.7" />
      <circle cx="55" cy="42" r="3.5" fill="#FDA4AF" opacity="0.7" />
      <path d="M33 46 Q40 53 47 46" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
};

function getPullCardColors(motif: RadicalCardMotif): {
  outerFill: string;
  outerStroke: string;
  innerFill: string;
  handleBg: string;
} {
  switch (motif) {
    case 'sun':
      return { outerFill: '#FEF08A', outerStroke: '#D97706', innerFill: '#FEF9C3', handleBg: '#0D9488' };
    case 'door':
      return { outerFill: '#FDE68A', outerStroke: '#D97706', innerFill: '#FFFBEB', handleBg: '#0F766E' };
    case 'tree-stump':
      return { outerFill: '#F59E0B', outerStroke: '#92400E', innerFill: '#FEF3C7', handleBg: '#15803D' };
    case 'crescent-moon':
      return { outerFill: '#FDE047', outerStroke: '#B45309', innerFill: '#FEF9C3', handleBg: '#0F766E' };
    case 'water-drop':
      return { outerFill: '#BAE6FD', outerStroke: '#0284C7', innerFill: '#F0F9FF', handleBg: '#0369A1' };
    case 'flower':
      return { outerFill: '#BBF7D0', outerStroke: '#15803D', innerFill: '#F0FDF4', handleBg: '#15803D' };
    case 'flame':
      return { outerFill: '#FED7AA', outerStroke: '#EA580C', innerFill: '#FFF7ED', handleBg: '#C2410C' };
    default:
      return { outerFill: '#CCFBF1', outerStroke: '#0F766E', innerFill: '#F0FDFA', handleBg: '#0F766E' };
  }
}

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

/* ============================================================================
 * 1) 偏旁识字抽拉卡 — REAL CUTOUT HOLE CARD + REAL DRAGGABLE LONG STRIP
 * ============================================================================ */

export const PullStripInteractivePreview: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  onSpeakText: (text: string) => void;
}> = ({ radical, entries, onSpeakText }) => {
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
  const motif = getRadicalCardMotif(radical);
  const layout = getRadicalCraftStructure(radical);
  const palette = getPullCardColors(motif);
  const [compA, compB] = RADICAL_CRAFT_META['pull-strip'].components;

  // Exact SVG geometry (viewBox 580 x 260)
  // Card sits in the center: x=152..428 (width=276), y=14..246 (height=232)
  // Real transparent cutout hole inside the card:
  //   - For enclosure (门): hole centered inside the door frame (x=256..324, w=68, h=86)
  //   - For top-bottom (艹/雨): hole below radical (x=256..324, w=68, h=86)
  //   - For left-right (氵/日/木): hole on right of radical (x=286..354, w=68, h=92)
  const hole =
    layout === 'enclosure'
      ? { x: 256, y: 112, w: 68, h: 86 }
      : layout === 'top-bottom'
        ? { x: 256, y: 116, w: 68, h: 84 }
        : { x: 286, y: 84, w: 68, h: 92 };

  const holeCenterX = hole.x + hole.w / 2;
  const stripY = hole.y - 2;
  const stripH = hole.h + 4;
  // Strictly CELL_W (78) > hole.w (68) so ONLY ONE character ever appears in the hole!
  const CELL_W = 78;
  const HANDLE_W = 54;
  const stripTotalW = HANDLE_W + count * CELL_W + HANDLE_W;

  // Base translation so cell `safeIdx` is centered EXACTLY inside the cutout hole
  const baseTranslateX = holeCenterX - (HANDLE_W + safeIdx * CELL_W + CELL_W / 2);
  // Clamp drag range so the strip stays between first and last character (with slight rubber bounce)
  const minTranslateX = holeCenterX - (HANDLE_W + (count - 1) * CELL_W + CELL_W / 2) - 24;
  const maxTranslateX = holeCenterX - (HANDLE_W + CELL_W / 2) + 24;
  const rawTranslateX = baseTranslateX + dragDeltaPx;
  const clampedTranslateX = Math.max(minTranslateX, Math.min(maxTranslateX, rawTranslateX));

  const selectIndex = (idx: number, speak = true) => {
    const clamped = Math.max(0, Math.min(count - 1, idx));
    setActiveIdx(clamped);
    setDragDeltaPx(0);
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
    const scaleX = rect.width > 0 ? 580 / rect.width : 1;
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

  const maskId = `pull-card-hole-mask-${radical.id}`;

  if (!active) return null;

  return (
    <div className="space-y-3" data-testid="craft-pull-strip-preview">
      <div className="rounded-2xl border border-amber-200/80 bg-[#FFFDF8] p-4 space-y-3">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="按住长纸条左右拖动，观察洞口里每次只显示 1 个字"
        />

        {viewMode === 'assembled' ? (
          <>
            {/* REAL 2-LAYER SVG: Sliding Strip behind Cutout-Hole Card */}
            <div className="w-full overflow-hidden rounded-xl bg-slate-100/70 border border-slate-200/80 p-2">
              <svg
                ref={svgRef}
                viewBox="0 0 580 260"
                className="w-full h-auto block select-none"
                style={{ touchAction: 'none' }}
                aria-label="偏旁抽拉卡可拖动互动预览"
              >
                <defs>
                  {/* REAL CUTOUT HOLE MASK: white = solid opaque card, black = transparent hole! */}
                  <mask id={maskId}>
                    <rect x="0" y="0" width="580" height="260" fill="white" />
                    <rect
                      x={hole.x}
                      y={hole.y}
                      width={hole.w}
                      height={hole.h}
                      rx="8"
                      fill="black"
                    />
                  </mask>
                </defs>

                {/* LAYER 1 (BEHIND CARD): REAL DRAGGABLE LONG COMPONENT STRIP */}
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
                  {/* Full physical paper strip background */}
                  <rect
                    x="0"
                    y="0"
                    width={stripTotalW}
                    height={stripH}
                    rx="10"
                    fill="#FFFFFF"
                    stroke="#64748B"
                    strokeWidth="2.2"
                  />

                  {/* Left colored handle tab */}
                  <rect
                    x="1"
                    y="1"
                    width={HANDLE_W - 1}
                    height={stripH - 2}
                    rx="9"
                    fill={palette.handleBg}
                  />
                  <text
                    x={HANDLE_W / 2}
                    y={stripH / 2 + 4}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    ← 拖动
                  </text>

                  {/* 6 consecutive partner character cells */}
                  {stripItems.map((entry, idx) => {
                    const cellX = HANDLE_W + idx * CELL_W;
                    const cellCenter = cellX + CELL_W / 2;
                    return (
                      <g key={`${entry.char}-${idx}`}>
                        {idx > 0 && (
                          <line
                            x1={cellX}
                            y1="8"
                            x2={cellX}
                            y2={stripH - 8}
                            stroke="#CBD5E1"
                            strokeWidth="1.5"
                            strokeDasharray="4 4"
                          />
                        )}
                        <text
                          x={cellCenter}
                          y={24}
                          textAnchor="middle"
                          fontSize="14"
                          fontWeight="700"
                          fill="#C2410C"
                        >
                          {entry.pinyin}
                        </text>
                        <text
                          x={cellCenter}
                          y={stripH - 20}
                          textAnchor="middle"
                          fontSize="46"
                          fontWeight="700"
                          className="font-kai"
                          fill="#0F172A"
                        >
                          {entry.partner}
                        </text>
                      </g>
                    );
                  })}

                  {/* Right colored handle tab */}
                  <rect
                    x={HANDLE_W + count * CELL_W}
                    y="1"
                    width={HANDLE_W - 1}
                    height={stripH - 2}
                    rx="9"
                    fill={palette.handleBg}
                  />
                  <text
                    x={HANDLE_W + count * CELL_W + HANDLE_W / 2}
                    y={stripH / 2 + 4}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    {radical.name.slice(0, 3)} →
                  </text>
                </g>

                {/* LAYER 2 (FRONT): OPAQUE RADICAL BASE CARD WITH REAL TRANSPARENT HOLE */}
                <g mask={`url(#${maskId})`} style={{ pointerEvents: 'none' }}>
                  {/* Drop shadow plate */}
                  <rect
                    x="154"
                    y="17"
                    width="274"
                    height="230"
                    rx="30"
                    fill="rgba(15, 23, 42, 0.10)"
                  />
                  {/* Main colored cartoon base card */}
                  <rect
                    x="152"
                    y="14"
                    width="274"
                    height="230"
                    rx="30"
                    fill={palette.outerFill}
                    stroke={palette.outerStroke}
                    strokeWidth="4"
                  />

                  {/* Header: motif + radical title */}
                  <g transform="translate(174, 24)">
                    <RadicalMotifSvg motif={motif} size={46} />
                  </g>
                  <text
                    x="298"
                    y="45"
                    textAnchor="middle"
                    fontSize="16"
                    fontWeight="800"
                    fill="#0F172A"
                  >
                    【{radical.name}】
                  </text>
                  <text
                    x="298"
                    y="64"
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="#334155"
                  >
                    大多与{radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')}有关
                  </text>

                  {/* Fixed Radical Position matching layout */}
                  {layout === 'enclosure' ? (
                    <text
                      x="290"
                      y="196"
                      textAnchor="middle"
                      fontSize="138"
                      className="font-kai"
                      fill="#0F172A"
                    >
                      {radical.symbol}
                    </text>
                  ) : layout === 'top-bottom' ? (
                    <text
                      x="290"
                      y="110"
                      textAnchor="middle"
                      fontSize="56"
                      fontWeight="700"
                      className="font-kai"
                      fill="#C62828"
                    >
                      {radical.symbol}
                    </text>
                  ) : (
                    <text
                      x="232"
                      y="162"
                      textAnchor="middle"
                      fontSize="84"
                      fontWeight="700"
                      className="font-kai"
                      fill="#C62828"
                    >
                      {radical.symbol}
                    </text>
                  )}

                  {/* Bottom badge strip */}
                  <rect
                    x="202"
                    y="206"
                    width="176"
                    height="26"
                    rx="13"
                    fill="rgba(255,255,255,0.92)"
                    stroke="#E2E8F0"
                    strokeWidth="1.5"
                  />
                  <text
                    x="290"
                    y="223"
                    textAnchor="middle"
                    fontSize="12.5"
                    fontWeight="700"
                    fill="#0F172A"
                  >
                    {radical.symbol} + {active.partner} = {active.char}（{active.words[0]}）
                  </text>
                </g>

                {/* CUTOUT WINDOW FRAME OVERLAY (Red dashed rim showing the physical hole edge) */}
                <rect
                  x={hole.x}
                  y={hole.y}
                  width={hole.w}
                  height={hole.h}
                  rx="8"
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  style={{ pointerEvents: 'none' }}
                />
                {/* Left & Right Slit Indicators on Card */}
                <line
                  x1={hole.x - 1}
                  y1={hole.y - 6}
                  x2={hole.x - 1}
                  y2={hole.y + hole.h + 6}
                  stroke="#DC2626"
                  strokeWidth="2"
                  opacity="0.45"
                  style={{ pointerEvents: 'none' }}
                />
                <line
                  x1={hole.x + hole.w + 1}
                  y1={hole.y - 6}
                  x2={hole.x + hole.w + 1}
                  y2={hole.y + hole.h + 6}
                  stroke="#DC2626"
                  strokeWidth="2"
                  opacity="0.45"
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
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>上一个</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectIndex(safeIdx + 1)}
                  disabled={safeIdx >= count - 1}
                  aria-label="向右拉动抽拉条"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <span>下一个</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSpeakText(`${active.char}，${active.words[0]}。${active.mnemonic}`)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0F5E55] cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>
                  朗读：{active.char}（{active.pinyin}）· {active.words[0]}
                </span>
              </button>
            </div>

            {/* Quick-jump Strip Cells */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {stripItems.map((entry, idx) => {
                const selected = idx === safeIdx;
                return (
                  <button
                    key={entry.char}
                    type="button"
                    onClick={() => selectIndex(idx)}
                    className={`rounded-xl border-2 px-1.5 py-1.5 flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-[#157A6E] bg-teal-50/70 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-orange-300'
                    }`}
                  >
                    <span className="text-[10px] font-semibold text-orange-700">{entry.pinyin}</span>
                    <span className="font-kai text-xl font-bold text-slate-900 leading-none">
                      {entry.partner}
                    </span>
                    <span className="text-[10px] text-slate-600">→ {entry.char}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          /* EXPLODED VIEW: SHOW THE 2 SEPARATE PRINTABLE PHYSICAL COMPONENTS CLEARLY */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="pull-strip-exploded-view">
            {/* Part A: Cutout Hole Card */}
            <div className="rounded-xl border-2 border-dashed border-teal-300 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-teal-900">
                <span>{compA.code}：{compA.name}</span>
                <span className="text-[10px] text-slate-500">单独打印</span>
              </div>
              <div className="flex justify-center py-1">
                <div
                  className="w-[188px] h-[156px] rounded-2xl border-[3px] p-2.5 flex flex-col items-center justify-between"
                  style={{ backgroundColor: palette.outerFill, borderColor: palette.outerStroke }}
                >
                  <div className="text-[11px] font-extrabold text-slate-900">【{radical.name}】</div>
                  <div className="flex items-center justify-center gap-2">
                    <span className="font-kai text-5xl font-bold text-[#C62828] leading-none">
                      {radical.symbol}
                    </span>
                    <div className="w-[46px] h-[62px] rounded-md border-2 border-dashed border-red-600 bg-white/90 flex flex-col items-center justify-center text-center">
                      <span className="text-[9px] font-extrabold text-red-600 leading-tight">
                        ✂️ 镂空<br />单字洞
                      </span>
                    </div>
                  </div>
                  <div className="text-[9px] font-semibold text-slate-700">洞口 24×34mm（只显1字）</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            {/* Part B: Long Draggable Strip */}
            <div className="rounded-xl border-2 border-dashed border-amber-300 bg-white p-3 space-y-2 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                <span>{compB.code}：{compB.name}</span>
                <span className="text-[10px] text-slate-500">单独打印</span>
              </div>
              <div className="py-5">
                <div className="w-full h-[64px] rounded-lg border-2 border-slate-700 bg-white flex items-stretch overflow-hidden">
                  <div
                    className="w-8 shrink-0 flex items-center justify-center text-[9px] font-bold text-white"
                    style={{ backgroundColor: palette.handleBg }}
                  >
                    ←拉
                  </div>
                  <div
                    className="flex-1 grid"
                    style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
                  >
                    {stripItems.map((e) => (
                      <div
                        key={e.char}
                        className="border-r border-dotted border-slate-300 last:border-r-0 flex flex-col items-center justify-center"
                      >
                        <span className="text-[8px] font-bold text-orange-700 leading-none">{e.pinyin}</span>
                        <span className="font-kai text-xl font-bold text-slate-900 leading-none mt-0.5">
                          {e.partner}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div
                    className="w-8 shrink-0 flex items-center justify-center text-[9px] font-bold text-white"
                    style={{ backgroundColor: palette.handleBg }}
                  >
                    拉→
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">{compB.dimensionSpec}</p>
            </div>
          </div>
        )}

        <p className="text-xs text-slate-700 bg-amber-50/70 border border-amber-200/70 rounded-lg px-3 py-2">
          <strong>趣味记忆口诀：</strong>
          {active.mnemonic}（常用词：{active.words.join('、')}）
        </p>
      </div>
    </div>
  );
};

/**
 * 1-PRINT) 1:1 MILLIMETER-CALIBRATED COMPONENT SHEETS FOR 偏旁识字抽拉卡
 * - part-a: 组件 ① 有洞偏旁底卡 (2 full-scale 136×116mm cutout cards with 24×34mm single-char hole!)
 * - part-b: 组件 ② 可拖动部件长条 (3 full-scale 186×34mm strips, 26mm/cell pitch > 24mm hole!)
 */
export const PullStripComponentPrintPage: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  material: EpsonMaterialProfile;
  componentRole: CraftComponentRole;
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({ radical, entries, material, componentRole, pageIndex, totalPages, batchLabel }) => {
  const motif = getRadicalCardMotif(radical);
  const layout = getRadicalCraftStructure(radical);
  const palette = getPullCardColors(motif);
  const stripItems = entries.slice(0, 6);
  const [compA, compB] = RADICAL_CRAFT_META['pull-strip'].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;

  const renderCutoutBaseCard = (copyIdx: number) => (
    <div
      key={`base-card-${copyIdx}`}
      className="relative flex flex-col items-center"
      style={{ width: '142mm' }}
    >
      <div className="w-full flex items-center justify-between text-[9.5px] font-bold text-slate-600 mb-1">
        <span className="flex items-center gap-1">
          <Scissors className="h-3 w-3" />
          <span>有洞底卡 #{copyIdx + 1} · 沿外虚线剪下，挖空红色单字洞口（或划开左右红竖线）</span>
        </span>
        <span className="text-slate-500">136×116mm</span>
      </div>

      {/* Exact 136mm x 116mm Cutout Base Card */}
      <div
        className="rounded-[9mm] border-[0.8mm] border-dashed border-slate-600 p-[2.5mm] bg-white"
        style={{ width: '136mm', height: '116mm' }}
      >
        <div
          className="w-full h-full rounded-[7mm] border-[1mm] relative flex flex-col justify-between px-[5mm] py-[3.5mm]"
          style={{
            backgroundColor: palette.outerFill,
            borderColor: palette.outerStroke,
          }}
        >
          {/* Card top header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RadicalMotifSvg motif={motif} size={38} />
              <div className="leading-tight">
                <div className="text-[13px] font-extrabold text-slate-900">【{radical.name}】</div>
                <div className="text-[10px] font-bold text-slate-700">
                  大多与{radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')}有关
                </div>
              </div>
            </div>
            <span className="text-[9px] font-bold text-slate-600 bg-white/80 rounded px-1.5 py-0.5">
              组件 ① 底卡
            </span>
          </div>

          {/* Center Fixed Radical + Exact 24mm x 34mm Cutout Hole (Strictly 1 Char!) */}
          <div className="flex-1 flex items-center justify-center relative">
            {layout === 'enclosure' ? (
              <div className="relative flex items-center justify-center" style={{ width: '62mm', height: '52mm' }}>
                <span className="font-kai text-[128px] leading-none text-slate-900 select-none">
                  {radical.symbol}
                </span>
                {/* Exact 24mm x 34mm cutout hole inside door frame */}
                <div
                  className="absolute bottom-[3mm] left-1/2 -translate-x-1/2 bg-white flex flex-col items-center justify-center text-center"
                  style={{
                    width: '24mm',
                    height: '34mm',
                    border: '0.7mm dashed #DC2626',
                  }}
                >
                  {/* Vertical cutter slits (38mm tall = 2mm above & below hole) */}
                  <div
                    className="absolute -left-[0.6mm] -top-[2mm] w-[0.6mm] bg-red-600"
                    style={{ height: '38mm' }}
                  />
                  <div
                    className="absolute -right-[0.6mm] -top-[2mm] w-[0.6mm] bg-red-600"
                    style={{ height: '38mm' }}
                  />
                  <span className="text-[8.5px] font-extrabold text-red-600 leading-tight px-1">
                    ✂️ 挖空洞口<br />24×34mm
                  </span>
                  <span className="text-[7.5px] text-slate-400 mt-1">洞里仅显 1 字</span>
                </div>
              </div>
            ) : layout === 'top-bottom' ? (
              <div className="flex flex-col items-center gap-[1.5mm]">
                <span className="font-kai text-[48px] leading-none font-bold text-[#C62828]">
                  {radical.symbol}
                </span>
                <div
                  className="relative bg-white flex flex-col items-center justify-center text-center"
                  style={{
                    width: '24mm',
                    height: '34mm',
                    border: '0.7mm dashed #DC2626',
                  }}
                >
                  <div
                    className="absolute -left-[0.6mm] -top-[2mm] w-[0.6mm] bg-red-600"
                    style={{ height: '38mm' }}
                  />
                  <div
                    className="absolute -right-[0.6mm] -top-[2mm] w-[0.6mm] bg-red-600"
                    style={{ height: '38mm' }}
                  />
                  <span className="text-[8.5px] font-extrabold text-red-600 leading-tight px-1">
                    ✂️ 挖空洞口<br />24×34mm
                  </span>
                  <span className="text-[7.5px] text-slate-400 mt-1">长条从背面穿入</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-[3mm]">
                <span className="font-kai text-[92px] leading-none font-bold text-[#C62828]">
                  {radical.symbol}
                </span>
                {/* Exact 24mm x 34mm Cutout Hole + 38mm red vertical slit lines */}
                <div
                  className="relative bg-white flex flex-col items-center justify-center text-center"
                  style={{
                    width: '24mm',
                    height: '34mm',
                    border: '0.7mm dashed #DC2626',
                  }}
                >
                  <div
                    className="absolute -left-[0.6mm] -top-[2mm] w-[0.6mm] bg-red-600"
                    style={{ height: '38mm' }}
                  />
                  <div
                    className="absolute -right-[0.6mm] -top-[2mm] w-[0.6mm] bg-red-600"
                    style={{ height: '38mm' }}
                  />
                  <span className="text-[8.5px] font-extrabold text-red-600 leading-tight px-1">
                    ✂️ 挖空洞口<br />24×34mm
                  </span>
                  <span className="text-[7.5px] text-slate-400 mt-1">洞里仅显 1 字</span>
                </div>
                {/* Right opaque mask wall ensures next character on strip is fully hidden */}
                <div className="w-[26mm] text-[8.5px] text-slate-600/80 leading-snug text-center border-l border-dotted border-slate-400/50 pl-1.5">
                  右侧遮挡区<br />盖住下个字
                </div>
              </div>
            )}
          </div>

          <div className="w-full text-center text-[9.5px] font-semibold text-slate-700 bg-white/85 rounded-md py-1 px-2">
            配套组件②可拼：{stripItems.map((e) => `${e.char}(${e.words[0]})`).join(' · ')}
          </div>
        </div>
      </div>
    </div>
  );

  const renderDraggableStrip = (copyIdx: number) => (
    <div key={`drag-strip-${copyIdx}`} className="flex flex-col items-center space-y-1">
      <div className="w-[186mm] flex items-center justify-between text-[9.5px] text-slate-600">
        <span className="font-bold flex items-center gap-1">
          <Scissors className="h-3 w-3" />
          <span>
            可拖动长条 #{copyIdx + 1}（配套「{radical.symbol} {radical.name}」组件①底卡）· 沿实线剪成长条
          </span>
        </span>
        <span className="text-slate-500">总长 186mm × 高 34mm · 格宽 26mm</span>
      </div>

      {/* Exact 186mm x 34mm Sliding Strip: 15mm left handle + 6*26mm cells + 15mm right handle */}
      <div
        className="border-[0.6mm] border-dashed border-slate-800 bg-white flex items-stretch overflow-hidden"
        style={{ width: '186mm', height: '34mm' }}
      >
        <div
          className="shrink-0 flex items-center justify-center text-white font-extrabold text-[10px] border-r border-slate-300"
          style={{ width: '15mm', backgroundColor: palette.handleBg }}
        >
          ← 拉
        </div>

        <div className="flex-1 flex items-stretch">
          {stripItems.map((entry, idx) => (
            <div
              key={`${entry.char}-${idx}`}
              className="border-r border-dotted border-slate-300 last:border-r-0 flex flex-col items-center justify-center"
              style={{ width: '26mm' }}
            >
              <span className="text-[11px] font-bold text-[#C2410C] leading-none mb-1">
                {entry.pinyin}
              </span>
              <span className="font-kai text-[42px] font-bold text-slate-900 leading-none">
                {entry.partner}
              </span>
            </div>
          ))}
        </div>

        <div
          className="shrink-0 flex items-center justify-center text-white font-extrabold text-[9.5px] border-l border-slate-300 text-center leading-tight px-0.5"
          style={{ width: '15mm', backgroundColor: palette.handleBg }}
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
      <div className="flex-1 flex flex-col gap-3">
        <EpsonPageMaterialBanner
          material={material}
          componentCode={activeComp.code}
          componentName={activeComp.name}
          dimensionSpec={activeComp.dimensionSpec}
          pageTitle={`${radical.symbol} ${radical.name} · 偏旁识字抽拉卡`}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />

        {componentRole === 'part-a' ? (
          <div className="flex-1 flex flex-col items-center justify-around py-1">
            {renderCutoutBaseCard(0)}
            {renderCutoutBaseCard(1)}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-around py-2 gap-4">
            {renderDraggableStrip(0)}
            {renderDraggableStrip(1)}
            {renderDraggableStrip(2)}

            {/* Back-side word & mnemonic reference table */}
            <div
              className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-slate-700 space-y-1.5"
              style={{ width: '186mm' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-900">
                  亲子陪玩口诀与组词参考（对应以上 6 个部件）：
                </span>
                <span className="text-[10px] text-slate-500">
                  校验尺：实测单格宽应为 26mm（请用 100% 实际大小打印）
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {stripItems.map((e) => (
                  <div key={e.char}>
                    <strong>
                      {radical.symbol}+{e.partner}={e.char}（{e.pinyin} · {e.words.join('/')}）
                    </strong>
                    ：{e.mnemonic}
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
          字趣启蒙 · {activeComp.code}（100% 实际比例打印）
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
  onSpeakText: (text: string) => void;
}> = ({ mode, radical, radicalEntries = [], stemData, onSpeakText }) => {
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
        }))
      : (stemData?.petals.slice(0, 6) ?? []).map((p) => ({
          char: p.char,
          pinyin: p.pinyin,
          slotGlyph: p.radicalSymbol,
          words: p.words,
          wordPinyins: p.wordPinyins,
          mnemonic: p.mnemonic,
          isKnown: p.isKnown,
        }));

  const count = Math.max(1, petals.length);
  const activeIdx = ((step % count) + count) % count;
  const active = petals[activeIdx];
  const stepAngle = 360 / count;
  const motif = radical ? getRadicalCardMotif(radical) : 'badge';
  const [compA, compB] = RADICAL_CRAFT_META[mode].components;

  // Window sits at 0 deg (right) for radical-wheel, 180 deg (left) for stem-wheel
  const windowDeg = mode === 'radical-wheel' ? 0 : 180;
  const currentRotation = -step * stepAngle + dragAngleDelta;
  const maskId = `wheel-cover-hole-${mode}-${radical?.id ?? stemData?.id ?? 'x'}`;

  // Cutout window exact coordinates in viewBox 380x380 (center 190,190; slot radius = 78)
  const holeCx = mode === 'radical-wheel' ? 190 + 78 : 190 - 78;
  const holeCy = 190;
  const holeW = 52;
  const holeH = 62;

  const spinTo = (nextStep: number, speak = true) => {
    setStep(nextStep);
    setDragAngleDelta(0);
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
      <div className="rounded-2xl border border-teal-200/80 bg-[#FFFDF8] p-4 space-y-3">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="按住绿色花瓣转盘拖拽旋转，看上层洞口精准转出 1 个字"
        />

        {viewMode === 'assembled' ? (
          <div className="flex flex-col items-center gap-3">
            {/* REAL 2-LAYER SVG WHEEL: Lower Rotating Disc visible ONLY through Upper Cover Hole */}
            <div className="w-full max-w-[370px] mx-auto">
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
                      rx="10"
                      fill="black"
                    />
                  </mask>
                </defs>

                {/* LAYER 1 (LOWER): DRAGGABLE ROTATING PETAL + CHARACTER DISC */}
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
                  <circle cx="190" cy="190" r="126" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />

                  {petals.map((petal, idx) => {
                    const centerDeg = windowDeg + idx * stepAngle;
                    const startRad = ((centerDeg - stepAngle / 2 + 2) * Math.PI) / 180;
                    const endRad = ((centerDeg + stepAngle / 2 - 2) * Math.PI) / 180;
                    const rOuter = 182;
                    const rInner = 122;
                    const x1 = 190 + rOuter * Math.cos(startRad);
                    const y1 = 190 + rOuter * Math.sin(startRad);
                    const x2 = 190 + rOuter * Math.cos(endRad);
                    const y2 = 190 + rOuter * Math.sin(endRad);
                    const x3 = 190 + rInner * Math.cos(endRad);
                    const y3 = 190 + rInner * Math.sin(endRad);
                    const x4 = 190 + rInner * Math.cos(startRad);
                    const y4 = 190 + rInner * Math.sin(startRad);
                    const isGreen = idx % 2 === 0;

                    // Inner slot character positioned at exact radius R = 78 (matches upper hole!)
                    const slotRad = (centerDeg * Math.PI) / 180;
                    const sx = 190 + 78 * Math.cos(slotRad);
                    const sy = 190 + 78 * Math.sin(slotRad);

                    return (
                      <g key={`${petal.char}-${idx}`}>
                        <path
                          d={`M ${x4} ${y4} L ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} Z`}
                          fill={isGreen ? '#65C466' : '#FFFFFF'}
                          stroke={isGreen ? '#389E39' : '#CBD5E1'}
                          strokeWidth="2"
                        />
                        {/* Outer petal words */}
                        <g transform={`rotate(${centerDeg + 90} 190 190)`}>
                          <text
                            x="190"
                            y="32"
                            textAnchor="middle"
                            fontSize="12.5"
                            fontWeight="800"
                            fill={isGreen ? '#FFFFFF' : '#0F172A'}
                          >
                            {petal.words[0]} · {petal.words[1]}
                          </text>
                          <text
                            x="190"
                            y="49"
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="600"
                            fill={isGreen ? '#ECFDF5' : '#64748B'}
                          >
                            {petal.wordPinyins[0]}
                          </text>
                        </g>

                        {/* Inner slot glyph that physically rotates into the upper hole! */}
                        <g transform={`translate(${sx}, ${sy}) rotate(${centerDeg - windowDeg})`}>
                          <text
                            x="0"
                            y="-15"
                            textAnchor="middle"
                            fontSize="11.5"
                            fontWeight="700"
                            fill="#C2410C"
                          >
                            {petal.pinyin}
                          </text>
                          <text
                            x="0"
                            y="17"
                            textAnchor="middle"
                            fontSize="36"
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

                {/* LAYER 2 (UPPER): OPAQUE FIXED COVER DISC WITH REAL TRANSPARENT HOLE */}
                <g mask={`url(#${maskId})`} style={{ pointerEvents: 'none' }}>
                  <circle
                    cx="190"
                    cy="190"
                    r="122"
                    fill="#FFFFFF"
                    stroke="#CBD5E1"
                    strokeWidth="3"
                  />

                  {mode === 'radical-wheel' ? (
                    <>
                      <rect x="142" y="88" width="96" height="24" rx="6" fill="#D9F99D" />
                      <text
                        x="190"
                        y="105"
                        textAnchor="middle"
                        fontSize="13.5"
                        fontWeight="800"
                        fill="#0F172A"
                      >
                        {radical?.name}
                      </text>

                      <g transform="translate(86, 156)">
                        <RadicalMotifSvg motif={motif} size={64} />
                      </g>

                      {/* Fixed Radical immediately left of the right-hand cutout hole */}
                      <text
                        x="212"
                        y="209"
                        textAnchor="middle"
                        fontSize="54"
                        fontWeight="700"
                        className="font-kai"
                        fill="#C62828"
                      >
                        {radical?.symbol}
                      </text>

                      <rect x="118" y="266" width="144" height="22" rx="5" fill="#ECFCCB" />
                      <text
                        x="190"
                        y="281"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#1E293B"
                      >
                        大多与{radical?.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')}有关
                      </text>
                    </>
                  ) : (
                    <>
                      <g transform="translate(164, 84)">
                        <RadicalMotifSvg motif="badge" size={52} />
                      </g>

                      {/* Fixed Phonetic Stem immediately right of the left-hand cutout hole */}
                      <text
                        x="166"
                        y="209"
                        textAnchor="middle"
                        fontSize="54"
                        fontWeight="700"
                        className="font-kai"
                        fill="#0F172A"
                      >
                        {stemData?.stem}
                      </text>

                      {/* Result reference badge on right */}
                      <rect
                        x="226"
                        y="164"
                        width="48"
                        height="50"
                        rx="10"
                        fill="#F8FAFC"
                        stroke="#E2E8F0"
                        strokeWidth="1.5"
                      />
                      <text
                        x="250"
                        y="200"
                        textAnchor="middle"
                        fontSize="30"
                        fontWeight="700"
                        className="font-kai"
                        fill="#0F766E"
                      >
                        {active.char}
                      </text>

                      <rect x="136" y="264" width="108" height="24" rx="6" fill="#16A34A" />
                      <text
                        x="190"
                        y="280"
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="800"
                        fill="#FFFFFF"
                      >
                        换偏旁识字
                      </text>
                    </>
                  )}
                </g>

                {/* Cutout window dashed border + Center Brass Brad Pin */}
                <rect
                  x={holeCx - holeW / 2}
                  y={holeCy - holeH / 2}
                  width={holeW}
                  height={holeH}
                  rx="10"
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="2.5"
                  strokeDasharray="5 3"
                  style={{ pointerEvents: 'none' }}
                />
                <circle
                  cx="190"
                  cy="190"
                  r="8"
                  fill="#FEF3C7"
                  stroke="#D97706"
                  strokeWidth="2.5"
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
                <span>逆时针转</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onSpeakText(`${active.char}，${active.words[0]}，${active.words[1]}。${active.mnemonic}`)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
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
                <span>顺时针转</span>
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* EXPLODED VIEW: SEPARATE COVER DISC (PART A) & BASE PETAL DISC (PART B) */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid={`wheel-exploded-${mode}`}>
            <div className="rounded-xl border-2 border-dashed border-teal-300 bg-white p-3 space-y-2 text-center">
              <div className="flex items-center justify-between text-xs font-bold text-teal-900">
                <span>{compA.code}：{compA.name}</span>
                <span className="text-[10px] text-slate-500">单独满页打印</span>
              </div>
              <svg viewBox="0 0 220 220" className="w-[170px] h-[170px] mx-auto">
                <circle cx="110" cy="110" r="96" fill="#FFFFFF" stroke="#334155" strokeWidth="2" strokeDasharray="5 3" />
                <text x="110" y="46" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0F172A">
                  {mode === 'radical-wheel' ? radical?.name : `母字：${stemData?.stem}`}
                </text>
                {mode === 'radical-wheel' ? (
                  <>
                    <text x="118" y="124" textAnchor="middle" fontSize="42" fontWeight="700" className="font-kai" fill="#C62828">
                      {radical?.symbol}
                    </text>
                    <rect x="148" y="84" width="44" height="52" rx="8" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2" strokeDasharray="4 3" />
                    <text x="170" y="114" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#DC2626">
                      ✂️ 挖空洞
                    </text>
                  </>
                ) : (
                  <>
                    <rect x="28" y="84" width="44" height="52" rx="8" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2" strokeDasharray="4 3" />
                    <text x="50" y="114" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#DC2626">
                      ✂️ 挖空洞
                    </text>
                    <text x="98" y="124" textAnchor="middle" fontSize="42" fontWeight="700" className="font-kai" fill="#0F172A">
                      {stemData?.stem}
                    </text>
                  </>
                )}
                <circle cx="110" cy="110" r="5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
              </svg>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-white p-3 space-y-2 text-center">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                <span>{compB.code}：{compB.name}</span>
                <span className="text-[10px] text-slate-500">单独满页打印</span>
              </div>
              <svg viewBox="0 0 220 220" className="w-[170px] h-[170px] mx-auto">
                {petals.map((p, idx) => {
                  const deg = idx * stepAngle;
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
                  const gx = 110 + 44 * Math.cos(gRad);
                  const gy = 110 + 44 * Math.sin(gRad);
                  return (
                    <g key={p.char}>
                      <path
                        d={`M ${x4} ${y4} L ${x1} ${y1} A ${rO} ${rO} 0 0 1 ${x2} ${y2} L ${x3} ${y3} Z`}
                        fill={idx % 2 === 0 ? '#65C466' : '#FFFFFF'}
                        stroke="#64748B"
                        strokeWidth="1.2"
                      />
                      <text x={gx} y={gy + 6} textAnchor="middle" fontSize="18" fontWeight="700" className="font-kai" fill="#0F172A">
                        {p.slotGlyph}
                      </text>
                    </g>
                  );
                })}
                <circle cx="110" cy="110" r="68" fill="none" stroke="#94A3B8" strokeDasharray="3 3" />
                <circle cx="110" cy="110" r="5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
              </svg>
              <p className="text-[11px] text-slate-600">{compB.dimensionSpec}</p>
            </div>
          </div>
        )}

        <p className="w-full text-xs text-slate-700 bg-teal-50/70 border border-teal-200/70 rounded-lg px-3 py-2 text-center">
          <strong>当前转出：</strong>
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
        }))
      : (stemData?.petals.slice(0, 6) ?? []).map((p) => ({
          char: p.char,
          pinyin: p.pinyin,
          slotGlyph: p.radicalSymbol,
          words: p.words,
          wordPinyins: p.wordPinyins,
        }));

  const count = Math.max(1, petals.length);
  const stepAngle = 360 / count;
  const motif = radical ? getRadicalCardMotif(radical) : 'badge';
  const [compA, compB] = RADICAL_CRAFT_META[mode].components;
  const activeComp = componentRole === 'part-a' ? compA : compB;
  const titleText =
    mode === 'radical-wheel'
      ? `${radical?.symbol} ${radical?.name} · 偏旁识字转盘`
      : `${stemData?.title ?? '换偏旁识字转盘'}`;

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
          /* COMPONENT ①: EXACT 132mm x 132mm UPPER COVER DISC WITH SINGLE CUTOUT WINDOW */
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-2">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Scissors className="h-4 w-4 text-red-600" />
              <span>
                沿外圆虚线剪下上层罩盘（实寸 Ø132mm），用美工刀挖空红色单字窗口，中心 ⊕ 扎孔
              </span>
            </div>

            {/* 1 viewBox unit = 1mm! viewBox 136x136 -> width 136mm, center (68,68), disc R=66mm, window R=42mm */}
            <svg viewBox="0 0 136 136" style={{ width: '136mm', height: '136mm' }}>
              <circle
                cx="68"
                cy="68"
                r="66"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="0.9"
                strokeDasharray="2.5 1.5"
              />

              {mode === 'radical-wheel' ? (
                <>
                  <rect x="43" y="13" width="50" height="11" rx="2.5" fill="#D9F99D" />
                  <text x="68" y="21" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#0F172A">
                    {radical?.name}
                  </text>

                  <g transform="translate(15, 50) scale(0.45)">
                    <RadicalMotifSvg motif={motif} size={80} />
                  </g>

                  <text
                    x="81"
                    y="76"
                    textAnchor="middle"
                    fontSize="24"
                    fontWeight="700"
                    className="font-kai"
                    fill="#C62828"
                  >
                    {radical?.symbol}
                  </text>

                  {/* Single Cutout Window centered at x = 68 + 42 = 110mm (w=24mm, h=30mm) */}
                  <rect
                    x="98"
                    y="53"
                    width="24"
                    height="30"
                    rx="3.5"
                    fill="#FEF2F2"
                    stroke="#DC2626"
                    strokeWidth="1"
                    strokeDasharray="2.2 1.4"
                  />
                  <text x="110" y="66" textAnchor="middle" fontSize="4.2" fontWeight="800" fill="#DC2626">
                    ✂️ 挖空此洞
                  </text>
                  <text x="110" y="73" textAnchor="middle" fontSize="3.4" fill="#DC2626">
                    仅露 1 个字
                  </text>

                  <rect x="33" y="106" width="70" height="10" rx="2" fill="#ECFCCB" />
                  <text x="68" y="112.8" textAnchor="middle" fontSize="5" fontWeight="700" fill="#1E293B">
                    大多与{radical?.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')}有关
                  </text>
                </>
              ) : (
                <>
                  <g transform="translate(55, 11) scale(0.33)">
                    <RadicalMotifSvg motif="badge" size={80} />
                  </g>

                  {/* Left Cutout Window centered at x = 68 - 42 = 26mm (w=24mm, h=30mm) */}
                  <rect
                    x="14"
                    y="53"
                    width="24"
                    height="30"
                    rx="3.5"
                    fill="#FEF2F2"
                    stroke="#DC2626"
                    strokeWidth="1"
                    strokeDasharray="2.2 1.4"
                  />
                  <text x="26" y="66" textAnchor="middle" fontSize="4.2" fontWeight="800" fill="#DC2626">
                    ✂️ 挖空此洞
                  </text>
                  <text x="26" y="73" textAnchor="middle" fontSize="3.4" fill="#DC2626">
                    仅露 1 偏旁
                  </text>

                  <text
                    x="53"
                    y="76"
                    textAnchor="middle"
                    fontSize="24"
                    fontWeight="700"
                    className="font-kai"
                    fill="#0F172A"
                  >
                    {stemData?.stem}
                  </text>

                  <text x="98" y="65" textAnchor="middle" fontSize="5.2" fontWeight="700" fill="#64748B">
                    母字：{stemData?.stem}
                  </text>
                  <text x="98" y="73" textAnchor="middle" fontSize="4.8" fontWeight="700" fill="#0F766E">
                    ({stemData?.stemPinyin})
                  </text>

                  <rect x="42" y="104" width="52" height="11" rx="2.5" fill="#16A34A" />
                  <text x="68" y="111.5" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="#FFFFFF">
                    换偏旁识字转盘
                  </text>
                </>
              )}

              {/* Exact center brad pin crosshair ⊕ */}
              <circle cx="68" cy="68" r="3.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="0.7" />
              <line x1="65.5" y1="68" x2="70.5" y2="68" stroke="#B45309" strokeWidth="0.6" />
              <line x1="68" y1="65.5" x2="68" y2="70.5" stroke="#B45309" strokeWidth="0.6" />
            </svg>

            {/* Assembly Guide Box */}
            <div className="w-full max-w-[168mm] rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 text-xs text-slate-700 space-y-1.5">
              <div className="font-bold text-teal-900">
                双组件 1:1 装配说明（请搭配组件②下层花瓣转盘使用）：
              </div>
              <p>1. 用剪刀沿外圆虚线剪下本页「组件①上层罩盘」，并用美工刀挖空红色虚线窗口。</p>
              <p>2. 剪下「组件②下层花瓣旋转底盘」，将两片圆盘中心 ⊕ 重合，穿入 1 枚 8mm 铜两脚钉即可顺滑旋转。</p>
              <p>3. 窗口中心距圆心均为精确 <strong>R = 42mm</strong>，转动时洞内严格只露出 1 个字与拼音，外圈同步对应 2 个日常组词。</p>
            </div>
          </div>
        ) : (
          /* COMPONENT ②: EXACT 178mm x 178mm LOWER SCALLOPED PETAL BASE DISC */
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-2">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Scissors className="h-4 w-4 text-emerald-700" />
              <span>
                沿花瓣外轮廓剪下下层旋转底盘（实寸 Ø178mm），中心 ⊕ 与组件①叠合穿两脚钉
              </span>
            </div>

            {/* 1 viewBox unit = 1mm! viewBox 182x182 -> width 182mm, center (91,91), outer R=89mm, inner disc R=66mm, slot R=42mm */}
            <svg viewBox="0 0 182 182" style={{ width: '182mm', height: '182mm' }}>
              {petals.map((petal, idx) => {
                const centerDeg = idx * stepAngle;
                const startRad = ((centerDeg - stepAngle / 2 + 1.5) * Math.PI) / 180;
                const endRad = ((centerDeg + stepAngle / 2 - 1.5) * Math.PI) / 180;
                const rOuter = 89;
                const rInner = 64;
                const x1 = 91 + rOuter * Math.cos(startRad);
                const y1 = 91 + rOuter * Math.sin(startRad);
                const x2 = 91 + rOuter * Math.cos(endRad);
                const y2 = 91 + rOuter * Math.sin(endRad);
                const x3 = 91 + rInner * Math.cos(endRad);
                const y3 = 91 + rInner * Math.sin(endRad);
                const x4 = 91 + rInner * Math.cos(startRad);
                const y4 = 91 + rInner * Math.sin(startRad);
                const isGreen = idx % 2 === 0;

                // EXACT R = 42mm matching Component ① cutout window radius!
                const slotRad = (centerDeg * Math.PI) / 180;
                const sx = 91 + 42 * Math.cos(slotRad);
                const sy = 91 + 42 * Math.sin(slotRad);

                return (
                  <g key={`${petal.char}-${idx}`}>
                    <path
                      d={`M ${x4} ${y4} L ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} Z`}
                      fill={isGreen ? '#65C466' : '#FFFFFF'}
                      stroke="#334155"
                      strokeWidth="0.7"
                      strokeDasharray="2 1"
                    />
                    <g transform={`rotate(${centerDeg + 90} 91 91)`}>
                      <text
                        x="91"
                        y="13"
                        textAnchor="middle"
                        fontSize="6"
                        fontWeight="800"
                        fill={isGreen ? '#FFFFFF' : '#0F172A'}
                      >
                        {petal.words[0]} · {petal.words[1]}
                      </text>
                      <text
                        x="91"
                        y="20.5"
                        textAnchor="middle"
                        fontSize="4.2"
                        fontWeight="600"
                        fill={isGreen ? '#ECFDF5' : '#475569'}
                      >
                        {petal.wordPinyins[0]} / {petal.wordPinyins[1]}
                      </text>
                    </g>

                    {/* Inner rotating glyph + pinyin at exact R = 42mm */}
                    <g transform={`translate(${sx}, ${sy}) rotate(${centerDeg})`}>
                      <text
                        x="0"
                        y="-7.5"
                        textAnchor="middle"
                        fontSize="5"
                        fontWeight="700"
                        fill="#C2410C"
                      >
                        {petal.pinyin}
                      </text>
                      <text
                        x="0"
                        y="7.5"
                        textAnchor="middle"
                        fontSize="17"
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
                cx="91"
                cy="91"
                r="64"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="0.5"
                strokeDasharray="1.8 1.8"
              />
              {/* Center brad pin crosshair ⊕ */}
              <circle cx="91" cy="91" r="3.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="0.7" />
              <line x1="88.5" y1="91" x2="93.5" y2="91" stroke="#B45309" strokeWidth="0.6" />
              <line x1="91" y1="88.5" x2="91" y2="93.5" stroke="#B45309" strokeWidth="0.6" />
            </svg>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
        <span>{activeComp.cutTip}</span>
        <span className="font-semibold text-slate-700">
          字趣启蒙 · {activeComp.code}（100% 实际比例打印）
        </span>
      </div>
    </section>
  );
};

/* ============================================================================
 * 4) 偏旁翻翻洞洞猜字板 — COMPONENT ① HINGED DOOR COVER + COMPONENT ② ALIGNED ANSWER BOARD
 * ============================================================================ */

export const FlipPeekInteractivePreview: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  onSpeakText: (text: string) => void;
}> = ({ radical, entries, onSpeakText }) => {
  const [viewMode, setViewMode] = useState<'assembled' | 'exploded'>('assembled');
  const [flippedMap, setFlippedMap] = useState<Record<string, boolean>>({});
  const items = entries.slice(0, 6);
  const [compA, compB] = RADICAL_CRAFT_META['flip-peek'].components;

  return (
    <div className="space-y-3" data-testid="craft-flip-peek-preview">
      <div className="rounded-2xl border border-amber-200/80 bg-[#FFFDF8] p-4 space-y-3">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="点击任意小门向左掀开盖板，查看下方底板藏着的大字答案"
        />

        {viewMode === 'assembled' ? (
          <div className="rounded-xl border-2 border-slate-300 bg-white overflow-hidden">
            {/* Top Glue Binding Strip */}
            <div className="bg-amber-100/90 border-b border-amber-300 px-3 py-1.5 flex items-center justify-between text-[11px] font-bold text-amber-950">
              <span>顶部粘合条（组件①盖板粘在组件②底板上）</span>
              <span>【{radical.symbol} {radical.name} · 翻翻猜字板】</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-3">
              {items.map((entry) => {
                const open = Boolean(flippedMap[entry.char]);
                return (
                  <button
                    key={entry.char}
                    type="button"
                    onClick={() => {
                      setFlippedMap((prev) => ({ ...prev, [entry.char]: !open }));
                      if (!open) {
                        onSpeakText(`${entry.char}，${entry.words[0]}。${entry.mnemonic}`);
                      }
                    }}
                    className="relative h-[142px] rounded-xl text-left cursor-pointer"
                    style={{ perspective: '800px' }}
                  >
                    {/* LOWER LAYER: COMPONENT ② ANSWER BASE CELL */}
                    <div className="absolute inset-0 rounded-xl border-2 border-teal-500 bg-teal-50/40 p-3 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[11px] font-bold text-teal-800">
                        <span>组件②底板答案</span>
                        <span className="text-[#C2410C]">{entry.pinyin}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-kai text-5xl font-bold text-slate-900 leading-none">
                          {entry.char}
                        </span>
                        <div className="text-[11px] space-y-0.5 min-w-0">
                          <div className="font-bold text-slate-900">{entry.words.join(' · ')}</div>
                          <div className="text-slate-600 line-clamp-2 leading-tight">{entry.mnemonic}</div>
                        </div>
                      </div>
                      <div className="text-[10px] text-teal-700 font-semibold">再点一次合上小门</div>
                    </div>

                    {/* UPPER LAYER: COMPONENT ① HINGED FLIP DOOR */}
                    <div
                      className="absolute inset-0 rounded-xl border-2 border-amber-400 bg-[#FFFBF2] p-3 flex flex-col justify-between shadow-xs transition-transform duration-500"
                      style={{
                        transformOrigin: 'left center',
                        transform: open ? 'rotateY(-112deg)' : 'rotateY(0deg)',
                        backfaceVisibility: 'hidden',
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-orange-800">
                        <span>组件①翻门</span>
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px]">掀开 ▸</span>
                      </div>
                      <div className="text-center font-kai text-3xl font-bold text-slate-900">
                        <span className="text-[#C62828]">{radical.symbol}</span> + {entry.partner} = ？
                      </div>
                      <p className="text-[10.5px] text-slate-600 line-clamp-2">
                        提示：{entry.mnemonic.replaceAll(entry.char, '□')}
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
                    className="rounded-lg border-2 border-dashed border-red-400 border-l-slate-400 bg-[#FFFBF2] p-2 text-center"
                  >
                    <div className="font-kai text-xl font-bold text-slate-900">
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
                {items.map((e) => (
                  <div
                    key={e.char}
                    className="rounded-lg border border-teal-400 bg-teal-50/40 p-2 flex items-center justify-center gap-2"
                  >
                    <span className="font-kai text-2xl font-bold text-slate-900">{e.char}</span>
                    <div className="text-left text-[9.5px]">
                      <div className="font-bold text-[#C2410C]">{e.pinyin}</div>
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
  material: EpsonMaterialProfile;
  componentRole: CraftComponentRole;
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({ radical, entries, material, componentRole, pageIndex, totalPages, batchLabel }) => {
  const items = entries.slice(0, 6);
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
            pageTitle={`${radical.symbol} ${radical.name} · 偏旁翻翻洞洞猜字板`}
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
            className={`shrink-0 px-3 flex items-center justify-between border-b-[0.6mm] border-dashed text-xs font-bold ${
              componentRole === 'part-a'
                ? 'bg-amber-100/90 border-amber-500 text-amber-950'
                : 'bg-red-50/80 border-red-400 text-red-900'
            }`}
            style={{ height: '14mm' }}
          >
            <span>
              {componentRole === 'part-a'
                ? '▲ 顶部涂胶粘合条（与组件②底板顶部红框对齐粘牢）'
                : '▲ 涂胶对齐区（请将组件①上层翻门盖板顶部贴齐此框）'}
            </span>
            <span>
              {radical.symbol} {radical.name} · {activeComp.code}
            </span>
          </div>

          {/* Exact 2x3 Aligned Grid (6 cells x 86mm x 66mm) */}
          <div className="flex-1 grid grid-cols-2 grid-rows-3 gap-[3mm] p-[3mm]">
            {items.map((entry, idx) =>
              componentRole === 'part-a' ? (
                <div
                  key={`${entry.char}-${idx}`}
                  className="bg-[#FFFBF2] rounded-lg p-3 flex flex-col justify-between relative"
                  style={{
                    borderTop: '0.7mm dashed #DC2626',
                    borderRight: '0.7mm dashed #DC2626',
                    borderBottom: '0.7mm dashed #DC2626',
                    borderLeft: '0.9mm dotted #475569',
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-orange-800">
                    <span>← 左侧折痕勿剪</span>
                    <span className="text-red-600">✂️ 剪开红虚线三边</span>
                  </div>
                  <div className="text-center font-kai text-[44px] font-bold text-slate-900 leading-none">
                    <span className="text-[#C62828]">{radical.symbol}</span> + {entry.partner} = ？
                  </div>
                  <div className="text-[10.5px] text-slate-700 leading-snug bg-white/80 rounded px-2 py-1">
                    猜字线索：{entry.mnemonic.replaceAll(entry.char, '□')}
                  </div>
                </div>
              ) : (
                <div
                  key={`${entry.char}-${idx}`}
                  className="bg-teal-50/35 border-[0.6mm] border-teal-500 rounded-lg p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-teal-800">
                    <span>答案 #{idx + 1}</span>
                    <span className="text-xs font-extrabold text-[#C2410C]">{entry.pinyin}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-[22mm] h-[24mm] rounded-lg border-2 border-teal-600 bg-white flex items-center justify-center shrink-0">
                      <span className="font-kai text-[52px] font-bold text-slate-900 leading-none">
                        {entry.char}
                      </span>
                    </div>
                    <div className="space-y-1 text-xs min-w-0">
                      <div className="font-extrabold text-teal-950">{entry.words.join(' · ')}</div>
                      <div className="text-[10.5px] text-slate-700 leading-snug">{entry.mnemonic}</div>
                    </div>
                  </div>
                  <div className="text-[9.5px] text-slate-500">□ 猜对了  □ 会读会组词</div>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
        <span>{activeComp.cutTip}</span>
        <span className="font-semibold text-slate-700">字趣启蒙 · {activeComp.code}</span>
      </div>
    </section>
  );
};

/* ============================================================================
 * 5) 冰箱磁贴 / 不干胶拼字套装 — COMPONENT ① PLAY BOARD + COMPONENT ② MOVABLE TILES
 * ============================================================================ */

export const MagnetStickerInteractivePreview: React.FC<{
  radical: RadicalItem;
  entries: CraftComboEntry[];
  partAMaterial: EpsonMaterialProfile;
  partBMaterial: EpsonMaterialProfile;
  onSpeakText: (text: string) => void;
}> = ({ radical, entries, partAMaterial, partBMaterial, onSpeakText }) => {
  const [viewMode, setViewMode] = useState<'assembled' | 'exploded'>('assembled');
  const [pickedPartner, setPickedPartner] = useState<string>(entries[0]?.partner ?? '');
  const [dragOverSlot, setDragOverSlot] = useState(false);
  const matched = entries.find((e) => e.partner === pickedPartner) ?? entries[0];
  const [compA, compB] = RADICAL_CRAFT_META['magnet-sticker'].components;

  const selectTile = (entry: CraftComboEntry) => {
    setPickedPartner(entry.partner);
    onSpeakText(`${entry.char}，${entry.words[0]}。${entry.mnemonic}`);
  };

  return (
    <div className="space-y-3" data-testid="craft-magnet-sticker-preview">
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-slate-50 to-blue-50/40 p-4 space-y-3">
        <PreviewViewModeBar
          viewMode={viewMode}
          onChange={setViewMode}
          partALabel={compA.name}
          partBLabel={compB.name}
          interactionHint="拖动或点击下方磁贴字块放进底板凹槽拼新字"
        />

        {viewMode === 'assembled' ? (
          <div className="space-y-4">
            {/* COMPONENT ① PLAY BOARD DOCK */}
            <div className="rounded-xl border-2 border-slate-300 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-slate-700">
                  组件 ① 拼字底板（{partAMaterial.shortName}）
                </span>
                {matched && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${matched.char}，${matched.words[0]}。${matched.mnemonic}`)}
                    className="inline-flex items-center gap-1 text-[#157A6E] font-bold cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>朗读「{matched.char}」</span>
                  </button>
                )}
              </div>

              <div className="flex items-center justify-center gap-2 sm:gap-3 py-1">
                <div className="w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] rounded-2xl border-2 border-[#C62828] bg-red-50/80 shadow-xs flex flex-col items-center justify-center">
                  <span className="text-[10px] font-bold text-[#C62828]">{radical.name}</span>
                  <span className="font-kai text-4xl font-bold text-[#C62828] leading-none mt-0.5">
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
                    const hit = entries.find((item) => item.partner === partner);
                    if (hit) selectTile(hit);
                  }}
                  className={`w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-colors ${
                    dragOverSlot
                      ? 'border-blue-600 bg-blue-50 scale-105'
                      : 'border-slate-700 bg-slate-50/70'
                  }`}
                >
                  <span className="text-[10px] font-bold text-orange-700">{matched?.pinyin}</span>
                  <span className="font-kai text-4xl font-bold text-slate-900 leading-none mt-0.5">
                    {matched?.partner}
                  </span>
                </div>
                <span className="text-xl font-black text-slate-400">=</span>
                <div className="min-w-[104px] sm:min-w-[122px] h-[76px] sm:h-[84px] rounded-2xl border-2 border-teal-600 bg-teal-50/70 px-3 flex flex-col items-center justify-center">
                  <span className="font-kai text-4xl font-bold text-teal-900 leading-none">
                    {matched?.char}
                  </span>
                  <span className="text-xs font-bold text-teal-800 mt-1">{matched?.words[0]}</span>
                </div>
              </div>
            </div>

            {/* COMPONENT ② DRAGGABLE / CLICKABLE MAGNET TILES */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-blue-900">
                组件 ② 可移动拼字块（{partBMaterial.shortName} · 拖入或点击放到上方凹槽）：
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {entries.slice(0, 8).map((entry) => (
                  <button
                    key={entry.char}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', entry.partner);
                    }}
                    onClick={() => selectTile(entry)}
                    className={`w-[62px] h-[62px] rounded-xl border-2 flex flex-col items-center justify-center transition-all cursor-grab active:cursor-grabbing ${
                      matched?.char === entry.char
                        ? 'border-[#157A6E] bg-white shadow-sm scale-105'
                        : 'border-slate-300 bg-white/95 hover:border-blue-400'
                    }`}
                  >
                    <span className="text-[10px] font-semibold text-orange-700 leading-none">
                      {entry.pinyin}
                    </span>
                    <span className="font-kai text-2xl font-bold text-slate-900 leading-none mt-0.5">
                      {entry.partner}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="magnet-exploded-view">
            <div className="rounded-xl border-2 border-dashed border-teal-300 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-teal-900">
                {compA.code}：{compA.name}（{partAMaterial.shortName}）
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-center justify-center gap-2">
                <div className="w-12 h-12 rounded-lg border-2 border-dashed border-red-400 flex items-center justify-center text-[10px] text-red-700 font-bold">
                  偏旁槽
                </div>
                <span>+</span>
                <div className="w-12 h-12 rounded-lg border-2 border-dashed border-slate-400 flex items-center justify-center text-[10px] text-slate-700 font-bold">
                  部件槽
                </div>
                <span>=</span>
                <div className="w-16 h-12 rounded-lg border-2 border-teal-500 bg-teal-50 flex items-center justify-center text-[10px] text-teal-800 font-bold">
                  拼新字
                </div>
              </div>
              <p className="text-[11px] text-slate-600">{compA.dimensionSpec}</p>
            </div>

            <div className="rounded-xl border-2 border-dashed border-blue-300 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-blue-900">
                {compB.code}：{compB.name}（{partBMaterial.shortName}）
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center py-1">
                <span className="w-10 h-10 rounded-lg border-2 border-dashed border-[#C62828] bg-red-50 font-kai text-xl font-bold text-[#C62828] flex items-center justify-center">
                  {radical.symbol}
                </span>
                {entries.slice(0, 5).map((e) => (
                  <span
                    key={e.char}
                    className="w-10 h-10 rounded-lg border-2 border-dashed border-slate-700 bg-white font-kai text-xl font-bold text-slate-900 flex items-center justify-center"
                  >
                    {e.partner}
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
  material: EpsonMaterialProfile;
  componentRole: CraftComponentRole;
  pageIndex: number;
  totalPages: number;
  batchLabel?: string;
}> = ({ radical, entries, material, componentRole, pageIndex, totalPages, batchLabel }) => {
  const motif = getRadicalCardMotif(radical);
  const partnerItems = entries.slice(0, 8);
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
          pageTitle={`${radical.symbol} ${radical.name} · 磁贴与拼字板`}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />

        {componentRole === 'part-a' ? (
          /* COMPONENT ①: PLAY MAT & DOCKING SLOTS (44x44mm slots matching 40x40mm tiles!) */
          <div className="flex-1 flex flex-col justify-between gap-4 py-1">
            {/* Hero Assembly Stage */}
            <div className="rounded-2xl border-[0.8mm] border-teal-600 bg-teal-50/25 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <RadicalMotifSvg motif={motif} size={52} />
                  <div>
                    <div className="text-lg font-extrabold text-slate-900">
                      【{radical.symbol} {radical.name}】拼字互动底板
                    </div>
                    <div className="text-xs text-slate-600">
                      {radical.meaningTag} · 请把「组件② 软磁/贴纸字块」放进下方 44×44mm 凹槽里拼字！
                    </div>
                  </div>
                </div>
                <span className="rounded-lg bg-teal-700 text-white px-2.5 py-1 text-xs font-bold">
                  组件 ① 底板
                </span>
              </div>

              {/* 2 Parallel Assembly Rows (so child can build 2 chars simultaneously) */}
              {[1, 2].map((rowNum) => (
                <div
                  key={rowNum}
                  className="rounded-xl bg-white border border-slate-200 p-4 flex items-center justify-around"
                >
                  <div
                    className="rounded-xl border-[0.7mm] border-dashed border-[#C62828] bg-red-50/40 flex flex-col items-center justify-center text-center"
                    style={{ width: '44mm', height: '44mm' }}
                  >
                    <span className="text-[11px] font-bold text-[#C62828]">偏旁放置槽</span>
                    <span className="text-[9.5px] text-slate-400 mt-1">放入「{radical.symbol}」字块</span>
                  </div>

                  <span className="text-3xl font-black text-slate-400">+</span>

                  <div
                    className="rounded-xl border-[0.7mm] border-dashed border-slate-700 bg-slate-50/70 flex flex-col items-center justify-center text-center"
                    style={{ width: '44mm', height: '44mm' }}
                  >
                    <span className="text-[11px] font-bold text-slate-800">部件放置槽</span>
                    <span className="text-[9.5px] text-slate-400 mt-1">放入任意部件字块</span>
                  </div>

                  <span className="text-3xl font-black text-slate-400">=</span>

                  <div
                    className="rounded-xl border-[0.7mm] border-teal-500 bg-teal-50/40 flex flex-col items-center justify-center text-center px-2"
                    style={{ width: '44mm', height: '44mm' }}
                  >
                    <span className="text-xs font-extrabold text-teal-900">大声读出来！</span>
                    <span className="text-[10px] text-slate-500 mt-1">再组 1 个词语</span>
                    <span className="text-base text-amber-500 mt-2">☆ ☆ ☆</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Parent Dictation Challenge Checklist */}
            <div className="rounded-2xl border border-slate-300 bg-white p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                亲子闯关任务单（家长读词语，宝宝用组件②字块拼出对应汉字后打勾）：
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {partnerItems.slice(0, 6).map((e, i) => (
                  <div
                    key={e.char}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-teal-800 mr-1.5">关卡 {i + 1}</span>
                      <strong className="text-slate-900">{e.words[0]}</strong>
                      <span className="text-[11px] text-slate-500 ml-1">({e.pinyin})</span>
                    </div>
                    <span className="text-slate-400 text-[11px]">□ 已拼出</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* COMPONENT ②: EXACT 40x40mm CUTOUT MAGNET / STICKER TILES */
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
                    className="rounded-xl border-[0.7mm] border-dashed border-[#C62828] bg-red-50/40 flex flex-col items-center justify-center"
                    style={{ width: '40mm', height: '40mm' }}
                  >
                    <span className="text-[10px] font-bold text-[#C62828]">{radical.name}</span>
                    <span className="font-kai text-[58px] font-bold text-[#C62828] leading-none my-0.5">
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
                <span>二、墨黑部件磁贴/贴纸块 × {partnerItems.length}（每块 40×40mm）</span>
              </div>
              <div className="grid grid-cols-4 gap-3 justify-items-center">
                {partnerItems.map((entry, idx) => (
                  <div
                    key={`${entry.char}-${idx}`}
                    className="rounded-xl border-[0.7mm] border-dashed border-slate-700 bg-white flex flex-col items-center justify-center"
                    style={{ width: '40mm', height: '40mm' }}
                  >
                    <span className="text-[11px] font-bold text-[#C2410C] leading-none">
                      {entry.pinyin}
                    </span>
                    <span className="font-kai text-[52px] font-bold text-slate-900 leading-none my-0.5">
                      {entry.partner}
                    </span>
                    <span className="text-[9.5px] text-slate-500">拼成：{entry.words[0]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-amber-400 bg-amber-50/40 p-3 flex items-center justify-between">
              <div className="text-xs text-amber-950 font-semibold">
                剪下右侧奖励小贴，孩子每拼对 2 个字奖励 1 颗贴在组件①底板上：
              </div>
              <div className="flex items-center gap-2">
                {['拼字小能手', '偏旁小侦探', '全对通关'].map((badge) => (
                  <div
                    key={badge}
                    className="w-[15mm] h-[15mm] rounded-full border-[0.6mm] border-dashed border-amber-500 bg-white flex items-center justify-center text-[9px] font-extrabold text-amber-800 text-center leading-tight px-1"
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
        <span className="font-semibold text-slate-700">字趣启蒙 · {activeComp.code}</span>
      </div>
    </section>
  );
};
