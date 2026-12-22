import React from 'react';
import type {
  BedtimeStory,
  CharacterItem,
  LearningProgress,
  RadicalItem,
  ReadingSubTab,
  StoryChecklist,
  StorySentence,
  StoryTheme,
  StoryVocabularyItem,
} from '../types/literacy';
import type { StorySettlementSummary } from '../utils/memoryEngine';
import { BedtimeReadingView } from './BedtimeReadingView';
import { ChantsView } from './ChantsView';
import { ModuleTheoryCard } from './ModuleTheoryCard';
import { RadicalReadingHubSubView } from './RadicalReadingHubSubView';

interface ReadingHubViewProps {
  subTab: ReadingSubTab;
  onChangeSubTab: (next: ReadingSubTab) => void;
  progress: LearningProgress;
  speechRate: number;
  stories: BedtimeStory[];
  activeStoryId: string;
  selectedReadingRadicalId: number;
  onSelectReadingRadicalId: (radicalId: number) => void;
  recognizedChars: Set<string>;
  masteredRadicals: Set<number>;
  customImages: Record<string, string>;
  customImagesLoaded: boolean;
  generatingStory: boolean;
  storyError: string | null;
  lastGeneratedRadicalStoryTitle: string | null;
  generatingIllustMap: Record<string, boolean>;
  illustErrorMap: Record<string, string>;
  onSelectStory: (storyId: string) => void;
  onGenerateStory: (params: {
    targetChars: CharacterItem[];
    knownChars: string[];
    theme: StoryTheme;
    reviewChars?: string[];
    newChars?: string[];
    issueNumber?: number;
    openPrintAfter?: boolean;
  }) => void;
  onSettleStory: (
    storyId: string,
    coreChars: string[],
    stuckChars: string[]
  ) => StorySettlementSummary;
  onGenerateAiRadicalStory: (radical: RadicalItem) => void;
  onGenerateIllustration: (story: BedtimeStory) => void;
  onResetIllustration: (storyId: string) => void;
  onEnsureCharPictograph: (
    char: string,
    options?: {
      force?: boolean;
      pinyin?: string;
      sentences?: StorySentence[];
      vocabulary?: StoryVocabularyItem[];
    }
  ) => Promise<{ ok: boolean; fatal?: boolean }>;
  onToggleChecklist: (storyId: string, key: keyof StoryChecklist) => void;
  onDeleteStory: (storyId: string) => void;
  onToggleRecognized: (char: string) => void;
  onMarkRecognized: (char: string) => void;
  onToggleMasteredRadical: (radicalId: number) => void;
  onJumpToRadical: (radicalId: number, openReading?: boolean) => void;
  onOpenScreener: () => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onSpeakText: (text: string) => void;
  onOpenPrintStory: (storyId: string) => void;
  onOpenPrintChants: () => void;
  onOpenPedagogyCenter: () => void;
}

