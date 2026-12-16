import React, { useEffect, useMemo, useState } from 'react';
import type { HanziStrokeData } from '../types/literacy';
import { getCachedHanziData, prefetchHanziBatch } from '../services/hanziDataClient';
import { buildStrokeOrderSteps, type StrokeOrderStep } from '../utils/strokeOrderEngine';
import { speakChinese } from '../services/speechService';

function useHanziStrokeData(char: string): HanziStrokeData | null | undefined {
  const [data, setData] = useState<HanziStrokeData | null | undefined>(() =>
    char ? getCachedHanziData(char) : null
  );

  useEffect(() => {
    if (!char) {
      setData(null);
      return;
    }
    const cached = getCachedHanziData(char);
    if (cached !== undefined) {
      setData(cached);
      return;
    }
    let mounted = true;
    prefetchHanziBatch([char]).then(() => {
      if (mounted) {
        setData(getCachedHanziData(char) ?? null);
      }
    });
    return () => {
      mounted = false;
    };
  }, [char]);

  return data;
}

interface ProgressiveStrokeTileProps {
  data: HanziStrokeData;
  step: StrokeOrderStep;
  size: number;
  active?: boolean;
}

const ProgressiveStrokeTile: React.FC<ProgressiveStrokeTileProps> = ({
  data,
  step,
  size,
  active = false,
}) => {
  const startPt = data.medians?.[step.strokeIndex]?.[0];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      className={`shrink-0 rounded-[4px] bg-white select-none ${
        active ? 'ring-1 ring-[#DC2626]' : ''
      }`}
      aria-hidden="true"
    >
      <rect
        x="18"
        y="18"
        width="988"
        height="988"
        rx="80"
        fill="#FFFFFF"
        stroke={active ? '#DC2626' : '#CBD5E1'}
        strokeWidth={active ? '44' : '28'}
      />
      <line
        x1="512"
        y1="32"
        x2="512"
        y2="992"
        stroke="#F1F5F9"
        strokeWidth="16"
        strokeDasharray="48 44"
      />
      <line
        x1="32"
        y1="512"
        x2="992"
        y2="512"
        stroke="#F1F5F9"
        strokeWidth="16"
        strokeDasharray="48 44"
      />

      <g transform="translate(96, 854) scale(0.81, -0.81)">
        {/* Faint ghost of full character so child understands spatial position */}
        {data.strokes.map((pathD, idx) => (
          <path key={`g-${idx}`} d={pathD} fill="#E2E8F0" />
        ))}
        {/* Already-drawn strokes (0 .. strokeIndex - 1) */}
        {data.strokes.slice(0, step.strokeIndex).map((pathD, idx) => (
          <path key={`p-${idx}`} d={pathD} fill="#1E293B" />
        ))}
        {/* Current stroke highlighted in vermilion red */}
        {data.strokes[step.strokeIndex] && (
          <path d={data.strokes[step.strokeIndex]} fill="#DC2626" />
        )}
        {/* Tiny start-point dot showing where the pen touches down */}
        {startPt && <circle cx={startPt[0]} cy={startPt[1]} r="48" fill="#F59E0B" />}
      </g>

      {/* Step number badge in top-left corner */}
      <text
        x="84"
        y="225"
        fontSize="215"
        fontWeight="700"
        fill="#DC2626"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {step.stepNumber}
      </text>
    </svg>
  );
};

