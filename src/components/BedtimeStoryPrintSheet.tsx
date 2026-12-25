import React, { useEffect } from 'react';
import type {
  BedtimeStory,
  CharMemoryRecord,
  StoryPrintGameMode,
  StoryPrintLayout,
  StoryQuizGameId,
} from '../types/literacy';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { STORY_THEME_META } from '../data/curatedStories';
import {
  MAX_STORY_LEARN_CHARS,
  buildStoryCharFourDimGuide,
  estimateStoryPrintVisualLines,
  getStoryCoreStudyChars,
  planStoryPrintPages,
  type StoryCharFourDimGuide,
} from '../utils/storyEngine';
import {
  STORY_QUIZ_META_BY_ID,
  buildStoryQuizSuite,
  resolveStoryPrintGames,
  splitGamesAcrossPrintPages,
  type StoryQuizSuite,
} from '../utils/storyQuizEngine';
import { getStoryPrintCharBadge, type PrintCharRoleBadge } from '../utils/memoryEngine';
import { makeCharPictographKey, makeIllustrationKey } from '../services/illustrationStore';
import { prefetchHanziBatch } from '../services/hanziDataClient';
import { HanziSvgGlyph } from './HanziSvgGlyph';
import { StorySceneArtwork } from './StorySceneArtwork';
import { CharPictographVisual } from './CharPictographVisual';
import { StrokeOrderStrip } from './StrokeOrderStrip';
import { SinglePrintGameBlock } from './StoryPrintGameRenderers';

interface BedtimeStoryPrintSheetProps {
  story: BedtimeStory;
  layout: StoryPrintLayout;
  gridStyle: 'tianzige' | 'mizige';
  imageUrl?: string;
  recognizedChars: Set<string>;
  charMemory?: Record<string, CharMemoryRecord>;
  customImages: Record<string, string>;
  gameMode?: StoryPrintGameMode;
  selectedGames?: StoryQuizGameId[];
  gameSeed?: number;
  includeTracing?: boolean;
}

interface PrintCharEntry {
  char: string;
  guide: StoryCharFourDimGuide;
  pictographUrl: string | null;
  roleBadge: PrintCharRoleBadge;
}

const CHAR_LOOKUP = new Map(DAILY_800_CHARACTERS.map((item) => [item.char, item]));

function getConciseMemoryLine(guide: StoryCharFourDimGuide): string {
  const explanation = guide.meaning.explanation?.trim() ?? '';
  if (explanation && explanation.length <= 28) return explanation;
  const caption = guide.visual.caption?.trim() ?? '';
  const cleaned = caption
    .replace(/^偏旁「[^」]+」象形图解[：·\s]*/, '')
    .replace(/^看图记偏旁[：·\s]*/, '')
    .trim();
  if (cleaned) return cleaned;
  return explanation || `常用词：${guide.meaning.word}`;
}

