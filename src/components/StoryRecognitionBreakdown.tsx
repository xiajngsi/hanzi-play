import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import type { SentenceRecognitionAnalysis } from '../utils/storyEngine';

interface StoryRecognitionLegendBarProps {
  analysis: SentenceRecognitionAnalysis;
  showRecognitionMarks: boolean;
  onToggleRecognitionMarks: () => void;
  targetLabel?: string;
}

/**
 * Clean unboxed recognition summary bar + legend placed directly above story text.
 * Uses color + underline/symbol cues (never hue-only) so recognized vs unrecognized
 * characters are instantly readable for parents and children.
 */
export const StoryRecognitionLegendBar: React.FC<StoryRecognitionLegendBarProps> = ({
  analysis,
  showRecognitionMarks,
  onToggleRecognitionMarks,
  targetLabel = '本篇重点生字',
}) => {
  return (
    <div
      className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 space-y-2"
      data-testid="story-recognition-legend"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
          <span className="font-semibold text-slate-900">
            本篇共 {analysis.uniqueChars.length} 个不重复汉字
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" />
            <span>
              已认识 {analysis.recognizedUniqueChars.length} 字（{analysis.recognizedUniqueRatio}%）
            </span>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-semibold text-[#C2410C]">
            还没认识 {analysis.unknownUniqueChars.length} 字
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleRecognitionMarks}
          className="no-print inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showRecognitionMarks ? (
            <>
              <EyeOff className="h-3 w-3 text-slate-500" />
              <span>隐藏正文字色标注</span>
            </>
          ) : (
            <>
              <Eye className="h-3 w-3 text-teal-700" />
              <span>显示已认/未认标注</span>
            </>
          )}
        </button>
      </div>

      {/* Slim recognition ratio progress line */}
      <div className="h-1.5 w-full rounded-full bg-amber-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all duration-200"
          style={{ width: `${analysis.recognizedUniqueRatio}%` }}
        />
      </div>

      {showRecognitionMarks && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center rounded bg-emerald-50 border border-emerald-200 px-1 py-0.5 text-[10px] font-bold text-emerald-800 leading-none">
              ✓ 熟
            </span>
            <span>绿色字 = 已经认识</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-semibold text-[#C2410C] underline decoration-amber-400 decoration-2 underline-offset-2">
              橙色实线
            </span>
            <span>= {targetLabel}（未认）</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-medium text-slate-900 bg-amber-50/90 px-1 rounded underline decoration-amber-400 decoration-dotted decoration-2 underline-offset-2">
              虚线浅黄
            </span>
            <span>= 其他还没认识的字</span>
          </span>
        </div>
      )}
    </div>
  );
};

interface StoryRecognitionBreakdownProps {
  analysis: SentenceRecognitionAnalysis;
  recognizedChars: Set<string>;
  selectedChar?: string | null;
  onInspectChar: (char: string, pinyin: string, isTarget: boolean) => void;
  onToggleRecognized: (char: string) => void;
  defaultOpen?: boolean;
}

/**
 * Clean two-column list right below story text showing every unique character
 * split into "还没认识的字" and "已经认识的字". Clicking any character loads its
 * 4-dimension (拼音 · 字形 · 读音 · 语义) study card; clicking ✓ marks it recognized.
 */
