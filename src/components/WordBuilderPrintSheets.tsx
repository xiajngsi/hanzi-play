import React from 'react';
import { Scissors } from 'lucide-react';
import type {
  WordBuilderFamily,
  WordBuilderPrintStyle,
} from '../types/literacy';
import { chunkForPrintPages } from '../utils/literacyEngine';
import {
  buildPrintableCutoutCards,
  buildPrintableWorksheetBlock,
  type PrintableCutoutCard,
  type PrintableWorksheetBlock,
} from '../utils/wordBuilderEngine';
import { HanziSvgGlyph } from './HanziSvgGlyph';
import { RadicalVectorGlyph } from './RadicalVectorGlyph';

interface WordBuilderPrintSheetsProps {
  families: WordBuilderFamily[];
  style: WordBuilderPrintStyle;
  recognizedChars: Set<string>;
  skipRecognized: boolean;
  hideCardAnswers: boolean;
  gridStyle: 'tianzige' | 'mizige';
  showAllPreview: boolean;
  onExpandPreview: () => void;
}

export const WordBuilderPrintSheets: React.FC<WordBuilderPrintSheetsProps> = ({
  families,
  style,
  recognizedChars,
  skipRecognized,
  hideCardAnswers,
  gridStyle,
  showAllPreview,
  onExpandPreview,
}) => {
  const showCutouts = style === 'both' || style === 'cutout-cards';
  const showWorksheets = style === 'both' || style === 'worksheet';

  const cutoutCards: PrintableCutoutCard[] = showCutouts
    ? buildPrintableCutoutCards(families, {
        recognizedChars,
        skipRecognized,
        includeDistractors: true,
      })
    : [];
  const cutoutPages = chunkForPrintPages(cutoutCards, 12);

  const worksheetBlocks: PrintableWorksheetBlock[] = showWorksheets
    ? families
        .map((fam) => buildPrintableWorksheetBlock(fam, recognizedChars, skipRecognized))
        .filter((b): b is PrintableWorksheetBlock => b !== null)
    : [];
  const worksheetPages = chunkForPrintPages(worksheetBlocks, 2);

  const totalSheets = cutoutPages.length + worksheetPages.length;

  if (totalSheets === 0) {
    return (
      <section className="print-page rounded-lg border border-slate-300 bg-white p-10 text-center text-slate-600">
        当前筛选的母字家族里所有汉字孩子都已认识啦！可取消勾选上方「跳过已认识的字」来打印全套拼字游戏资料。
      </section>
    );
  }

  let runningPageIndex = 0;

  return (
    <>
      {/* Part 1: A4 Printable Cut-Out Tabletop Puzzle Cards (12 Cards per A4 Page, 3x4 Grid) */}
      {cutoutPages.map((pageCards, idx) => {
        const currentIndex = runningPageIndex++;
        const hiddenOnScreen = !showAllPreview && currentIndex >= 3;

        return (
          <section
            key={`cutout-${idx}`}
            className={`print-page rounded-lg border border-slate-300 bg-white p-5 shadow-sm space-y-3 ${
              hiddenOnScreen ? 'hidden print:block' : ''
            }`}
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 border-b border-slate-200 pb-2">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Scissors className="h-3.5 w-3.5 text-[#157A6E]" />
                <span>字趣启蒙 · 偏旁拼字乐可剪裁桌面卡牌（沿虚线剪开即可玩）</span>
              </span>
              <span className="tabular-nums">
                卡牌第 {idx + 1} / {cutoutPages.length} 页
              </span>
            </div>

            {idx === 0 && (
              <div className="rounded-lg border border-amber-200 bg-[#FFFBF2] px-3.5 py-2 text-[11px] text-amber-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>亲子桌游玩法：</strong>
                  把青框「母字卡」摆中间，红框「偏旁卡」放旁边；家长念词语或义项（如“和水有关、清水”），让孩子抢着拼出正确合体字并大声读顺口溜！
                </span>
                <span className="text-amber-700 font-semibold">
                  青框 = 母字 · 红框 = 偏旁 · 灰框 = 眼力干扰卡
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              {pageCards.map((card) => {
                const isStem = card.kind === 'stem';
                const isTrap = Boolean(card.isDistractor);
                return (
                  <div
                    key={card.id}
                    className={`avoid-break relative flex flex-col items-center justify-between rounded-xl border-2 border-dashed p-3 text-center min-h-[212px] ${
                      isStem
                        ? 'border-[#157A6E] bg-teal-50/25'
                        : isTrap
                          ? 'border-slate-400 bg-slate-50/70'
                          : 'border-[#C62828] bg-[#FFFBF2]'
                    }`}
                  >
                    {/* Card Header Badge */}
                    <div className="w-full flex items-center justify-between text-[10px] font-semibold">
                      <span
                        className={
                          isStem
                            ? 'text-[#157A6E]'
                            : isTrap
                              ? 'text-slate-500'
                              : 'text-[#C62828]'
                        }
                      >
                        {isStem ? '母字卡' : isTrap ? '眼力干扰卡' : '偏旁卡'}
                      </span>
                      <span className="text-slate-400">{card.familyTitle}</span>
                    </div>

                    {/* Crisp Vector Calligraphy Glyph */}
                    <div className="my-1 flex items-center justify-center">
                      {isStem ? (
                        <HanziSvgGlyph
                          char={card.symbol}
                          size={86}
                          mode="solid"
                          dualColor={false}
                          gridStyle="none"
                        />
                      ) : (
                        <RadicalVectorGlyph
                          symbol={card.symbol}
                          size={86}
                          allRed={!isTrap}
                        />
                      )}
                    </div>

                    {/* Meaning / Clue & Optional Answer Line */}
                    <div className="w-full space-y-0.5 border-t border-slate-200/80 pt-1.5">
                      <p className="text-xs font-bold text-slate-800 leading-tight">
                        {card.subLabel}
                      </p>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        {card.hintLine}
                      </p>
                      {!hideCardAnswers && card.answerLine && (
                        <p className="text-[10px] font-semibold text-teal-800 pt-0.5 leading-tight">
                          {card.answerLine}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Part 2: A4 Printable Paper Matching & Tracing Worksheets (2 Families per A4 Page) */}
      {worksheetPages.map((pageBlocks, idx) => {
        const currentIndex = runningPageIndex++;
        const hiddenOnScreen = !showAllPreview && currentIndex >= 3;

        return (
          <section
            key={`worksheet-${idx}`}
            className={`print-page rounded-lg border border-slate-300 bg-white p-5 shadow-sm space-y-4 ${
              hiddenOnScreen ? 'hidden print:block' : ''
            }`}
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 border-b border-slate-200 pb-2">
              <span className="font-medium text-slate-700">
                字趣启蒙 · 偏旁拼字纸面闯关单（连一连 · 写一写 · 读顺口溜）
              </span>
              <span className="tabular-nums">
                姓名：__________  日期：__________ · 第 {idx + 1} / {worksheetPages.length} 页
              </span>
            </div>

            <div className="space-y-4">
              {pageBlocks.map((block) => (
                <div
                  key={block.family.id}
                  className="avoid-break rounded-xl border-2 border-[#157A6E]/60 bg-white p-4 space-y-3"
                >
                  {/* Family Block Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#157A6E] text-sm font-bold text-white">
                        {block.family.stem}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">
                        {block.family.title}拼字大闯关
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-600">
                      ① 用铅笔把左边偏旁连到右边词语 → ② 在格子里写出拼成的新字
                    </span>
                  </div>

                  {/* 3-Column Matching Layout: [Left Radicals] -- [Center Stem] -- [Right Shuffled Clues + Tracing Boxes] */}
                  <div className="grid grid-cols-[1fr_92px_1.55fr] gap-3 items-center">
                    {/* Left Column: Radical Bubbles with Right Connection Dot */}
                    <div className="space-y-2">
                      {block.radicals.map((rad) => (
                        <div
                          key={rad.radicalSymbol}
                          className="flex items-center justify-between rounded-lg border border-red-200 bg-[#FFFBF2] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <RadicalVectorGlyph symbol={rad.radicalSymbol} size={32} />
                            <span className="text-xs font-semibold text-slate-700">
                              {rad.radicalMeaning}
                            </span>
                          </div>
                          <span
                            aria-hidden="true"
                            className="h-3 w-3 rounded-full border-2 border-[#C62828] bg-white shrink-0"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Center Column: Mother Stem Anchor */}
                    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-teal-700/30 bg-teal-50/35 py-3 px-2 text-center">
                      <span className="text-[10px] font-bold text-teal-800 mb-1">
                        加上母字
                      </span>
                      <HanziSvgGlyph
                        char={block.family.stem}
                        size={54}
                        mode="solid"
                        dualColor={false}
                        gridStyle="none"
                      />
                      <span className="mt-1 text-[11px] font-bold text-slate-700">
                        {block.family.stemPinyin}
                      </span>
                    </div>

                    {/* Right Column: Shuffled Masked Words + Tracing/Writing Boxes */}
                    <div className="space-y-2">
                      {block.shuffledClues.map((clue) => (
                        <div
                          key={clue.resultChar}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/40 px-2.5 py-1"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              aria-hidden="true"
                              className="h-3 w-3 rounded-full border-2 border-[#157A6E] bg-white shrink-0"
                            />
                            <div className="leading-tight">
                              <div className="text-[10px] font-bold text-orange-700">
                                {clue.pinyin}
                              </div>
                              <div className="text-xs font-bold text-slate-900 whitespace-nowrap">
                                {clue.maskedWord}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <HanziSvgGlyph
                              char={clue.resultChar}
                              size={38}
                              mode={hideCardAnswers ? 'blank' : 'trace'}
                              dualColor={true}
                              gridStyle={gridStyle}
                            />
                            <HanziSvgGlyph
                              char={clue.resultChar}
                              size={38}
                              mode="blank"
                              gridStyle={gridStyle}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Family Chant & Star Coloring Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FFFBF2] border border-amber-200/80 px-3 py-2 text-xs">
                    <span className="text-slate-800">
                      <strong className="text-amber-900">读一读顺口溜：</strong>
                      {block.family.familyRhyme}
                    </span>
                    <span className="font-semibold text-amber-800 whitespace-nowrap">
                      读熟涂星星：☆ ☆ ☆
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {/* Screen-only Fast Preview Expansion Notice */}
      {!showAllPreview && totalSheets > 3 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs sm:text-sm text-slate-600 shadow-xs">
          <span className="tabular-nums">
            为保证屏幕预览流畅，当前仅展示前 3 页；点击「立即打印 / 另存 PDF」将自动输出全部{' '}
            <strong className="text-slate-900">{totalSheets}</strong> 页拼字游戏资料
          </span>
          <button
            type="button"
            onClick={onExpandPreview}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            展开预览全部 {totalSheets} 页
          </button>
        </div>
      )}
    </>
  );
};
