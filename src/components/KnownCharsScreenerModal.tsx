import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Gauge,
  Grid2x2,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { CharMemoryRecord, DailyTheme } from '../types/literacy';
import { DAILY_800_CHARACTERS, DAILY_800_GROUPS } from '../data/characters300';
import { extractKnownCharsFromText } from '../utils/literacyEngine';
import { HanziSvgGlyph } from './HanziSvgGlyph';

interface KnownCharsScreenerModalProps {
  isOpen: boolean;
  recognizedChars: Set<string>;
  charMemory?: Record<string, CharMemoryRecord>;
  onToggleRecognized: (char: string) => void;
  onBatchRecognize: (chars: string[], recognized: boolean) => void;
  onClearAllRecognized: () => void;
  onSpeakText: (text: string) => void;
  onClose: () => void;
  onSwitchToPhotoRecognize?: () => void;
  onFinishFocusUnknown?: () => void;
}

/**
 * Picks 10 representative characters from each of the 8 groups (80 chars total)
 * matching the curriculum's "每组随机挑 10 字，共测 80 字，认对数 × 10 估算掌握度" method.
 */
function buildQuickSample80(seed: number) {
  const result = [];
  for (let g = 0; g < 8; g++) {
    const start = g * 100;
    const offset = (seed * 7 + g * 3) % 10;
    for (let k = 0; k < 10; k++) {
      const idx = start + k * 10 + ((offset + k) % 10);
      const item = DAILY_800_CHARACTERS[idx];
      if (item) result.push(item);
    }
  }
  return result;
}