export const StoryRecognitionBreakdown: React.FC<StoryRecognitionBreakdownProps> = ({
  analysis,
  recognizedChars,
  selectedChar,
  onInspectChar,
  onToggleRecognized,
  defaultOpen = true,
}) => {
  const [expanded, setExpanded] = useState(defaultOpen);
  const targetSet = new Set(analysis.targetCharSet);

  if (analysis.uniqueChars.length === 0) return null;

  return (
    <section
      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
      data-testid="story-recognition-breakdown"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-slate-50/60 hover:bg-slate-50 transition-colors text-left cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900">
            本篇汉字识字清单（已认识 vs 还没认识）
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            点击任意字块可按「拼音 · 字形 · 读音 · 语义」精学，点右侧小勾可直接标记认识
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 shrink-0 whitespace-nowrap">
          <span>{expanded ? '收起' : '展开'}</span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {expanded && (
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100">
          {/* Unknown Characters Group */}
          <div className="space-y-2.5" data-testid="story-unknown-chars-group">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#C2410C] tabular-nums">
                还没认识的字（{analysis.unknownUniqueChars.length} 个）
              </div>
              {analysis.unknownUniqueChars.length > 0 && (
                <span className="text-[11px] text-slate-500">带点标为本篇重点字</span>
              )}
            </div>

            {analysis.unknownUniqueChars.length === 0 ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-3 text-xs font-medium text-emerald-800">
                太棒了！这篇故事里的所有汉字宝宝都已经认识啦！
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {analysis.unknownUniqueChars.map((ch) => {
                  const py = analysis.pinyinByChar[ch] || '';
                  const isTarget = targetSet.has(ch);
                  const isSelected = selectedChar === ch;
                  return (
                    <div
                      key={ch}
                      className={`relative inline-flex items-stretch rounded-lg border transition-colors ${
                        isSelected
                          ? 'border-teal-500 bg-teal-50/70'
                          : isTarget
                            ? 'border-orange-300 bg-orange-50/80'
                            : 'border-amber-200 bg-[#FFFDF7]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onInspectChar(ch, py, isTarget)}
                        title={`${ch}（${py || '点击精学'}）· 还没认识`}
                        className="px-2 py-1.5 flex flex-col items-center justify-center min-w-[42px] cursor-pointer"
                      >
                        <span className="text-[10px] leading-none text-slate-500 mb-0.5 min-h-[10px]">
                          {py || '\u00A0'}
                        </span>
                        <span
                          className={`font-kai text-xl leading-none font-bold ${
                            isTarget ? 'text-[#C2410C]' : 'text-slate-900'
                          }`}
                        >
                          {ch}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleRecognized(ch)}
                        aria-label={`把「${ch}」标为已认识`}
                        title={`把「${ch}」标为已认识`}
                        className="px-1.5 border-l border-amber-200/80 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-r-lg transition-colors flex items-center justify-center cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                      </button>

                      {isTarget && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-1 -left-1 h-2 w-2 rounded-full bg-[#C2410C]"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recognized Characters Group */}
          <div className="space-y-2.5" data-testid="story-known-chars-group">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-700 tabular-nums">
                已经认识的字（{analysis.recognizedUniqueChars.length} 个）
              </div>
              {analysis.recognizedUniqueChars.length > 0 && (
                <span className="text-[11px] text-slate-500">点 ✓ 可改回还没认识</span>
              )}
            </div>

            {analysis.recognizedUniqueChars.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-3 text-xs text-slate-500">
                本篇暂未标出已认识的字，陪读时点字块右侧小勾即可实时记录。
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {analysis.recognizedUniqueChars.map((ch) => {
                  const py = analysis.pinyinByChar[ch] || '';
                  const isTarget = targetSet.has(ch);
                  const isSelected = selectedChar === ch;
                  const isKnown = recognizedChars.has(ch);
                  return (
                    <div
                      key={ch}
                      className={`inline-flex items-stretch rounded-lg border transition-colors ${
                        isSelected
                          ? 'border-teal-500 bg-teal-50'
                          : 'border-emerald-200 bg-emerald-50/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onInspectChar(ch, py, isTarget)}
                        title={`${ch}（${py || '点击复习'}）· 已经认识`}
                        className="px-2 py-1.5 flex flex-col items-center justify-center min-w-[42px] cursor-pointer"
                      >
                        <span className="text-[10px] leading-none text-emerald-700/80 mb-0.5 min-h-[10px]">
                          {py || '\u00A0'}
                        </span>
                        <span className="font-kai text-xl leading-none font-bold text-emerald-900">
                          {ch}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleRecognized(ch)}
                        aria-label={isKnown ? `取消「${ch}」已认识` : `把「${ch}」标为已认识`}
                        title="点击取消已认识标记"
                        className="px-1.5 border-l border-emerald-200/80 text-emerald-600 hover:text-amber-700 hover:bg-amber-50 rounded-r-lg transition-colors flex items-center justify-center cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
