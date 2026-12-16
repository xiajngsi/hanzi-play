import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, PenTool, Printer, Square, Volume2 } from 'lucide-react';
import { PATENT_CHANTS } from '../data/chants';
import { RADICAL_BY_ID } from '../data/radicals80';
import { speakChinese, speakLinesSequentially, stopSpeaking } from '../services/speechService';

interface ChantsViewProps {
  speechRate: number;
  recognizedChars: Set<string>;
  onToggleRecognized: (char: string) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onOpenPrintChants: () => void;
}

export const ChantsView: React.FC<ChantsViewProps> = ({
  speechRate,
  recognizedChars,
  onToggleRecognized,
  onPracticeChar,
  onOpenPrintChants,
}) => {
  const [playingSectionId, setPlayingSectionId] = useState<number | null>(null);
  const [activeLineIndex, setActiveLineIndex] = useState<number | null>(null);
  const [onlyWithUnknown, setOnlyWithUnknown] = useState(false);
  const [selectedInSection, setSelectedInSection] = useState<{
    sectionId: number;
    char: string;
    pinyin: string;
    radicalId: number;
  } | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
      stopSpeaking();
    };
  }, []);

  const overallStats = useMemo(() => {
    const unique = new Set<string>();
    for (const sec of PATENT_CHANTS) {
      for (const line of sec.lines) {
        for (const item of line) {
          unique.add(item.char);
        }
      }
    }
    let known = 0;
    for (const ch of unique) {
      if (recognizedChars.has(ch)) known += 1;
    }
    return {
      totalUnique: unique.size,
      knownUnique: known,
      unknownUnique: unique.size - known,
    };
  }, [recognizedChars]);

  const visibleChants = useMemo(() => {
    if (!onlyWithUnknown) return PATENT_CHANTS;
    return PATENT_CHANTS.filter((sec) =>
      sec.lines.some((line) => line.some((item) => !recognizedChars.has(item.char)))
    );
  }, [onlyWithUnknown, recognizedChars]);

  const handlePlaySection = (sectionId: number, lines: string[]) => {
    if (playingSectionId === sectionId) {
      cancelRef.current?.();
      setPlayingSectionId(null);
      setActiveLineIndex(null);
      return;
    }

    cancelRef.current?.();
    setPlayingSectionId(sectionId);
    cancelRef.current = speakLinesSequentially(
      lines,
      speechRate,
      (idx) => setActiveLineIndex(idx),
      () => {
        setPlayingSectionId(null);
        setActiveLineIndex(null);
      }
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
            专利三字押韵识字经（CN101441821A）
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            遵循“三字一句、四句一段、上方注音”快速识字法 · 点击汉字听读音并可一键标记已认识或去描红
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPrintChants}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>打印三字识字经手册</span>
        </button>
      </div>

      {/* Recognition Summary & Legend Bar */}
      <div
        className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
        data-testid="chants-recognition-summary"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
          <span className="font-semibold text-slate-900">
            全部识字经共 {overallStats.totalUnique} 个不重复汉字
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" />
            <span>已认识 {overallStats.knownUnique} 字</span>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-semibold text-[#C2410C]">
            还没认识 {overallStats.unknownUnique} 字
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            |
          </span>
          <span className="inline-flex items-center gap-1 text-slate-600">
            <span className="inline-block rounded bg-emerald-50 border border-emerald-200 px-1 text-[10px] font-bold text-emerald-800">
              ✓ 绿底
            </span>
            <span>已认识</span>
          </span>
          <span className="inline-flex items-center gap-1 text-slate-600">
            <span className="inline-block rounded bg-amber-50 border border-amber-200 px-1 text-[10px] font-bold text-[#C2410C]">
              黄底
            </span>
            <span>还没认识</span>
          </span>
        </div>

        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={onlyWithUnknown}
            onChange={(e) => setOnlyWithUnknown(e.target.checked)}
            className="rounded border-slate-300 text-orange-600 focus:ring-orange-600"
          />
          <span>只看含未认字的段落</span>
        </label>
      </div>

      {visibleChants.length === 0 ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-8 text-center text-sm text-emerald-900">
          太棒了！全部专利三字识字经里的汉字宝宝都已经认识啦！取消勾选可随时复习全部段落。
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleChants.map((section) => {
            const isPlaying = playingSectionId === section.id;
            const plainLines = section.lines.map((l) => l.map((c) => c.char).join(''));
            const linkedRadicals = section.radicalIds
              .map((id) => RADICAL_BY_ID.get(id))
              .filter((r): r is NonNullable<typeof r> => Boolean(r));

            const flatChars = section.lines.flatMap((l) => l.map((c) => c.char));
            const knownInSection = flatChars.filter((ch) => recognizedChars.has(ch)).length;
            const unknownInSection = flatChars.length - knownInSection;
            const activeSelected =
              selectedInSection?.sectionId === section.id ? selectedInSection : null;

            return (
              <article
                key={section.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h2 className="text-base font-bold text-slate-900">{section.title}</h2>
                        <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                          已认 {knownInSection}/{flatChars.length}
                        </span>
                        {unknownInSection > 0 && (
                          <span className="text-xs font-semibold text-[#C2410C] tabular-nums">
                            · 未认 {unknownInSection}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        对应偏旁：
                        {linkedRadicals.map((r, i) => (
                          <React.Fragment key={r.id}>
                            <span className="font-semibold text-[#C62828]">{r.symbol}</span>
                            <span>（{r.name}）</span>
                            {i < linkedRadicals.length - 1 && ' · '}
                          </React.Fragment>
                        ))}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePlaySection(section.id, plainLines)}
                      aria-label={isPlaying ? `停止朗读${section.title}` : `朗读${section.title}`}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isPlaying
                          ? 'bg-orange-600 text-white hover:bg-orange-700'
                          : 'bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100'
                      }`}
                    >
                      {isPlaying ? (
                        <Square className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                      <span>{isPlaying ? '停止朗读' : '整段朗读'}</span>
                    </button>
                  </div>

                  {/* 4 Lines × 3 Characters with Pinyin Above & Recognized/Unknown Status */}
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {section.lines.map((lineChars, lineIdx) => {
                      const lineActive = isPlaying && activeLineIndex === lineIdx;
                      return (
                        <div
                          key={lineIdx}
                          className={`rounded-lg border px-1.5 py-2 flex items-center justify-center gap-1 transition-colors ${
                            lineActive
                              ? 'border-orange-400 bg-[#FFFBF2]'
                              : 'border-slate-100 bg-slate-50/70'
                          }`}
                        >
                          {lineChars.map((item, charIdx) => {
                            const isKnown = recognizedChars.has(item.char);
                            const isSelected =
                              activeSelected?.char === item.char;
                            const radId = section.radicalIds[lineIdx] ?? section.radicalIds[0];

                            return (
                              <button
                                key={charIdx}
                                type="button"
                                onClick={() => {
                                  speakChinese(item.char, speechRate);
                                  setSelectedInSection({
                                    sectionId: section.id,
                                    char: item.char,
                                    pinyin: item.pinyin,
                                    radicalId: radId,
                                  });
                                }}
                                data-recognized={isKnown ? 'true' : 'false'}
                                aria-label={`汉字 ${item.char}，拼音 ${item.pinyin}，${
                                  isKnown ? '已认识' : '还没认识'
                                }`}
                                className={`relative flex flex-col items-center rounded-md border px-1.5 py-1 transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'border-teal-500 bg-teal-50 ring-1 ring-teal-500'
                                    : isKnown
                                      ? 'border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100/70'
                                      : 'border-amber-200/80 bg-[#FFFDF7] hover:bg-amber-50'
                                }`}
                              >
                                {isKnown && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-600 text-white flex items-center justify-center"
                                  >
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                                <span
                                  className={`text-[10px] font-medium leading-none mb-1 ${
                                    isKnown ? 'text-emerald-700' : 'text-orange-600'
                                  }`}
                                >
                                  {item.pinyin}
                                </span>
                                <span
                                  className={`font-kai text-2xl font-bold leading-none ${
                                    isKnown ? 'text-emerald-900' : 'text-slate-900'
                                  }`}
                                >
                                  {item.char}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>

                  {/* Inline Quick-Action Strip when a character in this chant is tapped */}
                  {activeSelected && (
                    <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50/50 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-kai text-xl font-bold text-slate-900 leading-none">
                          {activeSelected.char}
                        </span>
                        <span className="text-slate-500">{activeSelected.pinyin}</span>
                        <span
                          className={`font-semibold ${
                            recognizedChars.has(activeSelected.char)
                              ? 'text-emerald-700'
                              : 'text-[#C2410C]'
                          }`}
                        >
                          {recognizedChars.has(activeSelected.char) ? '✓ 已认识' : '还没认识'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleRecognized(activeSelected.char)}
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                            recognizedChars.has(activeSelected.char)
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                          <span>
                            {recognizedChars.has(activeSelected.char) ? '已认识' : '标为已认识'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onPracticeChar(activeSelected.char, activeSelected.radicalId)
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-[#157A6E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
                        >
                          <PenTool className="h-3 w-3" />
                          <span>去描红</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-slate-600 border-t border-slate-100 pt-2.5">
                  {section.explanation}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