const PrintRoleTag: React.FC<{ badge: PrintCharRoleBadge }> = ({ badge }) => {
  if (badge.kind === 'new') return null;
  const toneClass =
    badge.kind === 'review-stuck'
      ? 'border-amber-400 bg-amber-100 text-amber-950'
      : 'border-teal-300 bg-teal-50 text-teal-900';
  return (
    <span
      data-testid={`print-role-badge-${badge.kind}`}
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-bold leading-none whitespace-nowrap shrink-0 ${toneClass}`}
    >
      {badge.label}
    </span>
  );
};

const TraceBox: React.FC<{
  gridStyle: 'tianzige' | 'mizige';
  char?: string;
  faint?: boolean;
  size?: number;
}> = ({ gridStyle, char, faint = false, size = 48 }) => (
  <HanziSvgGlyph
    char={char ?? ''}
    size={size}
    mode={!char ? 'blank' : faint ? 'trace' : 'solid'}
    dualColor={Boolean(char && !faint)}
    gridStyle={gridStyle}
    borderColor="#94A3B8"
  />
);

/**
 * Spacious, large-print, low-density pictograph learning row for `storybook` mode.
 * Keeps only high-signal elements for 4–6 year olds:
 * [Big Pictograph] → [Pinyin + Big Dual-Color Tianzige] | [Big Word + Formula + 1-line cue] | [☐ 认识]
 */
const PrintPictographRow: React.FC<{
  entry: PrintCharEntry;
  gridStyle: 'tianzige' | 'mizige';
  includeTracing?: boolean;
}> = ({ entry, gridStyle, includeTracing = false }) => {
  const { guide, pictographUrl } = entry;
  const memoryLine = getConciseMemoryLine(guide);

  return (
    <div
      className="avoid-break rounded-2xl border border-amber-200/90 bg-[#FFFDF7] px-3.5 py-2.5 space-y-2"
      data-testid={`print-picto-card-${entry.char}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Enlarged Pictograph Illustration */}
          <div className="h-[64px] w-[64px] shrink-0 rounded-xl border border-amber-200 bg-white overflow-hidden">
            <CharPictographVisual
              char={guide.char}
              radicalId={guide.visual.radicalId}
              customImageUrl={pictographUrl}
              alt={`${guide.char}（${guide.meaning.word}）形象画`}
            />
          </div>

          <span className="text-amber-500 text-base font-bold shrink-0" aria-hidden="true">
            →
          </span>

          {/* Large Pinyin + Dual-Color Tianzige Character */}
          <div className="shrink-0 flex flex-col items-center">
            <span className="text-[12px] font-bold text-[#157A6E] leading-none mb-1">
              {guide.pinyin.pinyin || '\u00A0'}
            </span>
            <HanziSvgGlyph
              char={guide.char}
              size={52}
              mode="solid"
              dualColor={true}
              gridStyle={gridStyle}
              borderColor="#CBD5E1"
            />
          </div>

          {/* Clean 2-Line Word + Formula + 1-Line Kid Memory Cue */}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-tight">
              <PrintRoleTag badge={entry.roleBadge} />
              {guide.meaning.word && guide.meaning.word !== guide.char && (
                <span className="text-[17px] font-bold text-slate-900">{guide.meaning.word}</span>
              )}
              <span className="text-[13px] font-semibold text-[#C2410C]">{guide.shape.formula}</span>
            </div>
            <p className="text-[12.5px] text-slate-600 leading-snug truncate">{memoryLine}</p>
          </div>
        </div>

        {/* Single Clean Recognition Check Box */}
        <div className="shrink-0 pl-3 border-l border-amber-200/70">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap">
            <span className="inline-block h-4 w-4 rounded border-2 border-slate-400 bg-white" />
            认识
          </span>
        </div>
      </div>

      {/* Optional Stroke Order Sequence (only shown when parent opts in) */}
      {includeTracing && <StrokeOrderStrip char={entry.char} printMode={true} compact={true} />}
    </div>
  );
};

const BedtimeChatFooter: React.FC<{
  parentQuestions: string[];
  compact?: boolean;
}> = ({ parentQuestions, compact = false }) => (
  <div
    className={`avoid-break rounded-2xl border border-slate-200 bg-slate-50/55 ${
      compact ? 'px-3.5 py-2' : 'px-4 py-3'
    } grid grid-cols-[1.6fr_1fr] gap-4 items-center`}
    data-testid="print-story-bedtime-chat"
  >
    <div className="space-y-1">
      <p className={`${compact ? 'text-[14px]' : 'text-[15px]'} font-bold text-slate-900`}>亲子聊一聊</p>
      <ol className={`space-y-0.5 ${compact ? 'text-[12.5px]' : 'text-[13.5px]'} text-slate-800 leading-relaxed`}>
        {parentQuestions.slice(0, 2).map((q, i) => (
          <li key={i}>
            {i + 1}. {q}
          </li>
        ))}
      </ol>
    </div>

    <div className={`rounded-xl border border-amber-200 bg-white ${compact ? 'px-3 py-1.5' : 'px-3.5 py-2.5'} space-y-1`}>
      <p className="text-[12px] font-bold text-slate-800">睡前打卡小星星</p>
      <div className="flex flex-col gap-0.5 text-[12px] text-slate-700">
        <span>☆ 指读故事一遍</span>
        <span>☆ 认出今日生字</span>
      </div>
    </div>
  </div>
);