export const KnownCharsScreenerModal: React.FC<KnownCharsScreenerModalProps> = ({
  isOpen,
  recognizedChars,
  charMemory,
  onToggleRecognized,
  onBatchRecognize,
  onClearAllRecognized,
  onSpeakText,
  onClose,
  onSwitchToPhotoRecognize,
  onFinishFocusUnknown,
}) => {
  const [mode, setMode] = useState<'grid' | 'flashcard'>('grid');
  const [theme, setTheme] = useState<DailyTheme | 'all'>('all');
  const [quickSampleMode, setQuickSampleMode] = useState(false);
  const [sampleSeed, setSampleSeed] = useState(0);
  const [sampleResults, setSampleResults] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const validDailySet = useMemo(
    () => new Set(DAILY_800_CHARACTERS.map((c) => c.char)),
    []
  );

  const extractedFromPaste = useMemo(
    () => extractKnownCharsFromText(pasteText, validDailySet),
    [pasteText, validDailySet]
  );

  const filteredChars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DAILY_800_CHARACTERS.filter((item) => {
      if (theme !== 'all' && item.theme !== theme) return false;
      if (q) {
        const hay = `${item.char} ${item.pinyin} ${item.word} ${item.radicalSymbol}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [theme, search]);

  const quickSampleDeck = useMemo(() => buildQuickSample80(sampleSeed), [sampleSeed]);

  const recognizedInDailyCount = useMemo(
    () => DAILY_800_CHARACTERS.filter((c) => recognizedChars.has(c.char)).length,
    [recognizedChars]
  );
  const appLearnedInDailyCount = useMemo(() => {
    const mem = charMemory ?? {};
    return DAILY_800_CHARACTERS.filter((c) => {
      const rec = mem[c.char];
      return Boolean(rec && rec.source !== 'manual' && recognizedChars.has(c.char));
    }).length;
  }, [recognizedChars, charMemory]);
  const screenedInDailyCount = Math.max(0, recognizedInDailyCount - appLearnedInDailyCount);
  const unknownInDailyCount = DAILY_800_CHARACTERS.length - recognizedInDailyCount;

  // Flashcard deck respects quick 80-char sample or selected theme group
  const flashcardDeck = quickSampleMode ? quickSampleDeck : filteredChars;
  const safeCardIdx =
    flashcardDeck.length === 0 ? 0 : Math.min(cardIndex, flashcardDeck.length - 1);
  const currentCard = flashcardDeck[safeCardIdx];

  const sampleTestedCount = Object.keys(sampleResults).length;
  const sampleKnownCount = Object.values(sampleResults).filter(Boolean).length;
  const estimatedMastery =
    sampleTestedCount > 0
      ? Math.round((sampleKnownCount / sampleTestedCount) * 800)
      : sampleKnownCount * 10;

  if (!isOpen) return null;

  const handleApplyPaste = () => {
    if (extractedFromPaste.length === 0) return;
    onBatchRecognize(extractedFromPaste, true);
    setPasteFeedback(
      `已将「${extractedFromPaste.slice(0, 10).join('')}」等 ${extractedFromPaste.length} 字标为已认识`
    );
    setPasteText('');
  };

  const handleFlashcardChoice = (known: boolean) => {
    if (!currentCard) return;
    onBatchRecognize([currentCard.char], known);
    if (quickSampleMode) {
      setSampleResults((prev) => ({ ...prev, [currentCard.char]: known }));
    }
    setShowHint(false);
    if (safeCardIdx < flashcardDeck.length - 1) {
      setCardIndex(safeCardIdx + 1);
    } else {
      setCardIndex(0);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="快速筛查孩子已认识的字"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              快速筛查已认识的字（800 高频字 · 免艾宾浩斯复习）
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
              此处勾选为「筛查已认（原有熟字）」，不会进入艾宾浩斯到期复习（当前：筛查已认{' '}
              <strong className="text-emerald-700">{screenedInDailyCount}</strong> 字 · 站内新学{' '}
              <strong className="text-teal-700">{appLearnedInDailyCount}</strong> 字 · 剩余待学{' '}
              <strong className="text-orange-700">{unknownInDailyCount}</strong> 字）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭筛查弹窗"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs & Live Tally */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => setMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'grid'
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                <span>点选与批量导入 (800字)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('flashcard');
                  setCardIndex(0);
                  setShowHint(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'flashcard'
                    ? 'bg-white text-orange-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>闪卡速测 / 80字摸底</span>
              </button>
            </div>
            {onSwitchToPhotoRecognize && (
              <button
                type="button"
                onClick={onSwitchToPhotoRecognize}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>拍照识图录入</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-600 tabular-nums">
            <span>
              已认识 <strong className="text-emerald-700">{recognizedInDailyCount}</strong> 字
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              还不认识（待学） <strong className="text-orange-700">{unknownInDailyCount}</strong> 字
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {mode === 'grid' ? (
            <>
              {/* Batch Paste Bar */}
              <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-3.5 space-y-2">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    value={pasteText}
                    onChange={(e) => {
                      setPasteText(e.target.value);
                      setPasteFeedback(null);
                    }}
                    aria-label="输入或粘贴孩子已认识的汉字"
                    placeholder="直接输入或粘贴孩子已认识的字（如：一二三人口手大小山水江河问）…"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={extractedFromPaste.length === 0}
                    onClick={handleApplyPaste}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F5E55] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {extractedFromPaste.length > 0
                        ? `一键标为已认识 (${extractedFromPaste.length}字)`
                        : '一键标为已认识'}
                    </span>
                  </button>
                </div>
                {pasteFeedback && (
                  <p className="text-xs font-medium text-teal-800">{pasteFeedback}</p>
                )}
              </div>

              {/* Filter & Batch Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1 max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="在筛查墙中搜索汉字"
                    placeholder="搜汉字、拼音或偏旁…"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      onBatchRecognize(
                        filteredChars.map((c) => c.char),
                        true
                      )
                    }
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    当前全标已认识 ({filteredChars.length})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onBatchRecognize(
                        filteredChars.map((c) => c.char),
                        false
                      )
                    }
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    当前标为不认识
                  </button>
                  {recognizedChars.size > 0 && !confirmClear && (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>清空已认</span>
                    </button>
                  )}
                  {confirmClear && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-red-700 font-medium">
                      <span>确认清空？</span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllRecognized();
                          setConfirmClear(false);
                        }}
                        className="rounded bg-red-600 px-2 py-1 text-white hover:bg-red-700 cursor-pointer"
                      >
                        确定
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        取消
                      </button>
                    </span>
                  )}
                </div>
              </div>

              {/* 8 Group Filter Strip */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTheme('all')}
                  className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                    theme === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  全部 (800)
                </button>
                {DAILY_800_GROUPS.map((g) => (
                  <button
                    key={g.index}
                    type="button"
                    onClick={() => setTheme(g.theme)}
                    className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                      theme === g.theme
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    第{g.index}组·{g.theme}
                  </button>
                ))}
              </div>

              {/* Tappable 800-Character Screening Wall */}
              <div
                className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2"
                data-testid="screener-char-grid"
              >
                {filteredChars.map((item) => {
                  const isKnown = recognizedChars.has(item.char);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onToggleRecognized(item.char)}
                      aria-pressed={isKnown}
                      aria-label={`${item.char}（${item.word}），当前${isKnown ? '已认识' : '不认识待学'}，点击切换`}
                      className={`relative flex flex-col items-center justify-center rounded-xl border py-2 px-1 transition-all cursor-pointer ${
                        isKnown
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-[#FFFBF2] text-slate-900 hover:border-orange-400'
                      }`}
                    >
                      <span
                        className={`font-kai text-2xl font-bold leading-none ${
                          isKnown ? 'text-emerald-800/70' : 'text-slate-900'
                        }`}
                      >
                        {item.char}
                      </span>
                      <span
                        className={`mt-1 text-[10px] font-medium leading-none ${
                          isKnown ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {isKnown ? '已认识' : '待学'}
                      </span>
                      {isKnown && (
                        <Check className="absolute top-1 right-1 h-3 w-3 text-emerald-600" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            /* Flashcard Quick Quiz & 80-Char Sampling Mode */
            <div className="flex flex-col items-center py-3 space-y-4">
              {/* Quick 80-Char Sample Banner */}
              <div className="w-full flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-amber-900">
                  <Gauge className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>
                    <strong>80 字快速摸底法：</strong>每组抽 10 字共测 80 字，认对字数 × 10 即可估算 800 字掌握度
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!quickSampleMode) {
                        setQuickSampleMode(true);
                        setCardIndex(0);
                        setShowHint(false);
                        setSampleResults({});
                      } else {
                        setQuickSampleMode(false);
                        setCardIndex(0);
                        setShowHint(false);
                      }
                    }}
                    className={`rounded-lg px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                      quickSampleMode
                        ? 'bg-amber-700 text-white hover:bg-amber-800'
                        : 'border border-amber-300 bg-white text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    {quickSampleMode ? '正在 80 字抽测中（点此退出）' : '开启 80 字快速摸底'}
                  </button>
                  {quickSampleMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setSampleSeed((n) => n + 1);
                        setSampleResults({});
                        setCardIndex(0);
                        setShowHint(false);
                      }}
                      className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      换一批 80 字
                    </button>
                  )}
                </div>
              </div>

              {quickSampleMode ? (
                <div className="text-xs text-slate-600 tabular-nums">
                  本轮已抽测 <strong className="text-slate-900">{sampleTestedCount} / 80</strong> 字 ·
                  认对 <strong className="text-emerald-700">{sampleKnownCount}</strong> 字 ·
                  预估 800 字掌握量约 <strong className="text-orange-700">{estimatedMastery}</strong> 字
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('all');
                      setCardIndex(0);
                      setShowHint(false);
                    }}
                    className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                      theme === 'all'
                        ? 'bg-orange-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    全部 800 字
                  </button>
                  {DAILY_800_GROUPS.map((g) => (
                    <button
                      key={g.index}
                      type="button"
                      onClick={() => {
                        setTheme(g.theme);
                        setCardIndex(0);
                        setShowHint(false);
                      }}
                      className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                        theme === g.theme
                          ? 'bg-orange-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      第{g.index}组·{g.theme}
                    </button>
                  ))}
                </div>
              )}

              {currentCard ? (
                <>
                  <div className="text-xs text-slate-500 tabular-nums">
                    第 {safeCardIdx + 1} / {flashcardDeck.length} 张 · 第 {currentCard.groupIndex ?? 1} 组（{currentCard.theme}） · 当前状态：
                    <strong
                      className={
                        recognizedChars.has(currentCard.char)
                          ? 'text-emerald-700'
                          : 'text-orange-700'
                      }
                    >
                      {recognizedChars.has(currentCard.char) ? '已认识' : '不认识（待学）'}
                    </strong>
                  </div>

                  <div className="flex flex-col items-center justify-center w-full max-w-sm rounded-2xl border-2 border-orange-200 bg-[#FFFBF2] px-6 py-8 text-center">
                    <span className="sr-only">当前闪卡汉字：{currentCard.char}</span>
                    <HanziSvgGlyph
                      char={currentCard.char}
                      size={128}
                      mode="solid"
                      dualColor={false}
                      gridStyle="none"
                    />

                    {showHint ? (
                      <div className="mt-4 space-y-1">
                        <p className="text-base font-bold text-orange-700">
                          {currentCard.pinyin} · 词：{currentCard.word}
                        </p>
                        <p className="text-xs text-slate-600">{currentCard.formula}</p>
                      </div>
                    ) : (
                      <p className="mt-4 text-xs text-slate-400">
                        让孩子大声读出这个字（不看拼音更准确）
                      </p>
                    )}

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowHint((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {showHint ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>{showHint ? '隐藏拼音提示' : '看拼音组词'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSpeakText(`${currentCard.char}，${currentCard.word}`)}
                        className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>听读音</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-sm">
                    <button
                      type="button"
                      onClick={() => handleFlashcardChoice(false)}
                      className="flex-1 rounded-xl border-2 border-orange-500 bg-orange-50 px-4 py-3 text-sm font-bold text-orange-800 hover:bg-orange-100 transition-colors cursor-pointer"
                    >
                      还不认识（留着学）
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFlashcardChoice(true)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>认识（跳过）</span>
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500 py-8">当前筛选下暂无卡片</p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <p className="text-xs text-slate-600 tabular-nums">
            已自动保存在本机 · 下次打开继续只学剩余 <strong>{unknownInDailyCount}</strong> 个不认识的字
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              返回
            </button>
            <button
              type="button"
              onClick={() => {
                onFinishFocusUnknown?.();
                onClose();
              }}
              className="rounded-lg bg-[#157A6E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F5E55] transition-colors cursor-pointer"
            >
              完成筛查，只学不认识的字 ({unknownInDailyCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
