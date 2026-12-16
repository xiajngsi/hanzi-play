import React from 'react';
import type { LearningProgress, WorkshopSubTab } from '../types/literacy';
import { ModuleTheoryCard } from './ModuleTheoryCard';
import { PracticeHubView } from './PracticeHubView';
import { WordBuilderView } from './WordBuilderView';

interface WorkshopHubViewProps {
  subTab: WorkshopSubTab;
  onChangeSubTab: (next: WorkshopSubTab) => void;
  activeChar: string;
  activeRadicalId: number;
  progress: LearningProgress;
  builtWordChars: Set<string>;
  recognizedChars: Set<string>;
  tracedChars: Set<string>;
  onRecordBuiltWord: (char: string) => void;
  onToggleRecognized: (char: string) => void;
  onMarkRecognized: (char: string) => void;
  onMarkTraced: (char: string) => void;
  onSelectPracticeChar: (char: string, radicalId: number) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onSpeakText: (text: string) => void;
  onOpenScreener: () => void;
  onOpenPrintWordBuilder: (familyId: string) => void;
  onUpdateSettings: (patch: Partial<Pick<LearningProgress, 'speechRate' | 'gridStyle'>>) => void;
  onImportProgress: (next: LearningProgress) => void;
  onOpenPedagogyCenter: () => void;
}

export const WorkshopHubView: React.FC<WorkshopHubViewProps> = ({
  subTab,
  onChangeSubTab,
  activeChar,
  activeRadicalId,
  progress,
  builtWordChars,
  recognizedChars,
  tracedChars,
  onRecordBuiltWord,
  onToggleRecognized,
  onMarkRecognized,
  onMarkTraced,
  onSelectPracticeChar,
  onPracticeChar,
  onSpeakText,
  onOpenScreener,
  onOpenPrintWordBuilder,
  onUpdateSettings,
  onImportProgress,
  onOpenPedagogyCenter,
}) => {
  return (
    <div className="space-y-6" data-testid="workshop-hub-view">
      {/* Unified Workshop Header with Clean 2-Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
            {subTab === 'wordbuilder'
              ? '拼写工坊 · 偏旁拼字魔方'
              : '拼写工坊 · 规范笔顺描红台'}
          </h1>
          <p className="text-sm text-slate-600">
            {subTab === 'wordbuilder'
              ? '给母字换偏旁，动手拼出形声字家族，体会「形旁表意、声旁表音」的造字规律'
              : '标准小学楷体规范笔顺 · 偏旁朱红双色提示 · 边描红边记六大字理学法'}
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 self-start md:self-auto"
          role="tablist"
          aria-label="拼写工坊模式切换"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'wordbuilder'}
            onClick={() => onChangeSubTab('wordbuilder')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'wordbuilder'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            偏旁拼字魔方
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'practice'}
            onClick={() => onChangeSubTab('practice')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'practice'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            规范笔顺描红台
          </button>
        </div>
      </div>

      {/* Embedded Lightweight Science & Patent Strip */}
      <ModuleTheoryCard moduleKey="workshop" onOpenPedagogyCenter={onOpenPedagogyCenter} />

      {subTab === 'wordbuilder' ? (
        <WordBuilderView
          gridStyle={progress.gridStyle}
          builtWordChars={builtWordChars}
          recognizedChars={recognizedChars}
          tracedChars={tracedChars}
          hideHeader={true}
          onRecordBuiltWord={onRecordBuiltWord}
          onToggleRecognized={onToggleRecognized}
          onOpenScreener={onOpenScreener}
          onOpenPrintWordBuilder={onOpenPrintWordBuilder}
          onSpeakText={onSpeakText}
          onPracticeChar={onPracticeChar}
        />
      ) : (
        <PracticeHubView
          activeChar={activeChar}
          activeRadicalId={activeRadicalId}
          progress={progress}
          hideHeader={true}
          onSelectChar={onSelectPracticeChar}
          onMarkTraced={onMarkTraced}
          onMarkRecognized={onMarkRecognized}
          onOpenScreener={onOpenScreener}
          onUpdateSettings={onUpdateSettings}
          onImportProgress={onImportProgress}
        />
      )}
    </div>
  );
};
