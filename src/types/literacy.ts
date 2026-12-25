export type StartStroke = '一' | '丨' | '丿' | '丶' | '乙';

export type RadicalCategory =
  | '自然山水'
  | '人体动作'
  | '动物植物'
  | '生活器物'
  | '方位门户'
  | '心理语言';

export type DailyTheme =
  | '数字虚词'
  | '自然感官'
  | '人物情绪'
  | '高频动词'
  | '动物植物'
  | '衣食住行'
  | '状态人文'
  | '句法进阶';

export interface DailyGroupMeta {
  index: number; // 1..8
  theme: DailyTheme;
  rangeLabel: string; // e.g. '1–100'
  fullTitle: string;
  chars: string;
}

export interface RadicalExample {
  char: string;
  pinyin: string;
  word: string;
}

export interface TrainChar {
  char: string;
  pinyin: string;
}

export interface RadicalItem {
  id: number; // 1..80
  symbol: string;
  writerChar?: string; // Fallback character for HanziWriter if radical symbol differs
  name: string;
  pinyin: string;
  strokes: number;
  startStroke: StartStroke;
  category: RadicalCategory;
  meaningTag: string; // e.g. "和水有关"
  shortMeaning: string; // For Fig 2 header banner, e.g. "三滴小水珠（和水、液体有关）"
  evolution: string[]; // e.g. ["实物水滴", "汉字“水”", "部首“氵”"]
  story: string;
  examples: [RadicalExample, RadicalExample, RadicalExample, RadicalExample];
  train: TrainChar[]; // 6 related characters
  visualTheme: string; // Maps to dedicated colorful vector illustration
  chantId: number; // Maps to patent 3-char rhyming chant section
}

export interface CharacterItem {
  id: string;
  rank: number; // 1..800 for the 800 daily-use characters, >800 for extra radical showcase chars
  groupIndex?: number; // 1..8 matching the 8 × 100 curriculum groups
  char: string;
  pinyin: string;
  radicalId: number;
  radicalSymbol: string;
  formula: string; // e.g. "门 + 口 = 问"
  mnemonic: string; // Kid-friendly sentence like Fig 2
  word: string; // e.g. "请问"
  theme: DailyTheme;
  isDaily300: boolean;
}

export interface ChantChar {
  char: string;
  pinyin: string;
}

export interface ChantSection {
  id: number;
  title: string;
  radicalIds: number[];
  lines: ChantChar[][]; // 4 lines of 3 characters each (三字一句，四句一段)
  explanation: string;
}

export interface HanziStrokeData {
  strokes: string[];
  medians: number[][][];
  radStrokes?: number[];
}

export type CharMemoryStage = 1 | 2 | 3 | 4;

export type CharMemorySource = 'story' | 'cosmic' | 'practice' | 'manual';

/**
 * Distinguishes the two fundamentally different origins of recognized characters:
 * - 'screened': Marked via 快速筛查已认字 / 拍照识图录已认 / baseline skip -> NEVER enters Ebbinghaus review.
 * - 'app-learned': Learned inside this app (阅读故事 / 星际识字 / 描红拼字) -> tracked by Ebbinghaus spaced repetition.
 */
export type CharRecognitionOrigin = 'screened' | 'app-learned';

export interface CharMemoryRecord {
  char: string;
  stage: CharMemoryStage;
  exposures: number;
  lastReadStoryCount: number;
  lastReviewedAt: string; // YYYY-MM-DD
  nextDueStoryCount: number;
  nextDueDate: string; // YYYY-MM-DD
  needsExtraReview?: boolean;
  source?: CharMemorySource;
}

export interface LearningProgress {
  masteredRadicals: number[];
  recognizedChars: string[];
  tracedChars: string[];
  builtWordChars: string[];
  mistakeChars: string[];
  checkInDates: string[]; // YYYY-MM-DD
  speechRate: number; // 0.75 or 1.0
  gridStyle: 'tianzige' | 'mizige';
  charMemory?: Record<string, CharMemoryRecord>;
  completedStoryCount?: number;
}

export type CharacterLearningMethod =
  | 'pictograph'
  | 'phonosemantic'
  | 'ideograph'
  | 'indicative'
  | 'word-family'
  | 'context-highfreq';

export interface CharacterMethodMeta {
  id: CharacterLearningMethod;
  shortLabel: string;
  fullName: string;
  tagline: string;
  howToTeach: string;
  exampleChars: string[];
}

export interface CharacterMethodProfile {
  char: string;
  method: CharacterLearningMethod;
  methodLabel: string;
  methodFullName: string;
  focusTip: string;
  decompositionHint: string;
  phoneticHint?: string;
  semanticHint?: string;
  evolutionChain?: string[];
  siblingFamilyTitle?: string;
  siblingChars?: string[];
}

export interface RadicalMicroReading {
  radicalId: number;
  title: string;
  subtitle: string;
  targetChars: string[];
  sentences: StorySentence[];
  parentQuestion: string;
  chantId: number;
}