export const ReadingHubView: React.FC<ReadingHubViewProps> = ({
  subTab,
  onChangeSubTab,
  progress,
  speechRate,
  stories,
  activeStoryId,
  selectedReadingRadicalId,
  onSelectReadingRadicalId,
  recognizedChars,
  masteredRadicals,
  customImages,
  customImagesLoaded,
  generatingStory,
  storyError,
  lastGeneratedRadicalStoryTitle,
  generatingIllustMap,
  illustErrorMap,
  onSelectStory,
  onGenerateStory,
  onSettleStory,
  onGenerateAiRadicalStory,
  onGenerateIllustration,
  onResetIllustration,
  onEnsureCharPictograph,
  onToggleChecklist,
  onDeleteStory,
  onToggleRecognized,
  onMarkRecognized,
  onToggleMasteredRadical,
  onJumpToRadical,
  onOpenScreener,
  onPracticeChar,
  onSpeakText,
  onOpenPrintStory,
  onOpenPrintChants,
  onOpenPedagogyCenter,
}) => {
  const headerTitle =
    subTab === 'bedtime'
      ? '今日生字小短文 · 睡前微阅读'
      : subTab === 'radical-reading'
        ? '80 个偏旁主题微阅读 · 边读边认偏旁'
        : '汉字结构三字押韵识字经';

  const headerSubtitle =
    subTab === 'bedtime'
      ? '字不离词、词不离句、句不离文：不认识的生字自动配好形象画，含拼音、双色字形、读音与语义'
      : subTab === 'radical-reading'
        ? '一偏旁一短文：把同偏旁家族字放进全注音小儿歌，还支持一键 AI 定制该偏旁专属绘本'
        : '参考发明专利 CN101441821A，把 80 个偏旁串成朗朗上口的三字押韵儿歌，晨读晚诵记得牢';

  return (
    <div className="space-y-6">
      {/* Unified Reading Workspace Header with Clean 3-Mode Switcher */}
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
            {headerTitle}
          </h1>
          <p className="text-sm text-slate-600">{headerSubtitle}</p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 self-start md:self-auto"
          role="tablist"
          aria-label="阅读模式切换"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'bedtime'}
            onClick={() => onChangeSubTab('bedtime')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'bedtime'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            睡前微阅读
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'radical-reading'}
            onClick={() => onChangeSubTab('radical-reading')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'radical-reading'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            偏旁主题阅读
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'chants'}
            onClick={() => onChangeSubTab('chants')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'chants'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            三字识字经
          </button>
        </div>
      </div>

      {/* Embedded Lightweight Science & Patent Strip */}
      <div className="no-print">
        <ModuleTheoryCard moduleKey="reading" onOpenPedagogyCenter={onOpenPedagogyCenter} />
      </div>

      {subTab === 'bedtime' && (
        <BedtimeReadingView
          progress={progress}
          stories={stories}
          activeStoryId={activeStoryId}
          recognizedChars={recognizedChars}
          masteredRadicals={masteredRadicals}
          customImages={customImages}
          customImagesLoaded={customImagesLoaded}
          generatingStory={generatingStory}
          storyError={storyError}
          generatingIllustMap={generatingIllustMap}
          illustErrorMap={illustErrorMap}
          onSelectStory={onSelectStory}
          onGenerateStory={onGenerateStory}
          onSettleStory={onSettleStory}
          onGenerateIllustration={onGenerateIllustration}
          onResetIllustration={onResetIllustration}
          onEnsureCharPictograph={onEnsureCharPictograph}
          onToggleChecklist={onToggleChecklist}
          onDeleteStory={onDeleteStory}
          onToggleRecognized={onToggleRecognized}
          onMarkRecognized={onMarkRecognized}
          onToggleMasteredRadical={onToggleMasteredRadical}
          onJumpToRadical={(rid, openReading) => {
            if (openReading) {
              onSelectReadingRadicalId(rid);
              onChangeSubTab('radical-reading');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              onJumpToRadical(rid, false);
            }
          }}
          onOpenScreener={onOpenScreener}
          onPracticeChar={onPracticeChar}
          onOpenPrintStory={onOpenPrintStory}
        />
      )}

      {subTab === 'radical-reading' && (
        <RadicalReadingHubSubView
          selectedRadicalId={selectedReadingRadicalId}
          onSelectRadicalId={onSelectReadingRadicalId}
          masteredRadicals={masteredRadicals}
          recognizedChars={recognizedChars}
          generatingRadicalStory={generatingStory}
          radicalStoryError={storyError}
          lastGeneratedStoryTitle={lastGeneratedRadicalStoryTitle}
          onToggleMasteredRadical={onToggleMasteredRadical}
          onToggleRecognized={onToggleRecognized}
          onPracticeChar={onPracticeChar}
          onSpeakText={onSpeakText}
          onGenerateAiRadicalStory={onGenerateAiRadicalStory}
          onOpenBedtimeStory={() => onChangeSubTab('bedtime')}
          onJumpToRadicalCard={(radicalId) => onJumpToRadical(radicalId, false)}
        />
      )}

      {subTab === 'chants' && (
        <ChantsView
          speechRate={speechRate}
          recognizedChars={recognizedChars}
          onToggleRecognized={onToggleRecognized}
          onPracticeChar={onPracticeChar}
          onOpenPrintChants={onOpenPrintChants}
        />
      )}
    </div>
  );
};

