import React, { useCallback, useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { CharacterItem, RadicalItem } from '../types/literacy';
import { getCharacterMethodProfile } from '../utils/characterMethodEngine';
import { fetchHanziDataSingle } from '../services/hanziDataClient';
import { speakChinese } from '../services/speechService';

interface StrokePracticeSandboxProps {
  char: string;
  charInfo?: CharacterItem;
  radicalInfo?: RadicalItem;
  gridStyle: 'tianzige' | 'mizige';
  speechRate: number;
  isTraced: boolean;
  isRecognized?: boolean;
  onMarkTraced: (char: string) => void;
  onMarkKnownAndNext?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  queueLabel?: string;
}

export const StrokePracticeSandbox: React.FC<StrokePracticeSandboxProps> = ({
  char,
  charInfo,
  radicalInfo,
  gridStyle,
  speechRate,
  isTraced,
  isRecognized = false,
  onMarkTraced,
  onMarkKnownAndNext,
  onPrev,
  onNext,
  queueLabel,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  const [mode, setMode] = useState<'animate' | 'quiz'>('animate');
  const [speed, setSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');
  const [showOutline, setShowOutline] = useState(true);
  const [highlightRadical, setHighlightRadical] = useState(true);
  const [totalStrokes, setTotalStrokes] = useState<number>(0);
  const [currentStroke, setCurrentStroke] = useState<number>(0);
  const [animState, setAnimState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizMistakes, setQuizMistakes] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('点击“播放笔顺”看每一笔的规范写法');

  const speedMultiplier = speed === 'slow' ? 0.55 : speed === 'fast' ? 1.65 : 1.0;
  const methodProfile = getCharacterMethodProfile(char, charInfo);

  const startQuizMode = useCallback(
    (writer: HanziWriter) => {
      setQuizCompleted(false);
      setQuizMistakes(0);
      setCurrentStroke(0);
      setStatusMessage('请用鼠标或手指按规范笔顺在田字格内一笔一画描红！');
      writer.quiz({
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        onCorrectStroke: (strokeData) => {
          const nextNum = strokeData.strokeNum + 1;
          setCurrentStroke(nextNum);
          setStatusMessage(
            strokeData.strokesRemaining > 0
              ? `写得真棒！已完成第 ${nextNum} 笔，还剩 ${strokeData.strokesRemaining} 笔`
              : '太棒啦！全部笔画描红完成！'
          );
        },
        onMistake: (strokeData) => {
          setQuizMistakes(strokeData.totalMistakes);
          setStatusMessage('笔画方向或位置有点偏，再试一次（连续两次会闪烁提示哦）');
        },
        onComplete: () => {
          setQuizCompleted(true);
          setStatusMessage('恭喜通关！这一字已经收入“已描红掌握”啦！');
          onMarkTraced(char);
          speakChinese(`太棒了！${char}`, speechRate);
        },
      });
    },
    [char, onMarkTraced, speechRate]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = '';
    setLoadError(null);
    setQuizCompleted(false);
    setCurrentStroke(0);
    setAnimState('idle');

    let cancelled = false;

    fetchHanziDataSingle(char).then((data) => {
      if (cancelled || !containerRef.current) return;
      if (!data) {
        setLoadError(`暂未收录「${char}」的矢量笔顺数据`);
        return;
      }

      setTotalStrokes(data.strokes.length);

      const writer = HanziWriter.create(containerRef.current, char, {
        width: 300,
        height: 300,
        padding: 18,
        showOutline,
        showCharacter: mode === 'animate',
        strokeColor: '#1E293B',
        radicalColor: highlightRadical ? '#C62828' : '#1E293B',
        outlineColor: '#CBD5E1',
        highlightColor: '#0F766E',
        drawingColor: '#157A6E',
        drawingWidth: 16,
        strokeAnimationSpeed: speedMultiplier,
        delayBetweenStrokes: speed === 'slow' ? 550 : speed === 'fast' ? 180 : 340,
        charDataLoader: () => Promise.resolve(data as never),
      });

      writerRef.current = writer;

      if (mode === 'quiz') {
        startQuizMode(writer);
      } else {
        setStatusMessage(`共 ${data.strokes.length} 画，点击“播放笔顺”演示或切换到“互动描红”`);
      }
    });

    return () => {
      cancelled = true;
      writerRef.current = null;
    };
  }, [char, mode, showOutline, highlightRadical, speedMultiplier, speed, startQuizMode]);

  const handleAnimate = () => {
    const writer = writerRef.current;
    if (!writer) return;
    setMode('animate');
    setAnimState('playing');
    setCurrentStroke(0);
    setStatusMessage('正在按小学规范笔顺逐笔演示…');
    writer.animateCharacter({
      onComplete: () => {
        setAnimState('idle');
        setCurrentStroke(totalStrokes);
        setStatusMessage(`演示完成！共 ${totalStrokes} 画，点击“手写互动描红”自己写一遍吧！`);
      },
    });
  };

  const handleStepNext = () => {
    const writer = writerRef.current;
    if (!writer || totalStrokes === 0) return;
    const nextIdx = currentStroke >= totalStrokes ? 0 : currentStroke;
    if (nextIdx === 0) {
      writer.hideCharacter();
    }
    setAnimState('playing');
    writer.animateStroke(nextIdx, {
      onComplete: () => {
        setAnimState('idle');
        setCurrentStroke(nextIdx + 1);
        setStatusMessage(`单步演示：第 ${nextIdx + 1} / ${totalStrokes} 笔`);
      },
    });
  };

  const handlePauseToggle = () => {
    const writer = writerRef.current;
    if (!writer || animState === 'idle') return;
    if (animState === 'playing') {
      writer.pauseAnimation();
      setAnimState('paused');
      setStatusMessage('已暂停演示，点击“继续”接着播放');
    } else {
      writer.resumeAnimation();
      setAnimState('playing');
      setStatusMessage('继续按小学规范笔顺演示…');
    }
  };

  const handleReset = () => {
    const writer = writerRef.current;
    if (!writer) return;
    if (mode === 'quiz') {
      startQuizMode(writer);
    } else {
      writer.showCharacter();
      setCurrentStroke(0);
      setAnimState('idle');
      setStatusMessage(`已重置「${char}」，共 ${totalStrokes} 画`);
    }
  };

  const handleSpeak = () => {
    if (charInfo) {
      speakChinese(`${charInfo.char}，${charInfo.word}。${charInfo.mnemonic}`, speechRate);
    } else if (radicalInfo) {
      speakChinese(`${radicalInfo.name}，${radicalInfo.meaningTag}。${radicalInfo.story}`, speechRate);
    } else {
      speakChinese(char, speechRate);
    }
  };

  return (
    <section
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
      aria-label="互动笔顺动画与描红练字台"
    >
      {/* Top Character Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            练字台：<span className="font-kai text-[#C62828]">{char}</span>
          </h2>
          {charInfo && (
            <span className="text-sm font-medium text-slate-500">
              {charInfo.pinyin} · 词：{charInfo.word}
            </span>
          )}
          {!charInfo && radicalInfo && (
            <span className="text-sm font-medium text-slate-500">
              {radicalInfo.name} ({radicalInfo.pinyin})
            </span>
          )}
          {(isTraced || quizCompleted) && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>已通关</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {queueLabel && (
            <span className="text-xs text-slate-500 tabular-nums mr-1">{queueLabel}</span>
          )}
          {onPrev && (
            <button
              type="button"
              onClick={onPrev}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>上一个</span>
            </button>
          )}
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>下一个</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Two-Zone Educational Sandbox Layout (Left 60% Stage, Right 40% Control & Knowledge Deck) */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Large Interactive Tianzigé Canvas */}
        <div className="lg:col-span-7 flex flex-col items-center">
          {/* Mode Segmented Toggle */}
          <div
            role="tablist"
            aria-label="练习模式"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 mb-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'animate'}
              onClick={() => setMode('animate')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'animate'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Play className="h-4 w-4" />
              <span>笔顺动画演示</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'quiz'}
              onClick={() => setMode('quiz')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'quiz'
                  ? 'bg-white text-orange-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PenTool className="h-4 w-4" />
              <span>手写互动描红</span>
            </button>
          </div>

          {/* 300x300 Interactive Tianzigé Board */}
          <div className="relative rounded-xl border-2 border-[#157A6E] bg-white p-2 shadow-xs">
            <svg
              viewBox="0 0 300 300"
              className="pointer-events-none absolute inset-2 h-[300px] w-[300px]"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="1"
                width="298"
                height="298"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="2"
              />
              <line
                x1="150"
                y1="0"
                x2="150"
                y2="300"
                stroke="#CBD5E1"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />
              <line
                x1="0"
                y1="150"
                x2="300"
                y2="150"
                stroke="#CBD5E1"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />
              {gridStyle === 'mizige' && (
                <>
                  <line
                    x1="0"
                    y1="0"
                    x2="300"
                    y2="300"
                    stroke="#E2E8F0"
                    strokeWidth="1.2"
                    strokeDasharray="6 6"
                  />
                  <line
                    x1="300"
                    y1="0"
                    x2="0"
                    y2="300"
                    stroke="#E2E8F0"
                    strokeWidth="1.2"
                    strokeDasharray="6 6"
                  />
                </>
              )}
            </svg>

            <div
              ref={containerRef}
              data-testid="hanzi-writer-canvas"
              className="relative z-10 h-[300px] w-[300px] touch-none"
            />

            {loadError && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/95 p-4 text-center text-sm text-slate-600">
                {loadError}
              </div>
            )}
          </div>

          {/* Live Status Feedback Banner */}
          <div
            className={`mt-3 w-full max-w-[420px] rounded-lg px-4 py-2 text-center text-xs sm:text-sm font-medium ${
              quizCompleted
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-slate-50 text-slate-700 border border-slate-200'
            }`}
          >
            {quizCompleted && <Sparkles className="inline-block h-4 w-4 mr-1 text-amber-500" />}
            <span>{statusMessage}</span>
          </div>

          {/* Playback & Tracing Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {mode === 'animate' ? (
              <>
                <button
                  type="button"
                  onClick={handleAnimate}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  <span>播放全部笔顺</span>
                </button>
                <button
                  type="button"
                  onClick={handlePauseToggle}
                  disabled={animState === 'idle'}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 ${
                    animState === 'idle'
                      ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  {animState === 'paused' ? (
                    <Play className="h-4 w-4" />
                  ) : (
                    <Pause className="h-4 w-4" />
                  )}
                  <span>{animState === 'paused' ? '继续' : '暂停'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleStepNext}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SkipForward className="h-4 w-4" />
                  <span>逐笔演示</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>重新描红本字</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSpeak}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-medium text-sky-800 hover:bg-sky-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
              <span>听读音口诀</span>
            </button>
          </div>
        </div>

        {/* Right Zone: Control & Knowledge Deck */}
        <div className="lg:col-span-5 space-y-4">
          {/* Character Structure Card (Fig 2 Knowledge Summary) */}
          <div className="rounded-xl border border-orange-200 bg-[#FFFBF2] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>结构拆解与偏旁记忆</span>
              <span className="tabular-nums font-semibold text-slate-700">
                笔画进度：{currentStroke} / {totalStrokes || '-'} 画
              </span>
            </div>

            {charInfo ? (
              <>
                <p className="text-lg font-bold text-[#DC2626]">{charInfo.formula}</p>
                <p className="text-xs font-semibold text-[#157A6E]">
                  推荐学法：{methodProfile.methodFullName}
                  {methodProfile.focusTip !== charInfo.mnemonic && (
                    <span className="font-normal text-slate-600"> — {methodProfile.focusTip}</span>
                  )}
                </p>
                <p className="text-sm text-slate-800 leading-relaxed">{charInfo.mnemonic}</p>
                <div className="pt-1 flex items-center justify-between text-xs text-slate-600 border-t border-orange-100">
                  <span className="font-semibold text-[#0284C7]">组词：{charInfo.word}</span>
                  <span>
                    偏旁：
                    <strong className="text-[#C62828]">{charInfo.radicalSymbol}</strong>
                    {radicalInfo ? `（${radicalInfo.name}）` : ''}
                  </span>
                </div>
              </>
            ) : radicalInfo ? (
              <>
                <p className="text-lg font-bold text-[#157A6E]">
                  {radicalInfo.symbol} {radicalInfo.name}（{radicalInfo.meaningTag}）
                </p>
                <p className="text-xs font-semibold text-[#157A6E]">
                  推荐学法：{methodProfile.methodFullName}
                  <span className="font-normal text-slate-600"> — {methodProfile.focusTip}</span>
                </p>
                <p className="text-sm text-slate-800 leading-relaxed">{radicalInfo.story}</p>
                <p className="text-xs text-teal-800">
                  演变：{radicalInfo.evolution.join(' → ')}
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-600">
                按标准笔顺先看一遍动画，再切换到“手写互动描红”一笔一画练起来吧！
              </p>
            )}
          </div>

          {/* Learning Settings Panel */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                动画演示速度
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'slow', label: '慢速启蒙' },
                    { id: 'normal', label: '标准速度' },
                    { id: 'fast', label: '快速复习' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSpeed(item.id)}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      speed === item.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => setShowOutline((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                {showOutline ? <Eye className="h-4 w-4 text-teal-700" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
                <span>{showOutline ? '底字描红轮廓：显示' : '底字描红轮廓：隐藏（临摹）'}</span>
              </button>

              <button
                type="button"
                onClick={() => setHighlightRadical((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <span
                  className={`inline-block h-3 w-3 rounded-xs ${
                    highlightRadical ? 'bg-[#C62828]' : 'bg-slate-800'
                  }`}
                />
                <span>{highlightRadical ? '偏旁朱红双色：开启' : '偏旁朱红双色：关闭'}</span>
              </button>
            </div>

            {mode === 'quiz' && (
              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-600">
                <span>本次描红失误次数</span>
                <span className="font-semibold tabular-nums text-slate-900">{quizMistakes} 次</span>
              </div>
            )}

            <div className="space-y-2">
              {!isTraced && (
                <button
                  type="button"
                  onClick={() => onMarkTraced(char)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>纸上练好啦，直接打卡标记“已描红”</span>
                </button>
              )}

              {onMarkKnownAndNext && (
                <button
                  type="button"
                  onClick={onMarkKnownAndNext}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-medium text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 transition-colors cursor-pointer"
                >
                  <span>
                    {isRecognized ? '该字已标记为认识（切换下一个）' : '孩子已认识这个字，直接跳过'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