export interface PedagogyPrinciple {
  id: string;
  category: 'patent' | 'theory';
  badgeLabel: string;
  title: string;
  coreIdea: string;
  parentAction: string;
  moduleLabel: string;
  targetTab: AppTab;
  targetSubTab?: string;
}

export type AppTab = 'overview' | 'radicals' | 'daily300' | 'reading' | 'workshop' | 'cosmic';

export type OverviewSubTab = 'roadmap' | 'history' | 'pedagogy';

export type ReadingSubTab = 'bedtime' | 'radical-reading' | 'chants';

export type WorkshopSubTab = 'wordbuilder' | 'practice';

export type StoryTheme =
  | 'warm-daily'
  | 'forest-friends'
  | 'nature-weather'
  | 'bedtime-stars';

export type StoryPrintLayout = 'storybook' | 'read-and-trace';

export interface StoryToken {
  char: string;
  pinyin: string;
  isTarget: boolean;
  isPunctuation: boolean;
}

export interface StorySentence {
  text: string;
  tokens: StoryToken[];
}

export interface StoryVocabularyItem {
  char: string;
  pinyin: string;
  word: string;
  note: string;
}

export interface StoryChecklist {
  fingerRead: boolean;
  spottedChars: boolean;
  retold: boolean;
}

export type StoryTier = 'starter' | 'intermediate' | 'fluent';

export interface BedtimeStory {
  id: string;
  createdAt: string;
  source: 'curated' | 'ai';
  title: string;
  theme: StoryTheme;
  tier?: StoryTier;
  focusRadicalId?: number;
  targetChars: string[];
  reviewChars?: string[];
  newChars?: string[];
  issueNumber?: number;
  settledAt?: string;
  settledChars?: string[];
  stuckChars?: string[];
  knownSupportCount: number;
  sentences: StorySentence[];
  vocabulary: StoryVocabularyItem[];
  parentQuestions: string[];
  illustrationPrompt: string;
  defaultImageUrl?: string;
  completedChecks: StoryChecklist;
}

export type WordBuilderPosition = 'left' | 'top' | 'surround';

export interface WordBuilderCombination {
  radicalSymbol: string;
  radicalId: number;
  radicalMeaning: string; // e.g. "和水有关"
  resultChar: string;
  pinyin: string;
  word: string;
  formula: string; // e.g. "氵 + 青 = 清"
  mnemonic: string;
  position: WordBuilderPosition;
}

export interface WordBuilderDistractor {
  radicalSymbol: string;
  radicalName: string;
  radicalMeaning: string;
  hint: string;
}

export interface WordBuilderFamily {
  id: string;
  stem: string; // Mother character / phonetic or structural stem, e.g. "青"
  stemPinyin: string;
  stemMeaning: string; // e.g. "青草、青色"
  title: string; // e.g. "「青」字家族"
  familyRhyme: string; // Classic 幼升小 字族顺口溜
  combinations: WordBuilderCombination[];
  distractors: WordBuilderDistractor[];
}

export type PrintScope =
  | 'single-radical'
  | 'all-radicals'
  | 'daily-300'
  | 'checkin-posters'
  | 'bedtime-story'
  | 'chants'
  | 'word-builder-game';

export type CheckInPosterPack = 'all' | 'radicals-80' | 'daily-800' | 'certificate';
export type CheckInPosterTheme = 'storybook-color' | 'coloring-line';

export type WordBuilderPrintStyle = 'both' | 'cutout-cards' | 'worksheet';
export type WordBuilderPrintRange = 'single-family' | 'unknown-families' | 'all-families';

export type StoryQuizGameId =
  | 'match'
  | 'blank'
  | 'maze'
  | 'detective'
  | 'radical-magic'
  | 'word-train'
  | 'treasure-hunt'
  | 'sentence-train';

export type StoryPrintGameMode = 'smart' | 'all' | 'custom';

export interface PrintConfig {
  scope: PrintScope;
  radicalId: number;
  dailyTheme: DailyTheme | 'all' | 'unknown' | 'unmastered';
  skipRecognized?: boolean;
  wordBuilderFamilyId?: string;
  wordBuilderStyle?: WordBuilderPrintStyle;
  wordBuilderRange?: WordBuilderPrintRange;
  hideCardAnswers?: boolean;
  storyId?: string;
  storyPrintLayout?: StoryPrintLayout;
  storyPrintGameMode?: StoryPrintGameMode;
  storyPrintSelectedGames?: StoryQuizGameId[];
  storyPrintGameSeed?: number;
  checkInPack?: CheckInPosterPack;
  checkInTheme?: CheckInPosterTheme;
  checkInShowPinyin?: boolean;
  checkInSyncProgress?: boolean;
  colorMode: 'color' | 'ink-saver';
  gridStyle: 'tianzige' | 'mizige';
  includeCover: boolean;
  includeTracing?: boolean;
}
