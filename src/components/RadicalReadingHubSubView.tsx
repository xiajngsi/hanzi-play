import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Search, Volume2 } from 'lucide-react';
import type { RadicalItem } from '../types/literacy';
import { RADICALS_FEATURED_ORDER, RADICAL_BY_ID } from '../data/radicals80';
import { getCharactersForRadical } from '../data/characters300';
import { getCharacterMethodProfile } from '../utils/characterMethodEngine';
import { RadicalMicroReadingPanel } from './RadicalMicroReadingPanel';

interface RadicalReadingHubSubViewProps {
  selectedRadicalId: number;
  onSelectRadicalId: (id: number) => void;
  masteredRadicals: Set<number>;
  recognizedChars: Set<string>;
  generatingRadicalStory: boolean;
  radicalStoryError: string | null;
  lastGeneratedStoryTitle: string | null;
  onToggleMasteredRadical: (radicalId: number) => void;
  onToggleRecognized: (char: string) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onSpeakText: (text: string) => void;
  onGenerateAiRadicalStory: (radical: RadicalItem) => void;
  onOpenBedtimeStory: () => void;
  onJumpToRadicalCard: (radicalId: number) => void;
}

export const RadicalReadingHubSubView: React.FC<RadicalReadingHubSubViewProps> = ({
  selectedRadicalId,
  onSelectRadicalId,
  masteredRadicals,
  recognizedChars,
  generatingRadicalStory,
  radicalStoryError,
  lastGeneratedStoryTitle,
  onToggleMasteredRadical,
  onToggleRecognized,
  onPracticeChar,
  onSpeakText,
  onGenerateAiRadicalStory,
  onOpenBedtimeStory,
  onJumpToRadicalCard,
}) => {
  const [search, setSearch] = useState('');

  const filteredRadicals = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return RADICALS_FEATURED_ORDER;
    return RADICALS_FEATURED_ORDER.filter((r) =>
      `${r.symbol} ${r.name} ${r.pinyin} ${r.meaningTag} ${r.examples.map((e) => e.char + e.word).join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [search]);

  const activeRadical =
    RADICAL_BY_ID.get(selectedRadicalId) ?? filteredRadicals[0] ?? RADICALS_FEATURED_ORDER[0];
  const isMastered = masteredRadicals.has(activeRadical.id);

  const relatedChars = useMemo(
    () => getCharactersForRadical(activeRadical.id).slice(0, 8),
    [activeRadical.id]
  );

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,2fr)] gap-6 items-start"
      data-testid="radical-reading-subview"
    >
      {/* Left Selector Rail: Pick any of the 80 Radicals */}
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">选择要阅读的偏旁（共 80 篇）</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            每个偏旁均配有专属全注音短文、三字口诀与 AI 绘本定制
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="搜索要阅读的偏旁"
            placeholder="搜偏旁或例字（如：三点水、木）…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#157A6E] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
          {filteredRadicals.map((rad) => {
            const selected = rad.id === activeRadical.id;
            const mastered = masteredRadicals.has(rad.id);
            const radChars = getCharactersForRadical(rad.id);
            const knownCount = radChars.filter((c) => recognizedChars.has(c.char)).length;
            return (
              <button
                key={rad.id}
                type="button"
                onClick={() => onSelectRadicalId(rad.id)}
                className={`w-full rounded-xl border px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#157A6E] bg-teal-50/60'
                    : 'border-slate-200/80 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-kai text-xl font-bold text-[#C62828] w-7 text-center shrink-0">
                    {rad.symbol}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {rad.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{rad.meaningTag}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {radChars.length > 0 && (
                    <span className="text-[10px] font-semibold text-emerald-700 tabular-nums">
                      {knownCount}/{radChars.length}
                    </span>
                  )}
                  {mastered && (
                    <CheckCircle2
                      aria-label="已掌握"
                      className="h-4 w-4 text-emerald-600 shrink-0"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Reading & Radical Study Stage */}
      <div className="space-y-4">
        {/* Radical Identity & Quick Story Banner */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="h-14 w-14 rounded-xl border-2 border-[#EA580C] bg-[#FFFBF2] flex flex-col items-center justify-center shrink-0">
                <span className="font-kai text-3xl font-bold text-[#C62828] leading-none">
                  {activeRadical.symbol}
                </span>
              </div>
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span>{activeRadical.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeRadical.strokes} 画</span>
                  <span aria-hidden="true">·</span>
                  <span>演变：{activeRadical.evolution.join(' → ')}</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  {activeRadical.name}（{activeRadical.meaningTag}）
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onSpeakText(
                    `${activeRadical.name}，${activeRadical.meaningTag}。${activeRadical.story}`
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>听偏旁故事</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleMasteredRadical(activeRadical.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  isMastered
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isMastered ? '已掌握偏旁' : '标为已掌握'}</span>
              </button>
              <button
                type="button"
                onClick={() => onJumpToRadicalCard(activeRadical.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <span>看图1/图2详解</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{activeRadical.story}</p>
        </section>

        {/* Micro-Reading Stage */}
        <RadicalMicroReadingPanel
          radical={activeRadical}
          recognizedChars={recognizedChars}
          generatingRadicalStory={generatingRadicalStory}
          radicalStoryError={radicalStoryError}
          lastGeneratedStoryTitle={lastGeneratedStoryTitle}
          onToggleRecognized={onToggleRecognized}
          onPracticeChar={onPracticeChar}
          onGenerateAiRadicalStory={onGenerateAiRadicalStory}
          onOpenBedtimeStory={onOpenBedtimeStory}
          onJumpToRadical={onSelectRadicalId}
        />

        {/* Related Characters & 6-Method Breakdown Grid */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              「{activeRadical.symbol}」代表例字与字理学习方式
            </h3>
            <span className="text-xs text-slate-500">点击汉字听读音与记法</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {relatedChars.map((item) => {
              const profile = getCharacterMethodProfile(item.char, item, activeRadical);
              const known = recognizedChars.has(item.char);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 flex items-start justify-between gap-2.5 transition-colors ${
                    known
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-amber-200/90 bg-[#FFFDFA]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${item.char}，${item.word}。${profile.focusTip}`)}
                    className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                  >
                    <span
                      className={`font-kai text-2xl font-bold leading-none pt-0.5 shrink-0 ${
                        known ? 'text-emerald-800' : 'text-[#C2410C]'
                      }`}
                    >
                      {item.char}
                    </span>
                    <span className="min-w-0 space-y-0.5">
                      <span className="flex flex-wrap items-center gap-x-1.5 text-xs">
                        <strong className="text-slate-900">{item.word}</strong>
                        <span className="text-slate-500">{item.pinyin}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-semibold text-[#157A6E]">{profile.methodLabel}</span>
                      </span>
                      <span className="block text-[11px] text-slate-600 leading-snug">
                        {profile.focusTip}
                      </span>
                    </span>
                  </button>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleRecognized(item.char)}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap cursor-pointer ${
                        known
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-orange-50 text-[#C2410C] hover:bg-orange-100'
                      }`}
                    >
                      {known ? '✓ 已认识' : '未认识'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPracticeChar(item.char, activeRadical.id)}
                      className="text-[11px] text-[#157A6E] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      描红
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
