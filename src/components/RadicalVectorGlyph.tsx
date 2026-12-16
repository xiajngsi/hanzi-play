import React from 'react';
import { HanziSvgGlyph } from './HanziSvgGlyph';

/**
 * Maps variant/side-form radicals that lack standalone hanzi-writer-data files
 * to a donor compound character whose `radStrokes` provides the exact vector brush paths.
 */
export const RADICAL_DONOR_MAP: Record<string, string> = {
  '氵': '清',
  '讠': '请',
  '忄': '情',
  '扌': '抱',
  '饣': '饱',
  '亻': '他',
  '艹': '花',
  '纟': '红',
  '辶': '过',
  '⺮': '竿',
  '钅': '钉',
  '衤': '被',
  '攵': '放',
  '囗': '困',
};

export function getRadicalVectorDonorChar(symbol: string): string {
  return RADICAL_DONOR_MAP[symbol] ?? symbol;
}

interface RadicalVectorGlyphProps {
  symbol: string;
  size: number;
  allRed?: boolean;
  className?: string;
}

/**
 * Renders an isolated radical using razor-sharp calligraphic SVG paths from local
 * hanzi-writer-data, ensuring zero bitmap pixelation on screen or in A4 printouts.
 */
export const RadicalVectorGlyph: React.FC<RadicalVectorGlyphProps> = ({
  symbol,
  size,
  allRed = true,
  className = '',
}) => {
  const donor = RADICAL_DONOR_MAP[symbol];
  return (
    <HanziSvgGlyph
      char={donor ?? symbol}
      size={size}
      mode="solid"
      allRed={allRed}
      onlyRadical={Boolean(donor)}
      gridStyle="none"
      className={className}
    />
  );
};
