import React, { useMemo, useRef, useState } from 'react';
import { Download, ListChecks, Upload } from 'lucide-react';
import type { CharacterItem, DailyTheme, LearningProgress } from '../types/literacy';
import { RADICALS_FEATURED_ORDER, RADICAL_BY_ID } from '../data/radicals80';
import {
  DAILY_800_CHARACTERS,
  DAILY_800_GROUPS,
  DAILY_CHAR_BY_CHAR,
  getCharactersForRadical,
} from '../data/characters300';
import { validateImportedProgress } from '../utils/literacyEngine';
import { exportProgressJson } from '../services/progressStore';
import { StrokePracticeSandbox } from './StrokePracticeSandbox';

interface PracticeHubViewProps {
  activeChar: string;
  activeRadicalId: number;
  progress: LearningProgress;
  hideHeader?: boolean;
  onSelectChar: (char: string, radicalId: number) => void;
  onMarkTraced: (char: string) => void;
  onMarkRecognized: (char: string) => void;
  onOpenScreener: () => void;
  onUpdateSettings: (patch: Partial<Pick<LearningProgress, 'speechRate' | 'gridStyle'>>) => void;
  onImportProgress: (next: LearningProgress) => void;
}

export const PracticeHubView: React.FC<PracticeHubViewProps> = ({
  activeChar,
  activeRadicalId,
  progress,
  hideHeader = false,
  onSelectChar,
  onMarkTraced,
  onMarkRecognized,
  onOpenScreener,
  onUpdateSettings,
  onImportProgress,
}) => {
  const [queueSource, setQueueSource] = useState<'radical' | 'daily300'>('radical');
  const [dailyGroupTheme, setDailyGroupTheme] = useState<DailyTheme | 'all'>('all');
  const [skipKnown, setSkipKnown] = useState(true);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tracedSet = useMemo(() => new Set(progress.tracedChars), [progress.tracedChars]);
  const recognizedSet = useMemo(
    () => new Set(progress.recognizedChars),
    [progress.recognizedChars]
  );
  const radicalInfo = RADICAL_BY_ID.get(activeRadicalId);

  const radicalRows = useMemo(
    () => getCharactersForRadical(activeRadicalId),
    [activeRadicalId]
  );

  // Build ordered practice queue (optionally skipping already recognized characters)
  const queueItems = useMemo(() => {
    if (queueSource === 'daily300') {
      const list = DAILY_800_CHARACTERS.filter(
        (c) =>
          (dailyGroupTheme === 'all' || c.theme === dailyGroupTheme) &&
          (!skipKnown || !recognizedSet.has(c.char))
      );
      return list.map((c) => ({
        char: c.char,
        radicalId: c.radicalId,
        label: c.word,
      }));
    }
    const items: Array<{ char: string; radicalId: number; label: string }> = [];
    if (radicalInfo) {
      items.push({
        char: radicalInfo.writerChar ?? radicalInfo.symbol,
        radicalId: radicalInfo.id,
        label: radicalInfo.name,
      });
    }
    radicalRows.forEach((r) => {
      if (skipKnown && recognizedSet.has(r.char)) return;
      if (!items.some((i) => i.char === r.char)) {
        items.push({ char: r.char, radicalId: activeRadicalId, label: r.word });
      }
    });
    return items;
  }, [queueSource, dailyGroupTheme, radicalInfo, radicalRows, activeRadicalId, skipKnown, recognizedSet]);

  const currentIdx = queueItems.findIndex((i) => i.char === activeChar);
  const charInfo: CharacterItem | undefined =
    DAILY_CHAR_BY_CHAR.get(activeChar) ??
    radicalRows.find((r) => r.char === activeChar);

  const handlePrev = () => {
    if (queueItems.length === 0) return;
    const prevIdx = currentIdx <= 0 ? queueItems.length - 1 : currentIdx - 1;
    const target = queueItems[prevIdx];
    onSelectChar(target.char, target.radicalId);
  };

  const handleNext = () => {
    if (queueItems.length === 0) return;
    const nextIdx = currentIdx < 0 || currentIdx >= queueItems.length - 1 ? 0 : currentIdx + 1;
    const target = queueItems[nextIdx];
    onSelectChar(target.char, target.radicalId);
  };

  const handleMarkKnownAndNext = () => {
    if (!recognizedSet.has(activeChar)) {
      onMarkRecognized(activeChar);
    }
    const remaining = queueItems.filter((item) => item.char !== activeChar);
    if (remaining.length > 0) {
      const nextItem =
        currentIdx >= 0 && currentIdx < remaining.length
          ? remaining[currentIdx]
          : remaining[0];
      onSelectChar(nextItem.char, nextItem.radicalId);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = validateImportedProgress(JSON.parse(text));
      if (!parsed) {
        setImportFeedback('导入失败：文件格式不符合学习进度备份格式。');
      } else {
        onImportProgress(parsed);
        setImportFeedback('已成功恢复学习进度与打卡记录！');
      }
    } catch {
      setImportFeedback('导入失败：无法解析该 JSON 文件。');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {hideHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 tabular-nums">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              已认识 <strong className="text-emerald-700">{recognizedSet.size}</strong> 字
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              已描红 <strong className="text-teal-800">{tracedSet.size}</strong> 字
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              打卡 <strong className="text-orange-700">{progress.checkInDates.length}</strong> 天
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenScreener}
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>筛查已认字</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
              互动笔顺动画与手写描红练字台
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              标准小学楷体规范笔顺 · 偏旁朱红双色提示 · 支持鼠标与触屏手写逐笔纠错描红
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 tabular-nums shrink-0">
            <span>
              已认识 <strong className="text-emerald-700">{recognizedSet.size}</strong> 字
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              已描红 <strong className="text-teal-800">{tracedSet.size}</strong> 字
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              打卡 <strong className="text-orange-700">{progress.checkInDates.length}</strong> 天
            </span>
            <button
              type="button"
              onClick={onOpenScreener}
              className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ListChecks className="h-3.5 w-3.5" />
              <span>筛查已认字</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Two-Zone Interactive Sandbox */}
      <StrokePracticeSandbox
        char={activeChar}
        charInfo={charInfo}
        radicalInfo={radicalInfo}
        gridStyle={progress.gridStyle}
        speechRate={progress.speechRate}
        isTraced={tracedSet.has(activeChar)}
        isRecognized={recognizedSet.has(activeChar)}
        onMarkTraced={onMarkTraced}
        onMarkKnownAndNext={handleMarkKnownAndNext}
        onPrev={handlePrev}
        onNext={handleNext}
        queueLabel={
          currentIdx >= 0 ? `当前列表第 ${currentIdx + 1} / ${queueItems.length} 字` : undefined
        }
      />

      {/* Quick Character & Radical Switcher */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100">
              <button
                type="button"
                onClick={() => setQueueSource('radical')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  queueSource === 'radical'
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                按偏旁组练字
              </button>
              <button
                type="button"
                onClick={() => setQueueSource('daily300')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  queueSource === 'daily300'
                    ? 'bg-white text-orange-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                按日常 800 字练字
              </button>
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={skipKnown}
                onChange={(e) => setSkipKnown(e.target.checked)}
                className="rounded border-slate-300 text-orange-600 focus:ring-orange-600"
              />
              <span>只练不认识的字（自动跳过已认字）</span>
            </label>
          </div>

          {queueSource === 'radical' ? (
            <select
              aria-label="切换练字偏旁组"
              value={activeRadicalId}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                const rad = RADICAL_BY_ID.get(nextId);
                if (rad) {
                  onSelectChar(rad.examples[0].char, rad.id);
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
            >
              {RADICALS_FEATURED_ORDER.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.symbol} {r.name}（{r.meaningTag}）
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label="切换800字分组"
              value={dailyGroupTheme}
              onChange={(e) => setDailyGroupTheme(e.target.value as DailyTheme | 'all')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
            >
              <option value="all">全部 8 组（800 字）</option>
              {DAILY_800_GROUPS.map((g) => (
                <option key={g.index} value={g.theme}>
                  第 {g.index} 组·{g.theme}（{g.rangeLabel}）
                </option>
              ))}
            </select>
          )}
        </div>

        {queueItems.length === 0 ? (
          <p className="text-xs text-emerald-700 py-3">
            当前列表中的字孩子都已经认识啦！取消勾选“只练不认识的字”可随时复习。
          </p>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 tabular-nums">
              <span>当前列表共 {queueItems.length} 字</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-medium">绿底 ✓ = 已认识 / 已描红</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#C2410C] font-medium">暖黄边 = 还没认识</span>
            </div>
            <div className="flex flex-wrap gap-2 max-h-52 overflow-y-auto pr-1">
              {queueItems.map((item) => {
                const isCurrent = item.char === activeChar;
                const done = tracedSet.has(item.char);
                const known = recognizedSet.has(item.char);
                return (
                  <button
                    key={`${item.radicalId}-${item.char}`}
                    type="button"
                    onClick={() => onSelectChar(item.char, item.radicalId)}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#157A6E] bg-[#157A6E] text-white'
                        : done || known
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                          : 'border-amber-200 bg-[#FFFDF7] text-slate-800 hover:bg-amber-50 hover:border-amber-300'
                    }`}
                  >
                    <span className="font-kai text-base font-bold mr-1">{item.char}</span>
                    <span className={`text-xs ${isCurrent ? 'text-teal-100' : 'text-slate-500'}`}>
                      {item.label}
                    </span>
                    {(done || known) && (
                      <span
                        className={`ml-1 text-[10px] font-semibold ${
                          isCurrent ? 'text-emerald-200' : 'text-emerald-700'
                        }`}
                      >
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Local Learning Preferences & Progress Backup */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">语音朗读语速：</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ speechRate: 0.78 })}
              className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                progress.speechRate <= 0.85
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              启蒙慢速
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ speechRate: 1.0 })}
              className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                progress.speechRate > 0.85
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              标准语速
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">全局描红格：</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ gridStyle: 'tianzige' })}
              className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                progress.gridStyle === 'tianzige'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              田字格
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ gridStyle: 'mizige' })}
              className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                progress.gridStyle === 'mizige'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              米字格
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportProgressJson(progress)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>导出进度备份</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>恢复备份</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          {importFeedback && (
            <span className="text-xs text-teal-800 font-medium">{importFeedback}</span>
          )}
        </div>
      </section>
    </div>
  );
};
