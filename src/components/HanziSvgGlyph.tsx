import React, { useEffect, useState } from 'react';
import type { HanziStrokeData } from '../types/literacy';
import {
  getCachedHanziData,
  prefetchHanziBatch,
} from '../services/hanziDataClient';

interface HanziSvgGlyphProps {
  char: string;
  size?: number;
  mode?: 'solid' | 'trace' | 'blank';
  dualColor?: boolean;
  gridStyle?: 'tianzige' | 'mizige' | 'none';
  borderColor?: string;
  strokeHex?: string;
  className?: string;
  allRed?: boolean;
  onlyRadical?: boolean;
}

/**
 * Renders crisp, authentic stroke-order SVG glyphs directly from local hanzi-writer-data.
 * Supports Fig 2's dual-color radical highlighting (vermilion #C62828 radical strokes +
 * deep ink #1E293B remaining strokes), faint tracing variants, and centered radical-only rendering.
 */
export const HanziSvgGlyph: React.FC<HanziSvgGlyphProps> = ({
  char,
  size = 56,
  mode = 'solid',
  dualColor = false,
  gridStyle = 'tianzige',
  borderColor = '#94A3B8',
  strokeHex = '#1E293B',
  className = '',
  allRed = false,
  onlyRadical = false,
}) => {
  const [data, setData] = useState<HanziStrokeData | null | undefined>(() =>
    mode === 'blank' ? null : getCachedHanziData(char)
  );

  useEffect(() => {
    if (mode === 'blank') return;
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
  }, [char, mode]);

  const radSet = new Set<number>(data?.radStrokes ?? []);

  const strokeColor = (idx: number): string => {
    if (allRed) {
      return mode === 'trace' ? '#F3B4B4' : '#C62828';
    }
    if (dualColor && radSet.has(idx)) {
      return mode === 'trace' ? '#F4A6A6' : '#C62828';
    }
    return mode === 'trace' ? '#CBD5E1' : strokeHex;
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {/* Background & Border */}
      {gridStyle !== 'none' && (
        <>
          <rect
            x="16"
            y="16"
            width="992"
            height="992"
            fill="#FFFFFF"
            stroke={borderColor}
            strokeWidth="26"
          />
          {/* Crosshair dashed lines (Tianzigé) */}
          <line
            x1="512"
            y1="26"
            x2="512"
            y2="998"
            stroke="#CBD5E1"
            strokeWidth="16"
            strokeDasharray="36 32"
          />
          <line
            x1="26"
            y1="512"
            x2="998"
            y2="512"
            stroke="#CBD5E1"
            strokeWidth="16"
            strokeDasharray="36 32"
          />
          {gridStyle === 'mizige' && (
            <>
              <line
                x1="26"
                y1="26"
                x2="998"
                y2="998"
                stroke="#E2E8F0"
                strokeWidth="14"
                strokeDasharray="32 32"
              />
              <line
                x1="998"
                y1="26"
                x2="26"
                y2="998"
                stroke="#E2E8F0"
                strokeWidth="14"
                strokeDasharray="32 32"
              />
            </>
          )}
        </>
      )}

      {/* Character Strokes (HanziWriter coordinate system transform) */}
      {mode !== 'blank' && data && data.strokes.length > 0 ? (() => {
        const useOnlyRad = onlyRadical && radSet.size > 0;
        let dx = 0;
        let dy = 0;
        if (useOnlyRad && Array.isArray(data.medians)) {
          let minX = Infinity;
          let maxX = -Infinity;
          let minY = Infinity;
          let maxY = -Infinity;
          for (const idx of radSet) {
            const pts = data.medians[idx];
            if (!pts) continue;
            for (const [x, y] of pts) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
          if (Number.isFinite(minX) && Number.isFinite(maxX)) {
            const cx = (minX + maxX) / 2;
            const cy = (minY + maxY) / 2;
            dx = Math.round(512 - cx);
            dy = Math.round(388 - cy);
          }
        }
        return (
          <g
            transform={`translate(82, 858) scale(0.84, -0.84)${
              dx !== 0 || dy !== 0 ? ` translate(${dx}, ${dy})` : ''
            }`}
          >
            {data.strokes.map((pathD, idx) => {
              if (useOnlyRad && !radSet.has(idx)) return null;
              return <path key={idx} d={pathD} fill={strokeColor(idx)} />;
            })}
          </g>
        );
      })() : mode !== 'blank' ? (
        <text
          x="512"
          y="740"
          textAnchor="middle"
          fontSize="680"
          className="font-kai"
          fill={
            allRed
              ? mode === 'trace'
                ? '#F3B4B4'
                : '#C62828'
              : mode === 'trace'
                ? '#CBD5E1'
                : '#1E293B'
          }
        >
          {char}
        </text>
      ) : null}
    </svg>
  );
};