/**
 * Flexible large-print paper literacy game sheet section supporting any subset of the 8 rule-based games.
 */
const StoryPrintGameSection: React.FC<{
  storyTitle: string;
  suite: StoryQuizSuite;
  gameIds: StoryQuizGameId[];
  stageOffset?: number;
  pictographByChar: Map<string, string | null>;
  overflowEntryCount?: number;
  isBonusPage?: boolean;
}> = ({
  storyTitle,
  suite,
  gameIds,
  stageOffset = 0,
  pictographByChar,
  overflowEntryCount = 0,
  isBonusPage = false,
}) => {
  const compact = overflowEntryCount > 0;
  const starMarks = gameIds.map(() => '☆').join(' ');

  return (
    <div
      className={`avoid-break rounded-2xl border-2 border-teal-200/90 bg-gradient-to-b from-teal-50/35 to-white flex flex-col justify-between ${
        compact ? 'p-3.5 space-y-3' : 'flex-1 p-5 space-y-4'
      }`}
      data-testid={isBonusPage ? `print-story-literacy-game-bonus-${stageOffset}` : 'print-story-literacy-game'}
    >
      {/* Clean Header */}
      <div className="flex items-center justify-between gap-2 border-b border-teal-100 pb-2">
        <h2 className="text-[16px] font-bold text-slate-900">
          {isBonusPage
            ? `趣味识字加餐闯关（续） · 《${storyTitle}》`
            : `趣味识字小游戏 · 《${storyTitle}》`}
        </h2>
        <div className="shrink-0 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900">
          闯关奖章：{starMarks}
        </div>
      </div>

      {/* Rendered Game Stages */}
      <div className={compact ? 'space-y-3' : 'flex-1 flex flex-col justify-evenly gap-4'}>
        {gameIds.map((gid, idx) => (
          <SinglePrintGameBlock
            key={`${gid}-${stageOffset + idx}`}
            gameId={gid}
            stageIndex={stageOffset + idx}
            suite={suite}
            pictographByChar={pictographByChar}
            compact={compact}
            overflowEntryCount={overflowEntryCount}
          />
        ))}
      </div>

      {/* Clean Parent Signature Bar */}
      <div className="pt-1.5 border-t border-teal-100 flex items-center justify-between text-[13px] text-slate-700">
        <span className="font-semibold text-teal-900">
          {gameIds
            .map((gid) => `☆ ${STORY_QUIZ_META_BY_ID.get(gid)?.shortTitle ?? '闯关'}`)
            .join('　　')}
        </span>
        <span>家长点赞签名：________________</span>
      </div>
    </div>
  );
};