export interface StrokeOrderStripProps {
  char: string;
  printMode?: boolean;
  interactive?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Displays complete standard stroke-order sequence for a character:
 * - Explicit numbered text summary ("笔顺（共6画）：1点 · 2点 · 3提 · 4横折钩 · 5竖 · 6竖弯钩")
 * - Progressive step-by-step mini SVG frames highlighting each stroke in vermilion red
 * - Interactive screen mode lets kids click any stroke tile to hear "第X笔，名称"
 */
export const StrokeOrderStrip: React.FC<StrokeOrderStripProps> = ({
  char,
  printMode = false,
  interactive,
  compact = false,
  className = '',
}) => {
  const data = useHanziStrokeData(char);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const canInteract = interactive ?? !printMode;

  useEffect(() => {
    setActiveStepIdx(null);
  }, [char]);

  const steps = useMemo(() => (data ? buildStrokeOrderSteps(data) : []), [data]);

  if (!data || steps.length === 0) {
    return null;
  }

  const tileSize = printMode ? (compact ? 20 : 24) : compact ? 26 : 30;

  return (
    <div
      className={`${
        printMode
          ? compact
            ? 'pt-1 border-t border-amber-200/70 space-y-1'
            : 'pt-1.5 border-t border-slate-200/80 space-y-1'
          : 'pt-2 border-t border-amber-200/60 space-y-1.5'
      } ${className}`}
      data-testid={`stroke-order-strip-${char}`}
    >
      {/* Numbered Stroke Name Summary Line */}
      <div
        className={`flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-snug ${
          printMode ? 'text-[9.5px]' : 'text-[11px]'
        }`}
      >
        <span className="font-bold text-[#9A3412] shrink-0">
          笔顺（共{steps.length}画）：
        </span>
        <span className="text-slate-700">
          {steps.map((step, idx) => (
            <React.Fragment key={step.stepNumber}>
              <span
                className={
                  activeStepIdx === idx
                    ? 'font-bold text-[#DC2626] underline decoration-[#DC2626]/60'
                    : ''
                }
              >
                <span className="font-semibold text-[#C2410C]">{step.stepNumber}</span>
                {step.name}
              </span>
              {idx < steps.length - 1 && (
                <span className="text-slate-300 mx-0.5" aria-hidden="true">
                  ·
                </span>
              )}
            </React.Fragment>
          ))}
        </span>
      </div>

      {/* Progressive Step-by-Step Mini SVG Tiles */}
      <div
        className={`flex flex-wrap items-start ${printMode ? 'gap-1' : 'gap-1.5'}`}
        aria-label={`「${char}」分步笔顺图示，共${steps.length}画`}
      >
        {steps.map((step, idx) =>
          canInteract ? (
            <button
              key={step.stepNumber}
              type="button"
              onClick={() => {
                setActiveStepIdx(idx);
                speakChinese(`第${step.stepNumber}笔，${step.name}`, 0.8);
              }}
              aria-label={`第${step.stepNumber}笔：${step.name}`}
              title={`点击听第${step.stepNumber}笔：${step.name}`}
              className="group flex flex-col items-center gap-0.5 rounded p-0.5 hover:bg-amber-100/70 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-orange-600"
            >
              <ProgressiveStrokeTile
                data={data}
                step={step}
                size={tileSize}
                active={activeStepIdx === idx}
              />
              {!compact && (
                <span className="text-[9px] leading-none text-slate-600 group-hover:text-[#C2410C] max-w-[34px] truncate">
                  {step.name}
                </span>
              )}
            </button>
          ) : (
            <div key={step.stepNumber} className="flex flex-col items-center">
              <ProgressiveStrokeTile data={data} step={step} size={tileSize} />
            </div>
          )
        )}
      </div>
    </div>
  );
};

export interface StrokeOrderTextLineProps {
  char: string;
  compact?: boolean;
  className?: string;
}

/**
 * Compact single-line text stroke order for dense cards (e.g. RadicalCardFig1):
 * "笔顺：1点 · 2点 · 3提"
 */
export const StrokeOrderTextLine: React.FC<StrokeOrderTextLineProps> = ({
  char,
  compact = false,
  className = '',
}) => {
  const data = useHanziStrokeData(char);
  const steps = useMemo(() => (data ? buildStrokeOrderSteps(data) : []), [data]);

  if (!data || steps.length === 0) return null;

  return (
    <span
      className={`inline-flex flex-wrap items-center gap-x-1 ${
        compact ? 'text-[10.5px]' : 'text-xs'
      } text-slate-600 ${className}`}
      data-testid={`stroke-order-inline-${char}`}
    >
      <span className="font-semibold text-[#9A3412]">笔顺：</span>
      {steps.map((step, idx) => (
        <React.Fragment key={step.stepNumber}>
          <span>
            <span className="font-semibold text-[#C2410C]">{step.stepNumber}</span>
            {step.name}
          </span>
          {idx < steps.length - 1 && (
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
          )}
        </React.Fragment>
      ))}
    </span>
  );
};
