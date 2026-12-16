import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Filter,
  Hand,
  PenTool,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import type {
  WordBuilderCombination,
  WordBuilderFamily,
} from '../types/literacy';
import {
  ALL_WORD_BUILDER_CHARS,
  WORD_BUILDER_FAMILIES,
} from '../data/wordBuilderFamilies';
import { RADICAL_BY_ID } from '../data/radicals80';
import {
  attemptCombine,
  filterWordFamilies,
  getFamilyStats,
  getTrayTilesForFamily,
  pickNextChallengeTarget,
} from '../utils/wordBuilderEngine';
import { prefetchHanziBatch } from '../services/hanziDataClient';
import { HanziSvgGlyph } from './HanziSvgGlyph';
import {
  getRadicalVectorDonorChar,
  RadicalVectorGlyph,
} from './RadicalVectorGlyph';

interface WordBuilderViewProps {
  gridStyle: 'tianzige' | 'mizige';
  builtWordChars: Set<string>;
  recognizedChars: Set<string>;
  tracedChars: Set<string>;
  hideHeader?: boolean;
  onRecordBuiltWord: (char: string) => void;
  onToggleRecognized: (char: string) => void;
  onOpenScreener: () => void;
  onOpenPrintWordBuilder: (familyId: string) => void;
  onSpeakText: (text: string) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
}

type BuilderMode = 'explore' | 'challenge';