export const BedtimeStoryPrintSheet: React.FC<BedtimeStoryPrintSheetProps> = ({
  story,
  layout,
  gridStyle,
  imageUrl,
  recognizedChars,
  charMemory,
  customImages,
  gameMode = 'smart',
  selectedGames,
  gameSeed = 0,
  includeTracing = false,
}) => {
  const themeLabel = STORY_THEME_META[story.theme]?.label ?? '睡前微阅读';

  // Strictly cap story core characters to <= 5
  const orderedUnknown = getStoryCoreStudyChars(
    story,
    recognizedChars,
    MAX_STORY_LEARN_CHARS,
    charMemory
  );

  const entries: PrintCharEntry[] = orderedUnknown.chars.map((ch) => {
    const vocabHit = story.vocabulary.find((v) => v.char === ch);
    const catHit = CHAR_LOOKUP.get(ch);
    const pinyin = orderedUnknown.pinyinByChar[ch] || vocabHit?.pinyin || catHit?.pinyin || '';
    const guide = buildStoryCharFourDimGuide(ch, {
      pinyin,
      isTarget: story.targetChars.includes(ch),
      sentences: story.sentences,
      vocabulary: story.vocabulary,
    });
    const charImg = customImages[makeCharPictographKey(ch)];
    const radImg = guide.visual.radicalId
      ? customImages[makeIllustrationKey(guide.visual.radicalId, 'origin')]
      : undefined;

    return {
      char: ch,
      guide,
      pictographUrl: charImg ?? radImg ?? null,
      roleBadge: getStoryPrintCharBadge(ch, story, charMemory, recognizedChars),
    };
  });

  const pictographByChar = new Map(entries.map((e) => [e.char, e.pictographUrl]));
  const quizSuite = buildStoryQuizSuite(
    story,
    entries.map((e) => e.char),
    story.reviewChars,
    gameSeed
  );
  const resolvedGameIds = resolveStoryPrintGames(story, gameMode, selectedGames, gameSeed);
  const { primaryPageGames, extraGamePages } = splitGamesAcrossPrintPages(resolvedGameIds, 2);

  const visualLines = estimateStoryPrintVisualLines(story.sentences);
  const pagePlans = planStoryPrintPages(entries, visualLines, layout);
  const grandTotalPages = pagePlans.length + extraGamePages.length;

  const charsKey = orderedUnknown.chars.join('');
  useEffect(() => {
    if (orderedUnknown.chars.length > 0) {
      void prefetchHanziBatch(orderedUnknown.chars);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.id, charsKey]);

  const isTraceMode = includeTracing || layout === 'read-and-trace';
  const modeTitle = isTraceMode ? '附描红版' : '纯认读绘本版';
  const issuePrefix = typeof story.issueNumber === 'number' ? `第 ${story.issueNumber} 篇 · ` : '';
  const storyCharSizeClass = visualLines >= 7 || isTraceMode ? 'text-[24px]' : 'text-[26px]';

  return (
    <>
      {pagePlans.map((plan) => {
        const isFirstPage = plan.pageNumber === 1;
        const isLastPage = plan.pageNumber === grandTotalPages;
        const overflowEntryCount = !plan.showStoryHeader ? plan.entries.length : 0;

        return (
          <section
            key={plan.pageNumber}
            className="print-page rounded-lg border border-slate-300 bg-white p-5 shadow-sm flex flex-col justify-between min-h-[1060px] print:min-h-[274mm]"
            data-testid={
              isFirstPage
                ? isTraceMode
                  ? 'print-sheet-read-and-trace'
                  : 'print-sheet-storybook'
                : isTraceMode
                  ? `print-sheet-read-and-trace-p${plan.pageNumber}`
                  : `print-sheet-storybook-p${plan.pageNumber}`
            }
          >
            <div className="flex-1 flex flex-col gap-3">
              {/* Minimal Top Bar */}
              <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-1.5 shrink-0">
                <span>
                  字趣启蒙 · {issuePrefix}睡前绘本阅读单（{modeTitle}） · {themeLabel}
                </span>
                <span>
                  {isFirstPage
                    ? '小读者：__________   日期：__________'
                    : `《${story.title}》 · 第 ${plan.pageNumber}/${grandTotalPages} 页`}
                </span>
              </div>

              {/* Page 1: Enlarged Story Title, Big Picture-Book Illustration & Large-Print Full-Pinyin Story */}
              {plan.showStoryHeader && (
                <div className="space-y-3 shrink-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h1 className="text-[26px] font-bold text-slate-900 tracking-wide leading-tight">
                      {issuePrefix}《{story.title}》
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-semibold">
                        {orderedUnknown.isReviewFallback
                          ? `温故复习（${entries.length}字）：`
                          : `今日生字（${entries.length}字）：`}
                      </span>
                      <strong className="font-kai text-[21px] font-bold text-[#C2410C] tracking-[0.22em]">
                        {entries.map((e) => e.char).join(' ')}
                      </strong>
                    </div>
                  </div>

                  {/* Full-Width Large Picture-Book Hero Illustration */}
                  <div className="w-full rounded-2xl overflow-hidden border border-slate-300 bg-slate-50">
                    <StorySceneArtwork
                      theme={story.theme}
                      title={story.title}
                      imageUrl={imageUrl || story.defaultImageUrl}
                      printMode={true}
                      printHero={true}
                    />
                  </div>

                  {/* Large-Print Full-Pinyin Kai Story Body */}
                  <div
                    className="rounded-2xl border-2 border-amber-200/90 bg-[#FFFDF8] px-5 py-3.5 space-y-2.5"
                    data-testid="print-story-body"
                  >
                    {story.sentences.map((sentence, sIdx) => (
                      <p
                        key={sIdx}
                        className="flex flex-wrap items-end gap-x-2 gap-y-2 leading-none"
                      >
                        {sentence.tokens.map((token, tIdx) =>
                          token.isPunctuation ? (
                            <span
                              key={tIdx}
                              className={`font-kai ${storyCharSizeClass} text-slate-700 self-end pb-0.5`}
                            >
                              {token.char}
                            </span>
                          ) : (
                            <span
                              key={tIdx}
                              className={`inline-flex flex-col items-center px-0.5 ${
                                token.isTarget ? 'rounded-md bg-orange-50 px-1 py-0.5' : ''
                              }`}
                            >
                              <span
                                className={`text-[12px] font-semibold leading-none mb-1 ${
                                  token.isTarget ? 'text-[#C2410C]' : 'text-slate-500'
                                }`}
                              >
                                {token.pinyin || '\u00A0'}
                              </span>
                              <span
                                className={`font-kai ${storyCharSizeClass} leading-none ${
                                  token.isTarget
                                    ? 'font-bold text-[#C2410C] underline decoration-amber-500 decoration-2 underline-offset-4'
                                    : !recognizedChars.has(token.char)
                                      ? 'text-slate-900 underline decoration-amber-400/80 decoration-dotted underline-offset-4'
                                      : 'text-slate-900'
                                }`}
                              >
                                {token.char}
                              </span>
                            </span>
                          )
                        )}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Large-Print Core New Characters (<= 5 chars, low density) */}
              {plan.entries.length > 0 && (
                <div
                  className={`${
                    !plan.showLiteracyGame ? 'flex-1 flex flex-col' : 'shrink-0'
                  } space-y-2`}
                  data-testid="print-story-pictographs"
                >
                  <div className="flex items-center justify-between text-sm font-bold text-slate-900 shrink-0">
                    <span>
                      {isFirstPage
                        ? orderedUnknown.isReviewFallback
                          ? `本篇重点字温习（共 ${entries.length} 字）`
                          : `本篇核心生字（共 ${entries.length} 字）`
                        : `本篇核心生字（续 · ${plan.entries.length} 字）`}
                    </span>
                    <span className="font-normal text-xs text-slate-500">
                      {isTraceMode
                        ? `${gridStyle === 'mizige' ? '米字格' : '田字格'}大字描红 · 附笔顺`
                        : '看图认字 · 认读为主'}
                    </span>
                  </div>

                  <div
                    className={
                      !plan.showLiteracyGame
                        ? 'flex-1 flex flex-col justify-start gap-2.5'
                        : 'flex flex-col gap-2'
                    }
                  >
                    {plan.entries.map((entry) =>
                      isTraceMode ? (
                        <div
                          key={entry.char}
                          className="avoid-break rounded-2xl border border-amber-200/90 bg-[#FFFDF8] px-3.5 py-2 space-y-1.5"
                          data-testid={`print-picto-card-${entry.char}`}
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="h-[60px] w-[60px] shrink-0 rounded-xl border border-amber-200 bg-white overflow-hidden">
                                <CharPictographVisual
                                  char={entry.guide.char}
                                  radicalId={entry.guide.visual.radicalId}
                                  customImageUrl={entry.pictographUrl}
                                  alt={`${entry.guide.char}形象画`}
                                />
                              </div>
                              <TraceBox
                                gridStyle={gridStyle}
                                char={entry.char}
                                faint={false}
                                size={48}
                              />
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 text-[15px] font-bold text-slate-900 truncate">
                                  <PrintRoleTag badge={entry.roleBadge} />
                                  <span>{entry.guide.meaning.word}</span>
                                  <span className="text-[13px] font-semibold text-[#157A6E]">
                                    {entry.guide.pinyin.pinyin}
                                  </span>
                                </div>
                                <div className="text-[11.5px] text-slate-600 truncate">
                                  {entry.guide.shape.formula}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <TraceBox
                                gridStyle={gridStyle}
                                char={entry.char}
                                faint={true}
                                size={48}
                              />
                              <TraceBox
                                gridStyle={gridStyle}
                                char={entry.char}
                                faint={true}
                                size={48}
                              />
                              <TraceBox gridStyle={gridStyle} size={48} />
                            </div>
                          </div>

                          <StrokeOrderStrip char={entry.char} printMode={true} compact={true} />
                        </div>
                      ) : (
                        <PrintPictographRow
                          key={entry.char}
                          entry={entry}
                          gridStyle={gridStyle}
                          includeTracing={includeTracing}
                        />
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Spacious Parent-Child Bedtime Questions */}
              {plan.showBedtimeChat && (
                <div className="shrink-0">
                  <BedtimeChatFooter
                    parentQuestions={story.parentQuestions}
                    compact={overflowEntryCount > 0}
                  />
                </div>
              )}

              {/* Spacious Multi-Stage Literacy Game */}
              {plan.showLiteracyGame && primaryPageGames.length > 0 && (
                <StoryPrintGameSection
                  storyTitle={story.title}
                  suite={quizSuite}
                  gameIds={primaryPageGames}
                  stageOffset={0}
                  pictographByChar={pictographByChar}
                  overflowEntryCount={overflowEntryCount}
                />
              )}
            </div>

            {/* Clean Page Footer */}
            <div className="mt-2 pt-1.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <span>
                {!isLastPage
                  ? '翻页继续：更多趣味识字闯关题'
                  : `字趣启蒙 · 《${story.title}》`}
              </span>
              <span>
                第 {plan.pageNumber} / {grandTotalPages} 页
              </span>
            </div>
          </section>
        );
      })}

      {/* Extra Dedicated Large-Print A4 Game Worksheet Pages (2 games per spacious page) */}
      {extraGamePages.map((pageGames, extraIdx) => {
        const pageNum = pagePlans.length + extraIdx + 1;
        const stageOffset = primaryPageGames.length + extraIdx * 2;
        const isLastBonus = pageNum === grandTotalPages;
        return (
          <section
            key={`bonus-game-page-${pageNum}`}
            className="print-page rounded-lg border border-slate-300 bg-white p-5 shadow-sm flex flex-col justify-between min-h-[1060px] print:min-h-[274mm]"
            data-testid={`print-sheet-story-bonus-p${pageNum}`}
          >
            <div className="flex-1 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-1.5 shrink-0">
                <span>
                  字趣启蒙 · {issuePrefix}绘本趣味闯关加餐纸 · {themeLabel}
                </span>
                <span>
                  《{story.title}》 · 第 {pageNum}/{grandTotalPages} 页
                </span>
              </div>

              <StoryPrintGameSection
                storyTitle={story.title}
                suite={quizSuite}
                gameIds={pageGames}
                stageOffset={stageOffset}
                pictographByChar={pictographByChar}
                overflowEntryCount={0}
                isBonusPage={true}
              />
            </div>

            <div className="mt-2 pt-1.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <span>
                {!isLastBonus
                  ? '翻页继续：下一组趣味闯关小游戏'
                  : `字趣启蒙 · 《${story.title}》全套闯关完成！`}
              </span>
              <span>
                第 {pageNum} / {grandTotalPages} 页
              </span>
            </div>
          </section>
        );
      })}
    </>
  );
};
