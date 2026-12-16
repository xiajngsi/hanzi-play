import React, { useEffect, useState } from 'react';
import { Loader2, RotateCcw, Sparkles } from 'lucide-react';
import type { RadicalItem } from '../types/literacy';
import { RadicalVectorArt } from './RadicalVectorArt';

interface RadicalIllustrationBoxProps {
  radical: RadicalItem;
  slot: 'origin' | 'scene';
  caption: string;
  customImageUrl?: string;
  isGenerating?: boolean;
  errorMessage?: string | null;
  onRegenerate?: () => void;
  onResetDefault?: () => void;
  compact?: boolean;
}

export const RadicalIllustrationBox: React.FC<RadicalIllustrationBoxProps> = ({
  radical,
  slot,
  caption,
  customImageUrl,
  isGenerating = false,
  errorMessage = null,
  onRegenerate,
  onResetDefault,
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [customImageUrl]);

  const showCustom = Boolean(customImageUrl) && !imgFailed;
  const isExternal = Boolean(customImageUrl && /^https?:\/\//i.test(customImageUrl));

  return (
    <div className="flex flex-col items-center justify-between h-full">
      <div
        className={`group relative w-full overflow-hidden rounded border border-slate-200 bg-white ${
          compact ? 'aspect-[3/4]' : 'aspect-[3/4] min-h-[168px]'
        }`}
      >
        {showCustom ? (
          <img
            src={customImageUrl}
            alt={`${radical.name}${caption}`}
            referrerPolicy={isExternal ? 'no-referrer' : undefined}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <RadicalVectorArt radical={radical} slot={slot} />
        )}

        {/* Loading overlay */}
        {isGenerating && (
          <div className="no-print absolute inset-0 flex flex-col items-center justify-center bg-white/85 text-teal-800 backdrop-blur-[1px]">
            <Loader2 className="h-5 w-5 animate-spin mb-1" />
            <span className="text-[11px] font-medium">AI 绘图中…</span>
          </div>
        )}

        {/* On-hover / keyboard accessible AI redraw action (hidden in print) */}
        {onRegenerate && !isGenerating && (
          <div className="no-print absolute bottom-1.5 right-1.5 flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={onRegenerate}
              aria-label={`AI重绘${radical.name}${caption}`}
              title={`使用 AI 重绘${radical.name}${caption}`}
              className="inline-flex items-center gap-1 rounded bg-slate-900/85 px-2 py-1 text-[11px] font-medium text-white hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              <span>AI重绘</span>
            </button>
            {showCustom && onResetDefault && (
              <button
                type="button"
                onClick={() => {
                  setImgFailed(false);
                  onResetDefault();
                }}
                aria-label={`恢复${radical.name}默认矢量插画`}
                title="恢复默认矢量图"
                className="inline-flex items-center justify-center rounded bg-white/95 p-1 text-slate-700 border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {errorMessage && (
        <p className="no-print mt-1 text-[11px] leading-tight text-red-600 text-center line-clamp-2">
          {errorMessage}
        </p>
      )}

      <span className="mt-1.5 text-xs font-medium text-teal-900 tracking-wide">
        {caption}
      </span>
    </div>
  );
};