export const WordBuilderView: React.FC<WordBuilderViewProps> = ({
  gridStyle,
  builtWordChars,
  recognizedChars,
  tracedChars,
  hideHeader = false,
  onRecordBuiltWord,
  onToggleRecognized,
  onOpenScreener,
  onOpenPrintWordBuilder,
  onSpeakText,
  onPracticeChar,
}) => {
  const [mode, setMode] = useState<BuilderMode>('explore');
  const [search, setSearch] = useState('');
  const [onlyWithUnknown, setOnlyWithUnknown] = useState(false);
  const [activeFamilyId, setActiveFamilyId] = useState<string>(() => {
    const firstWithUnknown = WORD_BUILDER_FAMILIES.find((fam) =>
      fam.combinations.some((combo) => !recognizedChars.has(combo.resultChar))
    );
    return firstWithUnknown?.id ?? WORD_BUILDER_FAMILIES[0].id;
  });

  // Interactive synthesis stage state
  const [selectedRadical, setSelectedRadical] = useState<string | null>(null);
  const [activeCombo, setActiveCombo] = useState<WordBuilderCombination | null>(null);
  const [distractorFeedback, setDistractorFeedback] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Challenge mode state
  const [challengeTarget, setChallengeTarget] = useState<WordBuilderCombination | null>(null);
  const [challengeStars, setChallengeStars] = useState(0);
  const [challengeSolved, setChallengeSolved] = useState(false);
  const [challengeError, setChallengeError] = useState<string | null>(null);

  const filteredFamilies = useMemo(
    () =>
      filterWordFamilies(WORD_BUILDER_FAMILIES, {
        search,
        onlyWithUnknownChars: onlyWithUnknown,
        recognizedChars,
      }),
    [search, onlyWithUnknown, recognizedChars]
  );

  const activeFamily: WordBuilderFamily = useMemo(() => {
    const exact = filteredFamilies.find((f) => f.id === activeFamilyId);
    if (exact) return exact;
    return filteredFamilies[0] ?? WORD_BUILDER_FAMILIES[0];
  }, [filteredFamilies, activeFamilyId]);

  const trayTiles = useMemo(
    () => getTrayTilesForFamily(activeFamily),
    [activeFamily]
  );

  const activeStats = useMemo(
    () => getFamilyStats(activeFamily, builtWordChars, recognizedChars),
    [activeFamily, builtWordChars, recognizedChars]
  );

  const totalBuiltCount = useMemo(
    () => ALL_WORD_BUILDER_CHARS.filter((ch) => builtWordChars.has(ch)).length,
    [builtWordChars]
  );

  const totalUnknownCount = useMemo(
    () => ALL_WORD_BUILDER_CHARS.filter((ch) => !recognizedChars.has(ch)).length,
    [recognizedChars]
  );

  // Prefetch strokes for the active family and radical tiles so SVG synthesis renders with zero flash
  useEffect(() => {
    const charsToLoad = [
      activeFamily.stem,
      ...activeFamily.combinations.map((c) => c.resultChar),
      ...trayTiles.map((t) => getRadicalVectorDonorChar(t.radicalSymbol)),
      ...WORD_BUILDER_FAMILIES.map((f) => f.stem),
    ];
    prefetchHanziBatch(charsToLoad);
  }, [activeFamily, trayTiles]);

  // Reset stage cleanly when switching family or mode
  const resetStageForFamily = (family: WordBuilderFamily, nextMode: BuilderMode) => {
    setSelectedRadical(null);
    setActiveCombo(null);
    setDistractorFeedback(null);
    setChallengeSolved(false);
    setChallengeError(null);

    if (nextMode === 'challenge') {
      const target = pickNextChallengeTarget(family, recognizedChars);
      setChallengeTarget(target);
    } else {
      setChallengeTarget(null);
    }
  };

  const handleSelectFamily = (family: WordBuilderFamily) => {
    setActiveFamilyId(family.id);
    resetStageForFamily(family, mode);
  };

  const handleSwitchMode = (nextMode: BuilderMode) => {
    setMode(nextMode);
    resetStageForFamily(activeFamily, nextMode);
    if (nextMode === 'challenge') {
      const target = pickNextChallengeTarget(activeFamily, recognizedChars);
      if (target) {
        onSpeakText(
          `请找一个${target.radicalMeaning}的偏旁，和${activeFamily.stem}拼出${target.word}的${target.resultChar}`
        );
      }
    }
  };

  const speakCombo = (combo: WordBuilderCombination) => {
    const radName = RADICAL_BY_ID.get(combo.radicalId)?.name ?? combo.radicalSymbol;
    onSpeakText(`${radName}加${activeFamily.stem}，${combo.word}的${combo.resultChar}！`);
  };

  const handleCombineRadical = (radicalSymbol: string) => {
    setSelectedRadical(radicalSymbol);

    if (mode === 'challenge' && challengeTarget) {
      if (radicalSymbol === challengeTarget.radicalSymbol) {
        setActiveCombo(challengeTarget);
        setChallengeSolved(true);
        setChallengeError(null);
        setDistractorFeedback(null);
        setChallengeStars((s) => s + 1);
        onRecordBuiltWord(challengeTarget.resultChar);
        speakCombo(challengeTarget);
      } else {
        const res = attemptCombine(activeFamily, radicalSymbol);
        setChallengeSolved(false);
        if (res.matched) {
          const pickedName = RADICAL_BY_ID.get(res.combination.radicalId)?.name ?? radicalSymbol;
          setChallengeError(
            `${pickedName}和「${activeFamily.stem}」拼出的是「${res.combination.resultChar}（${res.combination.word}）」哦！我们要找「${challengeTarget.radicalMeaning}」的偏旁～`
          );
          onSpeakText(`再想想哦，我们要找${challengeTarget.radicalMeaning}的偏旁`);
        } else {
          setChallengeError(res.hint);
          onSpeakText('换个偏旁试试看');
        }
      }
      return;
    }

    // Explore mode
    const result = attemptCombine(activeFamily, radicalSymbol);
    if (result.matched) {
      setActiveCombo(result.combination);
      setDistractorFeedback(null);
      onRecordBuiltWord(result.combination.resultChar);
      speakCombo(result.combination);
    } else {
      setActiveCombo(null);
      setDistractorFeedback(result.hint);
      onSpeakText(`换个偏旁和${activeFamily.stem}试试吧`);
    }
  };

  const handleNextChallenge = () => {
    const nextTarget = pickNextChallengeTarget(
      activeFamily,
      recognizedChars,
      challengeTarget?.resultChar
    );
    setChallengeTarget(nextTarget);
    setSelectedRadical(null);
    setActiveCombo(null);
    setChallengeSolved(false);
    setChallengeError(null);
    if (nextTarget) {
      onSpeakText(
        `请找一个${nextTarget.radicalMeaning}的偏旁，和${activeFamily.stem}拼出${nextTarget.word}的${nextTarget.resultChar}`
      );
    }
  };

  const handleDropOnStage = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const radicalSymbol = e.dataTransfer.getData('text/plain');
    if (radicalSymbol) {
      handleCombineRadical(radicalSymbol);
    }
  };

  const maskTargetInWord = (word: string, targetChar: string): string => {
    return word.split(targetChar).join('（？）');
  };

  return (
    <div className="space-y-6">
      {/* Editorial Section Header (or compact stats strip when embedded in WorkshopHubView) */}
      {hideHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 tabular-nums">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              已拼出 <strong className="text-teal-800">{totalBuiltCount}</strong> /{' '}
              {ALL_WORD_BUILDER_CHARS.length} 字
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              待学生字 <strong className="text-orange-700">{totalUnknownCount}</strong> 字
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenScreener}
              className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 transition-colors cursor-pointer"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>筛查已认字 ({recognizedChars.size})</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPrintWordBuilder(activeFamily.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5E55] transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>打印拼字游戏资料</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              偏旁拼字乐 · 汉字魔方
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              选一个母字，给它换上不同偏旁！动手拼一拼，体会「偏旁表意、母字表音」的造字规律
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 tabular-nums">
            <span>
              已拼出 <strong className="text-teal-800">{totalBuiltCount}</strong> /{' '}
              {ALL_WORD_BUILDER_CHARS.length} 字
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              待学生字 <strong className="text-orange-700">{totalUnknownCount}</strong> 字
            </span>
            <button
              type="button"
              onClick={onOpenScreener}
              className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 transition-colors cursor-pointer"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>筛查已认字 ({recognizedChars.size})</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPrintWordBuilder(activeFamily.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5E55] transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>打印拼字游戏资料</span>
            </button>
          </div>
        </div>
      )}

      {/* Mode Switcher & Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-lg bg-slate-100 p-1 self-start">
          <button
            type="button"
            onClick={() => handleSwitchMode('explore')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'explore'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>自由拼拼看</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('challenge')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'challenge'
                ? 'bg-white text-orange-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>听义选偏旁挑战</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="搜索母字家族或合体字"
              placeholder="搜母字或合体字（如：青、泡）…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyWithUnknown}
              onChange={(e) => setOnlyWithUnknown(e.target.checked)}
              className="rounded border-slate-300 text-orange-600 focus:ring-orange-600"
            />
            <span>只看含不认识生字的家族</span>
          </label>
        </div>
      </div>

      {/* 18-Family Selector Strip */}
      {filteredFamilies.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <p className="text-base font-semibold text-slate-800">
            当前筛选下所有母字家族里的字孩子都认识啦！
          </p>
          <p className="text-xs text-slate-500">
            可以取消勾选「只看含不认识生字的家族」，自由复习 18 组母字拼字魔方。
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>选择母字家族（共 {filteredFamilies.length} 组）</span>
              <span>橙色圆点表示该家族还有待学生字</span>
            </div>
            <div
              className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-2"
              role="tablist"
              aria-label="母字家族列表"
            >
              {filteredFamilies.map((fam) => {
                const stats = getFamilyStats(fam, builtWordChars, recognizedChars);
                const isActive = fam.id === activeFamily.id;
                const allBuilt = stats.builtCount === stats.total;
                return (
                  <button
                    key={fam.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`${fam.title}，已拼出 ${stats.builtCount} / ${stats.total} 字`}
                    onClick={() => handleSelectFamily(fam)}
                    className={`relative flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 transition-all cursor-pointer ${
                      isActive
                        ? 'border-[#157A6E] bg-teal-50/70 ring-2 ring-[#157A6E]/20'
                        : 'border-slate-200 bg-white hover:border-teal-400 hover:bg-slate-50/60'
                    }`}
                  >
                    {stats.unknownCount > 0 && (
                      <span
                        title={`含 ${stats.unknownCount} 个不认识生字`}
                        className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-orange-500"
                      />
                    )}
                    <span className="font-kai text-2xl font-bold text-slate-900 leading-none">
                      {fam.stem}
                    </span>
                    <span className="mt-1 text-[11px] font-medium text-slate-500 tabular-nums">
                      {allBuilt ? (
                        <span className="text-emerald-700 font-semibold">全拼出</span>
                      ) : (
                        `${stats.builtCount}/${stats.total}`
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Interactive Workbench: Left Radical Tray + Right Magic Combination Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: Radical Tiles Tray */}
            <section className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">偏旁积木池</h2>
                  <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1">
                    <Hand className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                    <span>点击或拖动积木，和「{activeFamily.stem}」拼出新字</span>
                  </p>
                </div>
              </div>

              <div
                className="grid grid-cols-2 gap-2.5"
                data-testid="wordbuilder-radical-tray"
              >
                {trayTiles.map((tile) => {
                  const matchedCombo = activeFamily.combinations.find(
                    (c) => c.radicalSymbol === tile.radicalSymbol
                  );
                  const isCollected =
                    matchedCombo != null && builtWordChars.has(matchedCombo.resultChar);
                  const isSelected = selectedRadical === tile.radicalSymbol;

                  return (
                    <button
                      key={tile.radicalSymbol}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', tile.radicalSymbol);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => handleCombineRadical(tile.radicalSymbol)}
                      aria-label={`偏旁 ${tile.radicalSymbol}，${tile.radicalMeaning}，点击拼字`}
                      className={`group relative flex flex-col items-center justify-center rounded-xl border-2 px-3 py-3.5 text-center transition-all cursor-grab active:cursor-grabbing ${
                        isSelected
                          ? 'border-[#C62828] bg-red-50/70 shadow-xs'
                          : isCollected && mode === 'explore'
                            ? 'border-emerald-200 bg-emerald-50/40 hover:border-[#C62828]'
                            : 'border-slate-200 bg-[#FFFBF2] hover:border-[#C62828] hover:bg-orange-50/40'
                      }`}
                    >
                      {isCollected && mode === 'explore' && (
                        <Check
                          aria-hidden="true"
                          className="absolute top-1.5 right-1.5 h-3.5 w-3.5 text-emerald-600"
                        />
                      )}
                      <RadicalVectorGlyph
                        symbol={tile.radicalSymbol}
                        size={44}
                        className="group-hover:scale-105 transition-transform"
                      />
                      <span className="mt-1 text-[11px] font-medium text-slate-600 leading-tight">
                        {tile.radicalMeaning}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Family Rhyme Card */}
              <div className="rounded-xl border border-amber-200 bg-[#FFFBF2] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-900">
                    {activeFamily.title} · 字族顺口溜
                  </span>
                  <button
                    type="button"
                    onClick={() => onSpeakText(activeFamily.familyRhyme)}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-50 cursor-pointer"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>朗读顺口溜</span>
                  </button>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-800 font-medium">
                  {activeFamily.familyRhyme}
                </p>
              </div>
            </section>

            {/* Right Column: Combination Stage + Result Card + Family Collection */}
            <section className="lg:col-span-8 space-y-4">
              {/* Challenge Prompt Banner (only in Challenge mode) */}
              {mode === 'challenge' && challengeTarget && (
                <div className="rounded-2xl border-2 border-orange-300 bg-orange-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-orange-800">
                      <Star className="h-4 w-4 fill-orange-500 text-orange-500" />
                      <span>听义选偏旁挑战 · 已集 {challengeStars} 颗星</span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-slate-900">
                      请找一个「<span className="text-[#C62828]">{challengeTarget.radicalMeaning}</span>」的偏旁，和「
                      {activeFamily.stem}」拼出「
                      <span className="text-teal-800">
                        {challengeSolved
                          ? challengeTarget.word
                          : maskTargetInWord(challengeTarget.word, challengeTarget.resultChar)}
                      </span>
                      」的字！
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSpeakText(
                          `请找一个${challengeTarget.radicalMeaning}的偏旁，和${activeFamily.stem}拼出${challengeTarget.word}的${challengeTarget.resultChar}`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-xs font-semibold text-orange-900 hover:bg-orange-100 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>再听一遍</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextChallenge}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#157A6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{challengeSolved ? '下一题' : '换一题'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Combination Stage Card */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDropOnStage}
                className={`rounded-2xl border-2 bg-white p-5 sm:p-6 transition-colors ${
                  isDragOver
                    ? 'border-[#157A6E] bg-teal-50/30'
                    : 'border-slate-200'
                }`}
              >
                {/* Equation Row: [Radical Slot] + [Stem Card] = [Synthesized Dual-Color Result] */}
                <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 py-2">
                  {/* Left: Radical Drop Slot */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={`flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-2xl border-2 border-dashed transition-all ${
                        selectedRadical
                          ? activeCombo
                            ? 'border-[#C62828] bg-red-50/60'
                            : 'border-amber-400 bg-amber-50'
                          : isDragOver
                            ? 'border-[#157A6E] bg-teal-50'
                            : 'border-slate-300 bg-slate-50/80'
                      }`}
                    >
                      {selectedRadical ? (
                        <RadicalVectorGlyph symbol={selectedRadical} size={74} />
                      ) : (
                        <span className="text-xs font-medium text-slate-400 text-center px-2">
                          拖入或点选偏旁
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      偏旁（表意义）
                    </span>
                  </div>

                  <Plus className="h-6 w-6 text-slate-400 shrink-0" aria-hidden="true" />

                  {/* Center: Mother Stem Card */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-2xl border-2 border-teal-700/30 bg-[#FFFBF2]">
                      <HanziSvgGlyph
                        char={activeFamily.stem}
                        size={84}
                        mode="solid"
                        dualColor={false}
                        gridStyle="none"
                      />
                    </div>
                    <span className="text-xs font-semibold text-teal-900">
                      母字 {activeFamily.stem} ({activeFamily.stemPinyin})
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className="text-2xl font-bold text-slate-400 shrink-0"
                  >
                    =
                  </span>

                  {/* Right: Result Dual-Color Character */}
                  <div className="flex flex-col items-center gap-1.5">
                    {activeCombo ? (
                      <div
                        data-testid="wordbuilder-result-glyph"
                        className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-2xl border-2 border-orange-400 bg-[#FFFBF2] shadow-xs"
                      >
                        <HanziSvgGlyph
                          char={activeCombo.resultChar}
                          size={96}
                          mode="solid"
                          dualColor={true}
                          gridStyle={gridStyle}
                          borderColor="#EA580C"
                        />
                      </div>
                    ) : (
                      <div className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50">
                        <span className="text-3xl font-bold text-slate-300">？</span>
                      </div>
                    )}
                    <span className="text-xs font-semibold text-orange-700">
                      {activeCombo ? `${activeCombo.pinyin} · ${activeCombo.word}` : '合成新字'}
                    </span>
                  </div>
                </div>

                {/* Synthesis Feedback Area */}
                <div className="mt-5 pt-4 border-t border-slate-100">
                  {activeCombo ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-lg font-extrabold text-[#C62828]">
                            {activeCombo.formula}
                          </span>
                          <span className="text-sm font-bold text-sky-700">
                            词：{activeCombo.word}
                          </span>
                          {challengeSolved && mode === 'challenge' && (
                            <span className="text-xs font-bold text-emerald-700">
                              ★ 拼对啦！
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {activeCombo.mnemonic}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakCombo(activeCombo)}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>朗读</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onPracticeChar(activeCombo.resultChar, activeCombo.radicalId)
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#157A6E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
                        >
                          <PenTool className="h-3.5 w-3.5" />
                          <span>练笔顺/描红</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleRecognized(activeCombo.resultChar)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            recognizedChars.has(activeCombo.resultChar)
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-800'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {recognizedChars.has(activeCombo.resultChar) ? '已认识' : '标为已认识'}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : distractorFeedback || challengeError ? (
                    <div
                      role="status"
                      className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm font-medium text-amber-900"
                    >
                      {challengeError ?? distractorFeedback}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-slate-500">
                      <span>
                        母字「{activeFamily.stem}」含义：{activeFamily.stemMeaning}
                      </span>
                      <span className="text-teal-800 font-medium">
                        请点选或拖动左边的偏旁积木试试看
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Family Collection Showcase */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 tabular-nums">
                    {activeFamily.title}收集栏（已拼出 {activeStats.builtCount}/{activeStats.total} ·{' '}
                    <span className="text-emerald-700">
                      已认识 {activeStats.total - activeStats.unknownCount} 字
                    </span>{' '}
                    ·{' '}
                    <span className="text-[#C2410C]">未认识 {activeStats.unknownCount} 字</span>）
                  </h3>
                  <span className="text-xs text-slate-500">
                    点击已收集的字可重新查看拆解或去描红
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {activeFamily.combinations.map((combo) => {
                    const isBuilt = builtWordChars.has(combo.resultChar);
                    const isKnown = recognizedChars.has(combo.resultChar);
                    const isTraced = tracedChars.has(combo.resultChar);
                    const isCurrent = activeCombo?.resultChar === combo.resultChar;

                    if (!isBuilt && mode === 'challenge') {
                      return (
                        <div
                          key={combo.resultChar}
                          className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-3 px-2 text-center"
                        >
                          <span className="text-lg font-bold text-slate-300">？</span>
                          <span className="mt-1 text-[11px] text-slate-400">待挑战解锁</span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={combo.resultChar}
                        type="button"
                        onClick={() => {
                          if (mode === 'explore') {
                            setSelectedRadical(combo.radicalSymbol);
                            setActiveCombo(combo);
                            setDistractorFeedback(null);
                            onRecordBuiltWord(combo.resultChar);
                            speakCombo(combo);
                          } else {
                            setActiveCombo(combo);
                            speakCombo(combo);
                          }
                        }}
                        className={`flex flex-col items-center justify-center rounded-xl border p-2.5 transition-all cursor-pointer ${
                          isCurrent
                            ? 'border-orange-400 bg-orange-50/50 ring-1 ring-orange-300'
                            : isBuilt
                              ? isKnown
                                ? 'border-emerald-200 bg-emerald-50/40 hover:border-teal-400'
                                : 'border-amber-200 bg-[#FFFBF2] hover:border-teal-400'
                              : isKnown
                                ? 'border-dashed border-emerald-300 bg-emerald-50/25 hover:border-emerald-400'
                                : 'border-dashed border-amber-300/80 bg-amber-50/20 hover:border-orange-300'
                        }`}
                      >
                        {isBuilt ? (
                          <>
                            <span className="text-[11px] font-bold text-orange-700 leading-none mb-1">
                              {combo.pinyin}
                            </span>
                            <HanziSvgGlyph
                              char={combo.resultChar}
                              size={46}
                              mode="solid"
                              dualColor={true}
                              gridStyle="none"
                            />
                            <span className="mt-1 text-xs font-semibold text-slate-800">
                              {combo.word}
                            </span>
                            <span
                              className={`mt-0.5 text-[10px] font-semibold ${
                                isKnown || isTraced ? 'text-emerald-700' : 'text-[#C2410C]'
                              }`}
                            >
                              {isTraced ? '✓ 已描红' : isKnown ? '✓ 已认识' : '还没认识'}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-xs font-semibold text-slate-500">
                              {combo.radicalSymbol} + {activeFamily.stem}
                            </span>
                            <span className="my-2 text-xl font-bold text-slate-300">？</span>
                            <span
                              className={`text-[10px] font-semibold ${
                                isKnown ? 'text-emerald-700' : 'text-[#C2410C]'
                              }`}
                            >
                              {isKnown ? '✓ 已认识 · 点击拼出' : '未认识 · 点击试试'}
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
