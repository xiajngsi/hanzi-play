import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Printer, X } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import type {
  AppTab,
  BedtimeStory,
  CharacterItem,
  CharacterLearningMethod,
  CheckInPosterPack,
  DailyTheme,
  LearningProgress,
  OverviewSubTab,
  PrintConfig,
  RadicalItem,
  ReadingSubTab,
  StoryChecklist,
  StorySentence,
  StoryTheme,
  StoryVocabularyItem,
  WorkshopSubTab,
} from './types/literacy';
import {
  DAILY_800_CHARACTERS,
  getCharactersForRadical,
} from './data/characters300';
import {
  batchUpdateRecognizedChars,
  getTodayDateKey,
  recordActivityDate,
  toggleRecognizedChar,
} from './utils/literacyEngine';
import { recordBuiltWordChar } from './utils/wordBuilderEngine';
import {
  buildStoryCharFourDimGuide,
  mergeStoryLibrary,
  pickKnownSupportVocabulary,
  toggleStoryChecklistItem,
} from './utils/storyEngine';
import {
  flagCharNeedsReview,
  recordAppLearnedChar,
  settleCompletedStory,
  toggleAppLearnedChar,
  type StorySettlementSummary,
} from './utils/memoryEngine';
import {
  pickGlobalTodayTargets,
  pickRecommendedPrintableStory,
} from './utils/globalVocabEngine';
import { applyCosmicSessionToProgress } from './utils/cosmicGameEngine';
import {
  computeProgressSyncHash,
  isProgressEmpty,
  mergeProgressForFirstSync,
  shouldPersistStoryToCloud,
} from './utils/cloudSyncEngine';
import { CURATED_BEDTIME_STORIES } from './data/curatedStories';
import { auth, googleProvider } from './firebase';
import {
  deleteCloudStory,
  ensureUserProfileDocument,
  fetchCloudProgressOnce,
  fetchCloudStoriesOnce,
  saveCloudProgress,
  saveCloudStory,
  subscribeCloudProgress,
} from './services/cloudSyncService';
import { loadProgress, saveProgress } from './services/progressStore';
import {
  cacheIllustrationBackup,
  deleteCustomIllustration,
  loadAllCustomIllustrations,
  makeCharPictographKey,
  makeIllustrationKey,
  requestAiCharPictograph,
  requestAiIllustration,
} from './services/illustrationStore';
import {
  loadSavedStories,
  makeStoryIllustrationKey,
  requestAiBedtimeStory,
  requestAiStoryIllustration,
  saveStoriesToLocal,
} from './services/storyStore';
import { speakChinese } from './services/speechService';
import { OverviewHubView } from './components/OverviewHubView';
import { RadicalsView } from './components/RadicalsView';
import { Daily300View } from './components/Daily300View';
import { ReadingHubView } from './components/ReadingHubView';
import { WorkshopHubView } from './components/WorkshopHubView';
const CosmicLiteracyGame = React.lazy(() =>
  import('./components/CosmicLiteracyGame').then((mod) => ({ default: mod.CosmicLiteracyGame }))
);
const OceanFishingGame = React.lazy(() =>
  import('./components/OceanFishingGame').then((mod) => ({ default: mod.OceanFishingGame }))
);
import { GamesHubView } from './components/GamesHubView';
import { PrintStudioModal } from './components/PrintStudioModal';
import { RadicalBulkDownloadModal } from './components/RadicalBulkDownloadModal';
import { KnownCharsScreenerModal } from './components/KnownCharsScreenerModal';
import { PhotoRecognizeModal } from './components/PhotoRecognizeModal';
import { CloudAccountMenu, type CloudSyncState } from './components/CloudAccountMenu';
import type { PhotoSheetHint } from './utils/photoRecognitionEngine';

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'overview', label: '学习总览' },
  { id: 'radicals', label: '80偏旁' },
  { id: 'daily300', label: '800字库' },
  { id: 'reading', label: '识字阅读' },
  { id: 'workshop', label: '拼字工坊' },
  { id: 'cosmic', label: '识字游戏' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('tab');
      if (t === 'cosmic' || t === 'fishing' || t === 'games') return 'cosmic';
    }
    return 'overview';
  });
  const [activeGameMode, setActiveGameMode] = useState<'hub' | 'fishing' | 'cosmic'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('tab');
      if (t === 'fishing') return 'fishing';
      if (t === 'cosmic') return 'cosmic';
    }
    return 'hub';
  });
  const [overviewSubTab, setOverviewSubTab] = useState<OverviewSubTab>('roadmap');
  const [readingSubTab, setReadingSubTab] = useState<ReadingSubTab>('bedtime');
  const [workshopSubTab, setWorkshopSubTab] = useState<WorkshopSubTab>('wordbuilder');
  const [selectedReadingRadicalId, setSelectedReadingRadicalId] = useState<number>(17); // 氵 三点水
  const [progress, setProgress] = useState<LearningProgress>(() => loadProgress());

  // Cross-module focus signals (jump directly to a radical drawer or 6-method filter)
  const [focusRadicalState, setFocusRadicalState] = useState<{
    id: number | null;
    openReading: boolean;
    signal: number;
  }>({ id: null, openReading: false, signal: 0 });
  const [dailyMethodState, setDailyMethodState] = useState<{
    method: CharacterLearningMethod | 'all';
    signal: number;
  }>({ method: 'all', signal: 0 });

  // Bedtime Micro-Reading & Radical AI stories state (auto-pick first unsettled story with unlearned chars)
  const [stories, setStories] = useState<BedtimeStory[]>(() => loadSavedStories());
  const [activeStoryId, setActiveStoryId] = useState<string>(() => {
    const initialStories = loadSavedStories();
    const initialProgress = loadProgress();
    const recommended = pickRecommendedPrintableStory(initialStories, undefined, initialProgress);
    return recommended.story?.id ?? initialStories[0]?.id ?? '';
  });
  const [generatingStory, setGeneratingStory] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [lastGeneratedRadicalStoryTitle, setLastGeneratedRadicalStoryTitle] = useState<string | null>(null);

  // Practice Sandbox active character state (auto-pick first unlearned char from global vocab)
  const [practiceChar, setPracticeChar] = useState<string>(() => {
    const first = pickGlobalTodayTargets(DAILY_800_CHARACTERS, loadProgress(), 1).targets[0];
    return first?.item.char ?? '问';
  });
  const [practiceRadicalId, setPracticeRadicalId] = useState<number>(() => {
    const first = pickGlobalTodayTargets(DAILY_800_CHARACTERS, loadProgress(), 1).targets[0];
    return first?.item.radicalId ?? 19;
  });

  // Known-character screening & photo recognition modal state
  const [screenerOpen, setScreenerOpen] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoSheetHint, setPhotoSheetHint] = useState<PhotoSheetHint>('auto');
  const [focusUnknownSignal, setFocusUnknownSignal] = useState(0);

  // Custom AI-redrawn illustrations cached in IndexedDB
  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [customImagesLoaded, setCustomImagesLoaded] = useState(false);
  const [generatingMap, setGeneratingMap] = useState<Record<string, boolean>>({});
  const [imageErrorMap, setImageErrorMap] = useState<Record<string, string>>({});
  const customImagesRef = useRef<Record<string, string>>({});
  const inFlightCharPictosRef = useRef<Set<string>>(new Set());

  // Print Center Modal state
  const [printOpen, setPrintOpen] = useState(false);
  const [bulkDownloadOpen, setBulkDownloadOpen] = useState(false);
  const [printConfig, setPrintConfig] = useState<PrintConfig>({
    scope: 'single-radical',
    radicalId: 17, // 氵 三点水
    dailyTheme: 'unknown',
    skipRecognized: true,
    storyPrintLayout: 'storybook',
    colorMode: 'color',
    gridStyle: progress.gridStyle,
    includeCover: false,
  });

  // Firebase Auth & Firestore Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>('signed-out');
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudBannerDismissed, setCloudBannerDismissed] = useState(false);
  const [cloudRetryTick, setCloudRetryTick] = useState(0);

  const progressRef = useRef<LearningProgress>(progress);
  const storiesRef = useRef<BedtimeStory[]>(stories);
  const cloudHydratedRef = useRef(false);
  const cloudProgressExistsRef = useRef(false);
  const lastSyncedProgressHashRef = useRef<string>('');
  const pendingCloudWriteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    storiesRef.current = stories;
  }, [stories]);

  useEffect(() => {
    customImagesRef.current = customImages;
  }, [customImages]);

  useEffect(() => {
    loadAllCustomIllustrations().then((map) => {
      customImagesRef.current = map;
      setCustomImages(map);
      setCustomImagesLoaded(true);
    });
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveStoriesToLocal(stories);
  }, [stories]);

  const formatCloudSyncError = useCallback((err: unknown): string => {
    const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
    if (raw.includes('quota exceeded') || raw.includes('resource-exhausted')) {
      return '今日云端同步次数已达上限，当前学习记录仍安全保存在本机，明天自动恢复同步。';
    }
    if (raw.includes('permission-denied') || raw.includes('permission_denied')) {
      return '云端权限校验未通过，请重新登录 Google 账号后重试。';
    }
    if (raw.includes('offline') || raw.includes('network') || raw.includes('unavailable')) {
      return '网络连接不稳定，恢复网络后将自动继续同步云端。';
    }
    return '云端同步暂时异常，请点击重试。';
  }, []);

  // Automatically retry cloud sync when browser connectivity recovers
  useEffect(() => {
    if (!cloudUser || cloudSyncState !== 'error') return;
    const handleOnline = () => {
      setCloudRetryTick((tick) => tick + 1);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [cloudUser, cloudSyncState]);

  // Auth state observer
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (!user) {
        cloudHydratedRef.current = false;
        cloudProgressExistsRef.current = false;
        lastSyncedProgressHashRef.current = '';
        setCloudSyncState('signed-out');
        setCloudSyncError(null);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  // Initial lossless cloud hydration + real-time progress listener
  useEffect(() => {
    if (!authReady || !cloudUser) return;

    let cancelled = false;
    let unsubscribeSnapshot: (() => void) | null = null;
    const uid = cloudUser.uid;

    cloudHydratedRef.current = false;
    setCloudSyncState('connecting');
    setCloudSyncError(null);

    const hydrateCloud = async () => {
      try {
        await ensureUserProfileDocument(cloudUser);
        if (cancelled) return;

        const [cloudProgress, cloudStories] = await Promise.all([
          fetchCloudProgressOnce(uid),
          fetchCloudStoriesOnce(uid),
        ]);
        if (cancelled) return;

        const localProgress = progressRef.current;
        if (cloudProgress) {
          cloudProgressExistsRef.current = true;
          const merged = mergeProgressForFirstSync(localProgress, cloudProgress);
          const mergedHash = computeProgressSyncHash(merged);
          const cloudHash = computeProgressSyncHash(cloudProgress);

          lastSyncedProgressHashRef.current = mergedHash;
          setProgress(merged);

          if (mergedHash !== cloudHash) {
            setCloudSyncState('syncing');
            await saveCloudProgress(uid, merged, true);
          }
        } else {
          cloudProgressExistsRef.current = false;
          const localHash = computeProgressSyncHash(localProgress);
          if (!isProgressEmpty(localProgress)) {
            setCloudSyncState('syncing');
            await saveCloudProgress(uid, localProgress, false);
            cloudProgressExistsRef.current = true;
            lastSyncedProgressHashRef.current = localHash;
          } else {
            lastSyncedProgressHashRef.current = localHash;
          }
        }

        if (cancelled) return;

        // Merge cloud stories with local stories and backfill any local AI/settled stories
        const localStories = storiesRef.current;
        const cloudStoryIds = new Set(cloudStories.map((s) => s.id));
        const mergedStories = mergeStoryLibrary(
          [...cloudStories, ...localStories.filter((s) => shouldPersistStoryToCloud(s))],
          CURATED_BEDTIME_STORIES
        );
        setStories(mergedStories);

        const storiesToUpload = localStories
          .filter((s) => shouldPersistStoryToCloud(s) && !cloudStoryIds.has(s.id))
          .slice(0, 20);
        for (const story of storiesToUpload) {
          if (cancelled) return;
          await saveCloudStory(uid, story);
        }

        if (cancelled) return;

        // Subscribe to real-time updates from other devices (never write back inside onSnapshot)
        unsubscribeSnapshot = subscribeCloudProgress(
          uid,
          (incomingProgress) => {
            if (!incomingProgress) return;
            cloudProgressExistsRef.current = true;
            const incomingHash = computeProgressSyncHash(incomingProgress);
            if (incomingHash === lastSyncedProgressHashRef.current) return;
            lastSyncedProgressHashRef.current = incomingHash;
            setProgress(incomingProgress);
          },
          (err) => {
            setCloudSyncState('error');
            setCloudSyncError(formatCloudSyncError(err));
          }
        );

        cloudHydratedRef.current = true;
        setCloudSyncState('synced');
      } catch (err) {
        if (cancelled) return;
        setCloudSyncState('error');
        setCloudSyncError(formatCloudSyncError(err));
      }
    };

    void hydrateCloud();

    return () => {
      cancelled = true;
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
      }
      if (pendingCloudWriteTimerRef.current) {
        clearTimeout(pendingCloudWriteTimerRef.current);
        pendingCloudWriteTimerRef.current = null;
      }
    };
  }, [authReady, cloudUser, cloudRetryTick, formatCloudSyncError]);

  // Debounced cloud progress write on user changes (skips no-ops via hash)
  useEffect(() => {
    if (!authReady || !cloudUser || !cloudHydratedRef.current) return;

    const nextHash = computeProgressSyncHash(progress);
    if (nextHash === lastSyncedProgressHashRef.current) return;

    if (pendingCloudWriteTimerRef.current) {
      clearTimeout(pendingCloudWriteTimerRef.current);
    }

    const uid = cloudUser.uid;
    const snapshotToSave = progress;
    setCloudSyncState('syncing');

    pendingCloudWriteTimerRef.current = setTimeout(() => {
      pendingCloudWriteTimerRef.current = null;
      void saveCloudProgress(uid, snapshotToSave, cloudProgressExistsRef.current)
        .then(() => {
          cloudProgressExistsRef.current = true;
          lastSyncedProgressHashRef.current = nextHash;
          setCloudSyncState('synced');
          setCloudSyncError(null);
        })
        .catch((err) => {
          setCloudSyncState('error');
          setCloudSyncError(formatCloudSyncError(err));
        });
    }, 1200);

    return () => {
      if (pendingCloudWriteTimerRef.current) {
        clearTimeout(pendingCloudWriteTimerRef.current);
        pendingCloudWriteTimerRef.current = null;
      }
    };
  }, [authReady, cloudUser, progress, formatCloudSyncError]);

  const handleCloudSignIn = useCallback(async () => {
    setCloudSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setCloudBannerDismissed(false);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setCloudSyncError('浏览器拦截了登录弹窗，请允许弹窗后重试。');
        return;
      }
      setCloudSyncError('Google 登录未完成，请稍后重试。');
    }
  }, []);

  const handleCloudSignOut = useCallback(async () => {
    setCloudSyncError(null);
    try {
      await signOut(auth);
    } catch {
      setCloudSyncError('退出登录失败，请稍后重试。');
    }
  }, []);

  const handleRetryCloudSync = useCallback(() => {
    setCloudRetryTick((n) => n + 1);
  }, []);

  const syncStoryToCloudIfSignedIn = useCallback(
    (story: BedtimeStory) => {
      if (!cloudUser || !cloudHydratedRef.current) return;
      if (!shouldPersistStoryToCloud(story)) return;
      void saveCloudStory(cloudUser.uid, story).catch((err) => {
        setCloudSyncState('error');
        setCloudSyncError(formatCloudSyncError(err));
      });
    },
    [cloudUser, formatCloudSyncError]
  );

  const masteredRadicalsSet = useMemo(
    () => new Set(progress.masteredRadicals),
    [progress.masteredRadicals]
  );

  const tracedCharsSet = useMemo(
    () => new Set(progress.tracedChars),
    [progress.tracedChars]
  );

  const recognizedCharsSet = useMemo(
    () => new Set(progress.recognizedChars),
    [progress.recognizedChars]
  );

  const builtWordCharsSet = useMemo(
    () => new Set(progress.builtWordChars),
    [progress.builtWordChars]
  );

  const handleToggleMasteredRadical = useCallback((radicalId: number) => {
    setProgress((prev) => {
      const exists = prev.masteredRadicals.includes(radicalId);
      const nextList = exists
        ? prev.masteredRadicals.filter((id) => id !== radicalId)
        : [...prev.masteredRadicals, radicalId];
      return {
        ...prev,
        masteredRadicals: nextList,
        checkInDates: exists
          ? prev.checkInDates
          : recordActivityDate(prev.checkInDates, getTodayDateKey()),
      };
    });
  }, []);

  const handleToggleRecognizedChar = useCallback((char: string) => {
    setProgress((prev) => {
      const wasRecognized = prev.recognizedChars.includes(char);
      const nextRecognized = toggleRecognizedChar(prev.recognizedChars, char);
      const nextMemory = { ...(prev.charMemory ?? {}) };
      // Both marking known (mastered) and marking unknown clear stale consolidating/stuck records
      // so all modules immediately agree on the global known/unknown state.
      delete nextMemory[char];
      const nextMistakes = wasRecognized
        ? prev.mistakeChars
        : prev.mistakeChars.filter((c) => c !== char);
      return {
        ...prev,
        recognizedChars: nextRecognized,
        mistakeChars: nextMistakes,
        charMemory: nextMemory,
      };
    });
  }, []);

  const handleMarkRecognizedChar = useCallback((char: string) => {
    setProgress((prev) => {
      const nextMemory = { ...(prev.charMemory ?? {}) };
      delete nextMemory[char];
      return {
        ...prev,
        recognizedChars: batchUpdateRecognizedChars(prev.recognizedChars, [char], true),
        mistakeChars: prev.mistakeChars.filter((c) => c !== char),
        charMemory: nextMemory,
      };
    });
  }, []);

  const handleBatchRecognizeChars = useCallback((chars: string[], recognized: boolean) => {
    setProgress((prev) => {
      const nextMemory = { ...(prev.charMemory ?? {}) };
      const charSet = new Set(chars);
      for (const ch of chars) {
        delete nextMemory[ch];
      }
      return {
        ...prev,
        recognizedChars: batchUpdateRecognizedChars(prev.recognizedChars, chars, recognized),
        mistakeChars: recognized
          ? prev.mistakeChars.filter((c) => !charSet.has(c))
          : prev.mistakeChars,
        charMemory: nextMemory,
        checkInDates:
          recognized && chars.length > 0
            ? recordActivityDate(prev.checkInDates, getTodayDateKey())
            : prev.checkInDates,
      };
    });
  }, []);

  const handleBatchMasterRadicals = useCallback((radicalIds: number[], mastered: boolean) => {
    if (radicalIds.length === 0) return;
    setProgress((prev) => {
      const idSet = new Set(radicalIds);
      const nextList = mastered
        ? Array.from(new Set([...prev.masteredRadicals, ...radicalIds]))
        : prev.masteredRadicals.filter((id) => !idSet.has(id));
      return {
        ...prev,
        masteredRadicals: nextList,
        checkInDates: mastered
          ? recordActivityDate(prev.checkInDates, getTodayDateKey())
          : prev.checkInDates,
      };
    });
  }, []);

  const handleOpenPhotoRecognize = useCallback((hint: PhotoSheetHint = 'auto') => {
    setPhotoSheetHint(hint);
    setPhotoModalOpen(true);
  }, []);

  const handleClearAllRecognized = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      recognizedChars: [],
      mistakeChars: [],
      charMemory: {},
    }));
  }, []);

  const handleRecordBuiltWord = useCallback((char: string) => {
    setProgress((prev) => {
      const nextBuilt = recordBuiltWordChar(prev.builtWordChars, char);
      if (nextBuilt === prev.builtWordChars) return prev;
      return {
        ...prev,
        builtWordChars: nextBuilt,
        checkInDates: recordActivityDate(prev.checkInDates, getTodayDateKey()),
      };
    });
  }, []);

  const handleToggleReadingLearnedChar = useCallback((char: string) => {
    setProgress((prev) => toggleAppLearnedChar(prev, char, 'story', getTodayDateKey()));
  }, []);

  const handleToggleWorkshopLearnedChar = useCallback((char: string) => {
    setProgress((prev) => toggleAppLearnedChar(prev, char, 'practice', getTodayDateKey()));
  }, []);

  const handleReinforceHistoryChar = useCallback(
    (char: string, source: 'story' | 'cosmic' | 'practice') => {
      setProgress((prev) => recordAppLearnedChar(prev, char, source, getTodayDateKey()));
    },
    []
  );

  const handleFlagCharNeedsReview = useCallback((char: string) => {
    setProgress((prev) => flagCharNeedsReview(prev, char, getTodayDateKey()));
  }, []);

  const handleOpenStoryInReading = useCallback((storyId: string) => {
    setActiveStoryId(storyId);
    setReadingSubTab('bedtime');
    setActiveTab('reading');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenLearnedHistory = useCallback(() => {
    setOverviewSubTab('history');
    setActiveTab('overview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleMarkTraced = useCallback((char: string) => {
    setProgress((prev) => {
      const todayKey = getTodayDateKey();
      const learned = recordAppLearnedChar(prev, char, 'practice', todayKey);
      const nextTraced = learned.tracedChars.includes(char)
        ? learned.tracedChars
        : [...learned.tracedChars, char];
      return {
        ...learned,
        tracedChars: nextTraced,
        checkInDates: recordActivityDate(learned.checkInDates, todayKey),
      };
    });
  }, []);

  const handleUpdateSettings = useCallback(
    (patch: Partial<Pick<LearningProgress, 'speechRate' | 'gridStyle'>>) => {
      setProgress((prev) => ({ ...prev, ...patch }));
      if (patch.gridStyle) {
        setPrintConfig((prev) => ({ ...prev, gridStyle: patch.gridStyle! }));
      }
    },
    []
  );

  const handlePracticeChar = useCallback((char: string, radicalId: number) => {
    setPracticeChar(char);
    setPracticeRadicalId(radicalId);
    setWorkshopSubTab('practice');
    setActiveTab('workshop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateTab = useCallback((tab: AppTab, subTab?: string) => {
    setActiveTab(tab);
    if (tab === 'overview' && (subTab === 'roadmap' || subTab === 'history' || subTab === 'pedagogy')) {
      setOverviewSubTab(subTab);
    } else if (
      tab === 'reading' &&
      (subTab === 'bedtime' || subTab === 'radical-reading' || subTab === 'chants')
    ) {
      setReadingSubTab(subTab);
    } else if (tab === 'workshop' && (subTab === 'wordbuilder' || subTab === 'practice')) {
      setWorkshopSubTab(subTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToRadical = useCallback((radicalId: number, openReading = false) => {
    setSelectedReadingRadicalId(radicalId);
    setFocusRadicalState((prev) => ({
      id: radicalId,
      openReading,
      signal: prev.signal + 1,
    }));
    setActiveTab('radicals');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToDailyMethod = useCallback((method: CharacterLearningMethod) => {
    setDailyMethodState((prev) => ({
      method,
      signal: prev.signal + 1,
    }));
    setActiveTab('daily300');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenPedagogyCenter = useCallback(() => {
    setOverviewSubTab('pedagogy');
    setActiveTab('overview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSpeakText = useCallback(
    (text: string) => {
      speakChinese(text, progress.speechRate);
    },
    [progress.speechRate]
  );

  const handleOpenPrintSingleRadical = useCallback(
    (radicalId: number) => {
      setPrintConfig((prev) => ({
        ...prev,
        scope: 'single-radical',
        radicalId,
        skipRecognized: prev.skipRecognized ?? true,
        gridStyle: progress.gridStyle,
      }));
      setPrintOpen(true);
    },
    [progress.gridStyle]
  );

  const handleOpenPrintDaily300 = useCallback(
    (dailyTheme: DailyTheme | 'all' | 'unknown' | 'unmastered', skipRecognized = false) => {
      setPrintConfig((prev) => ({
        ...prev,
        scope: 'daily-300',
        dailyTheme,
        skipRecognized,
        gridStyle: progress.gridStyle,
      }));
      setPrintOpen(true);
    },
    [progress.gridStyle]
  );

  const handleOpenPrintChants = useCallback(() => {
    setPrintConfig((prev) => ({
      ...prev,
      scope: 'chants',
      gridStyle: progress.gridStyle,
    }));
    setPrintOpen(true);
  }, [progress.gridStyle]);

  const handleOpenPrintCheckIn = useCallback(
    (pack: CheckInPosterPack = 'all') => {
      setPrintConfig((prev) => ({
        ...prev,
        scope: 'checkin-posters',
        checkInPack: pack,
        checkInTheme: prev.checkInTheme ?? 'storybook-color',
        checkInShowPinyin: prev.checkInShowPinyin ?? true,
        checkInSyncProgress: prev.checkInSyncProgress ?? true,
        gridStyle: progress.gridStyle,
      }));
      setPrintOpen(true);
    },
    [progress.gridStyle]
  );

  const handleOpenPrintWordBuilder = useCallback(
    (familyId: string) => {
      setPrintConfig((prev) => ({
        ...prev,
        scope: 'word-builder-game',
        wordBuilderFamilyId: familyId,
        wordBuilderRange: 'single-family',
        wordBuilderStyle: 'both',
        skipRecognized: false,
        hideCardAnswers: false,
        gridStyle: progress.gridStyle,
      }));
      setPrintOpen(true);
    },
    [progress.gridStyle]
  );

  const handleRegenerateImage = useCallback(
    async (radical: RadicalItem, slot: 'origin' | 'scene') => {
      const key = makeIllustrationKey(radical.id, slot);
      setGeneratingMap((prev) => ({ ...prev, [key]: true }));
      setImageErrorMap((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });

      try {
        const imageUrl = await requestAiIllustration({
          radical: radical.symbol,
          name: radical.name,
          meaningTag: radical.meaningTag,
          story: radical.story,
          slot,
          cacheKey: key,
          force: true,
        });
        customImagesRef.current = { ...customImagesRef.current, [key]: imageUrl };
        setCustomImages((prev) => ({ ...prev, [key]: imageUrl }));
        void cacheIllustrationBackup(key, imageUrl);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : '插画生成失败';
        setImageErrorMap((prev) => ({ ...prev, [key]: message }));
      } finally {
        setGeneratingMap((prev) => ({ ...prev, [key]: false }));
      }
    },
    []
  );

  const handleResetImage = useCallback(async (radicalId: number, slot: 'origin' | 'scene') => {
    const key = makeIllustrationKey(radicalId, slot);
    await deleteCustomIllustration(key);
    const nextRef = { ...customImagesRef.current };
    delete nextRef[key];
    customImagesRef.current = nextRef;
    setCustomImages((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleOpenPrintStory = useCallback(
    (storyId: string) => {
      setPrintConfig((prev) => ({
        ...prev,
        scope: 'bedtime-story',
        storyId,
        storyPrintLayout: prev.storyPrintLayout ?? 'storybook',
        gridStyle: progress.gridStyle,
      }));
      setPrintOpen(true);
    },
    [progress.gridStyle]
  );

  const handleGenerateStory = useCallback(
    async (params: {
      targetChars: CharacterItem[];
      knownChars: string[];
      theme: StoryTheme;
      reviewChars?: string[];
      newChars?: string[];
      issueNumber?: number;
      openPrintAfter?: boolean;
    }) => {
      setGeneratingStory(true);
      setStoryError(null);
      try {
        const rawCreated = await requestAiBedtimeStory({
          targetChars: params.targetChars.map((item) => ({
            char: item.char,
            pinyin: item.pinyin,
            word: item.word,
            mnemonic: item.mnemonic,
          })),
          knownChars: params.knownChars,
          theme: params.theme,
        });
        const created: BedtimeStory = {
          ...rawCreated,
          ...(params.reviewChars && params.reviewChars.length > 0
            ? { reviewChars: params.reviewChars }
            : {}),
          ...(params.newChars && params.newChars.length > 0 ? { newChars: params.newChars } : {}),
          ...(typeof params.issueNumber === 'number' ? { issueNumber: params.issueNumber } : {}),
        };
        setStories((prev) => [created, ...prev]);
        setActiveStoryId(created.id);
        syncStoryToCloudIfSignedIn(created);
        setProgress((prev) => ({
          ...prev,
          checkInDates: recordActivityDate(prev.checkInDates, getTodayDateKey()),
        }));
        if (params.openPrintAfter) {
          setPrintConfig((prev) => ({
            ...prev,
            scope: 'bedtime-story',
            storyId: created.id,
            storyPrintLayout: prev.storyPrintLayout ?? 'storybook',
            gridStyle: progress.gridStyle,
          }));
          setPrintOpen(true);
        }
      } catch (err: unknown) {
        setStoryError(err instanceof Error ? err.message : '短文生成失败，请稍后重试。');
      } finally {
        setGeneratingStory(false);
      }
    },
    [progress.gridStyle, syncStoryToCloudIfSignedIn]
  );

  const handleSettleStory = useCallback(
    (storyId: string, coreChars: string[], stuckChars: string[]): StorySettlementSummary => {
      const todayKey = getTodayDateKey();
      const existingStory = stories.find((s) => s.id === storyId);
      const isResettlement = Boolean(existingStory?.settledAt);
      const { nextProgress, summary } = settleCompletedStory(
        progress,
        coreChars,
        stuckChars,
        todayKey,
        {
          isResettlement,
          existingIssueNumber: existingStory?.issueNumber,
          previouslySettledChars: existingStory?.settledChars,
          previouslyStuckChars: existingStory?.stuckChars,
        }
      );
      setProgress(nextProgress);
      const updatedStoryForCloud: BedtimeStory | null = existingStory
        ? {
            ...existingStory,
            issueNumber: existingStory.issueNumber ?? summary.issueNumber,
            settledAt: existingStory.settledAt ?? todayKey,
            settledChars: summary.defaultRecognizedChars,
            stuckChars: summary.stuckChars,
            completedChecks: {
              fingerRead: true,
              spottedChars: true,
              retold: true,
            },
          }
        : null;
      setStories((prev) =>
        prev.map((story) =>
          story.id === storyId
            ? {
                ...story,
                issueNumber: story.issueNumber ?? summary.issueNumber,
                settledAt: story.settledAt ?? todayKey,
                settledChars: summary.defaultRecognizedChars,
                stuckChars: summary.stuckChars,
                completedChecks: {
                  fingerRead: true,
                  spottedChars: true,
                  retold: true,
                },
              }
            : story
        )
      );
      if (updatedStoryForCloud) {
        syncStoryToCloudIfSignedIn(updatedStoryForCloud);
      }
      return summary;
    },
    [progress, stories, syncStoryToCloudIfSignedIn]
  );

  const handleGenerateAiRadicalStory = useCallback(
    async (radical: RadicalItem) => {
      setGeneratingStory(true);
      setStoryError(null);
      setLastGeneratedRadicalStoryTitle(null);
      try {
        const radicalChars = getCharactersForRadical(radical.id);
        const unknownOnly = radicalChars.filter((c) => !recognizedCharsSet.has(c.char));
        const pickedTargets = (
          unknownOnly.length > 0
            ? unknownOnly.slice(0, 5)
            : radicalChars.length > 0
              ? radicalChars.slice(0, 5)
              : radical.examples.map((ex) => ({
                  char: ex.char,
                  pinyin: ex.pinyin,
                  word: ex.word,
                  mnemonic: `${radical.symbol}（${radical.meaningTag}）· 词：${ex.word}`,
                }))
        ).slice(0, 5);

        const knownSupport = pickKnownSupportVocabulary(
          DAILY_800_CHARACTERS,
          recognizedCharsSet,
          55
        );

        const created = await requestAiBedtimeStory({
          targetChars: pickedTargets.map((item) => ({
            char: item.char,
            pinyin: item.pinyin,
            word: item.word,
            mnemonic: item.mnemonic,
          })),
          knownChars: knownSupport,
          theme: 'warm-daily',
          focusRadical: {
            id: radical.id,
            symbol: radical.symbol,
            name: radical.name,
            meaningTag: radical.meaningTag,
          },
        });

        setStories((prev) => [created, ...prev]);
        setActiveStoryId(created.id);
        setLastGeneratedRadicalStoryTitle(created.title);
        syncStoryToCloudIfSignedIn(created);
        setProgress((prev) => ({
          ...prev,
          checkInDates: recordActivityDate(prev.checkInDates, getTodayDateKey()),
        }));
      } catch (err: unknown) {
        setStoryError(
          err instanceof Error ? err.message : '偏旁绘本故事生成失败，请稍后重试。'
        );
      } finally {
        setGeneratingStory(false);
      }
    },
    [recognizedCharsSet, syncStoryToCloudIfSignedIn]
  );

  const handleGenerateStoryIllustration = useCallback(async (story: BedtimeStory) => {
    const key = makeStoryIllustrationKey(story.id);
    setGeneratingMap((prev) => ({ ...prev, [key]: true }));
    setImageErrorMap((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    try {
      const imageUrl = await requestAiStoryIllustration({
        title: story.title,
        theme: story.theme,
        illustrationPrompt: story.illustrationPrompt,
        storyExcerpt: story.sentences.map((s) => s.text).join(''),
        cacheKey: key,
        force: true,
      });
      customImagesRef.current = { ...customImagesRef.current, [key]: imageUrl };
      setCustomImages((prev) => ({ ...prev, [key]: imageUrl }));
      void cacheIllustrationBackup(key, imageUrl);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '绘本插图生成失败';
      setImageErrorMap((prev) => ({ ...prev, [key]: message }));
    } finally {
      setGeneratingMap((prev) => ({ ...prev, [key]: false }));
    }
  }, []);

  const handleResetStoryIllustration = useCallback(async (storyId: string) => {
    const key = makeStoryIllustrationKey(storyId);
    await deleteCustomIllustration(key);
    const nextRef = { ...customImagesRef.current };
    delete nextRef[key];
    customImagesRef.current = nextRef;
    setCustomImages((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleEnsureCharPictograph = useCallback(
    async (
      char: string,
      options?: {
        force?: boolean;
        pinyin?: string;
        sentences?: StorySentence[];
        vocabulary?: StoryVocabularyItem[];
      }
    ): Promise<{ ok: boolean; fatal?: boolean }> => {
      const key = makeCharPictographKey(char);
      if (!options?.force && customImagesRef.current[key]) {
        return { ok: true };
      }
      if (inFlightCharPictosRef.current.has(key)) {
        return { ok: true };
      }

      inFlightCharPictosRef.current.add(key);
      setGeneratingMap((prev) => ({ ...prev, [key]: true }));
      setImageErrorMap((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });

      try {
        const guide = buildStoryCharFourDimGuide(char, {
          pinyin: options?.pinyin,
          sentences: options?.sentences,
          vocabulary: options?.vocabulary,
        });
        const imageUrl = await requestAiCharPictograph({
          char: guide.char,
          word: guide.meaning.word,
          radicalSymbol: guide.shape.radicalSymbol,
          radicalName: guide.shape.radicalName,
          meaningTag: guide.meaning.radicalMeaning || guide.meaning.word,
          visualCue: guide.visual.aiPromptHint,
          cacheKey: key,
          force: Boolean(options?.force),
        });
        customImagesRef.current = { ...customImagesRef.current, [key]: imageUrl };
        setCustomImages((prev) => ({ ...prev, [key]: imageUrl }));
        void cacheIllustrationBackup(key, imageUrl);
        return { ok: true };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : '形象画绘制失败';
        const fatal =
          message.includes('配额') ||
          message.includes('API Key') ||
          message.includes('权限') ||
          message.includes('429') ||
          message.includes('503');
        if (options?.force) {
          setImageErrorMap((prev) => ({ ...prev, [key]: message }));
        }
        return { ok: false, fatal };
      } finally {
        inFlightCharPictosRef.current.delete(key);
        setGeneratingMap((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    },
    []
  );

  const handleToggleStoryChecklist = useCallback(
    (storyId: string, key: keyof StoryChecklist) => {
      const currentStory = storiesRef.current.find((s) => s.id === storyId);
      const updatedStoryForCloud = currentStory
        ? toggleStoryChecklistItem(currentStory, key)
        : null;
      setStories((prev) =>
        prev.map((story) =>
          story.id === storyId ? toggleStoryChecklistItem(story, key) : story
        )
      );
      if (updatedStoryForCloud) {
        syncStoryToCloudIfSignedIn(updatedStoryForCloud);
      }
      setProgress((prev) => ({
        ...prev,
        checkInDates: recordActivityDate(prev.checkInDates, getTodayDateKey()),
      }));
    },
    [syncStoryToCloudIfSignedIn]
  );

  const handleDeleteStory = useCallback(
    async (storyId: string) => {
      const targetStory = storiesRef.current.find((s) => s.id === storyId);
      const key = makeStoryIllustrationKey(storyId);
      await deleteCustomIllustration(key);
      const nextRef = { ...customImagesRef.current };
      delete nextRef[key];
      customImagesRef.current = nextRef;
      setCustomImages((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setStories((prev) => {
        const remaining = prev.filter((s) => s.id !== storyId);
        if (activeStoryId === storyId) {
          setActiveStoryId(remaining[0]?.id ?? '');
        }
        return remaining;
      });
      if (cloudUser && cloudHydratedRef.current && targetStory?.source === 'ai') {
        void deleteCloudStory(cloudUser.uid, storyId).catch((err) => {
          setCloudSyncState('error');
          setCloudSyncError(formatCloudSyncError(err));
        });
      }
    },
    [activeStoryId, cloudUser, formatCloudSyncError]
  );

  const handleCompleteCosmicSession = useCallback(
    (cleanChars: string[], struggledChars: string[]) => {
      setProgress((prev) =>
        applyCosmicSessionToProgress(prev, cleanChars, struggledChars)
      );
    },
    []
  );

  if (activeTab === 'cosmic' && activeGameMode === 'cosmic') {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-screen bg-[#06091A] text-white flex items-center justify-center text-sm">
            正在进入星际识字舱…
          </div>
        }
      >
        <CosmicLiteracyGame
          progress={progress}
          onExit={() => {
            setActiveGameMode('hub');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onCompleteSession={handleCompleteCosmicSession}
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'cosmic' && activeGameMode === 'fishing') {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-screen bg-[#062947] text-white flex items-center justify-center text-sm">
            正在潜入海底抓鱼海域…
          </div>
        }
      >
        <OceanFishingGame
          progress={progress}
          onExit={() => {
            setActiveGameMode('hub');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSwitchToCosmic={() => setActiveGameMode('cosmic')}
          onCompleteSession={handleCompleteCosmicSession}
        />
      </React.Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract (hidden during print) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
              setOverviewSubTab('roadmap');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg font-extrabold tracking-tight text-[#157A6E] whitespace-nowrap shrink-0"
          >
            字趣启蒙
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="主导航"
            className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id === 'cosmic') setActiveGameMode('hub');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#157A6E] font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#157A6E]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Cloud Account + Primary Print Action */}
          <div className="flex items-center gap-2 shrink-0">
            <CloudAccountMenu
              authReady={authReady}
              user={cloudUser}
              syncState={cloudSyncState}
              syncError={cloudSyncError}
              onSignIn={handleCloudSignIn}
              onSignOut={handleCloudSignOut}
              onRetrySync={handleRetryCloudSync}
            />
            <button
              type="button"
              onClick={() => {
                setPrintConfig((prev) => ({
                  ...prev,
                  scope:
                    activeTab === 'overview'
                      ? 'checkin-posters'
                      : activeTab === 'daily300'
                        ? 'daily-300'
                        : activeTab === 'reading'
                          ? readingSubTab === 'chants'
                            ? 'chants'
                            : 'bedtime-story'
                          : activeTab === 'workshop'
                            ? workshopSubTab === 'wordbuilder'
                              ? 'word-builder-game'
                              : 'single-radical'
                            : 'all-radicals',
                  storyId: activeStoryId || prev.storyId,
                  dailyTheme: progress.recognizedChars.length > 0 ? 'unknown' : prev.dailyTheme,
                  gridStyle: progress.gridStyle,
                }));
                setPrintOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>打印中心</span>
            </button>
          </div>
        </div>

        {/* Compact Mobile Tab Strip (< md) */}
        <nav
          aria-label="移动端主导航"
          className="md:hidden border-t border-slate-100 px-2 py-1.5 flex items-center justify-between gap-0.5 overflow-x-auto bg-white"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'cosmic') setActiveGameMode('hub');
                }}
                className={`px-2 py-1.5 rounded-md text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-teal-50 text-[#157A6E] font-semibold' : 'text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Workspace (hidden during print when PrintStudioModal is active) */}
      <main
        className={`flex-1 mx-auto w-full max-w-[1200px] px-4 sm:px-6 py-6 sm:py-8 ${
          printOpen ? 'no-print' : ''
        }`}
      >
        {authReady && !cloudUser && !cloudBannerDismissed && progress.recognizedChars.length > 0 && (
          <div
            data-testid="cloud-backup-banner"
            className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/75 px-4 py-2.5 text-xs sm:text-sm text-teal-950"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Cloud className="h-4 w-4 text-[#157A6E] shrink-0" />
              <span>
                当前已记录 <strong className="tabular-nums">{progress.recognizedChars.length}</strong> 个已认字（仅存本机浏览器）· 登录 Google 账号即可永久保存并跨设备同步
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCloudSignIn()}
                className="rounded-lg bg-[#157A6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5E55] transition-colors cursor-pointer"
              >
                立即登录保存
              </button>
              <button
                type="button"
                onClick={() => setCloudBannerDismissed(true)}
                aria-label="关闭云端备份提示"
                className="rounded-md p-1 text-teal-700 hover:bg-teal-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewHubView
            subTab={overviewSubTab}
            onChangeSubTab={setOverviewSubTab}
            progress={progress}
            stories={stories}
            onNavigateTab={handleNavigateTab}
            onJumpToRadical={handleJumpToRadical}
            onJumpToDailyMethod={handleJumpToDailyMethod}
            onPracticeChar={handlePracticeChar}
            onToggleRecognized={handleToggleRecognizedChar}
            onMarkRecognized={handleMarkRecognizedChar}
            onReinforceChar={handleReinforceHistoryChar}
            onFlagNeedsReview={handleFlagCharNeedsReview}
            onOpenStory={handleOpenStoryInReading}
            onSpeakText={handleSpeakText}
            onOpenScreener={() => setScreenerOpen(true)}
            onOpenPhotoRecognize={() => handleOpenPhotoRecognize('auto')}
            onOpenPrintCheckIn={() => handleOpenPrintCheckIn('all')}
            onOpenPrintStory={(storyId) => handleOpenPrintStory(storyId)}
            activeStoryId={activeStoryId}
          />
        )}

        {activeTab === 'radicals' && (
          <RadicalsView
            progress={progress}
            gridStyle={progress.gridStyle}
            masteredRadicals={masteredRadicalsSet}
            tracedChars={tracedCharsSet}
            recognizedChars={recognizedCharsSet}
            customImages={customImages}
            generatingMap={generatingMap}
            imageErrorMap={imageErrorMap}
            focusRadicalId={focusRadicalState.id}
            focusRadicalReading={focusRadicalState.openReading}
            focusRadicalSignal={focusRadicalState.signal}
            generatingRadicalStory={generatingStory}
            radicalStoryError={storyError}
            lastGeneratedStoryTitle={lastGeneratedRadicalStoryTitle}
            onToggleMastered={handleToggleMasteredRadical}
            onToggleRecognized={handleToggleRecognizedChar}
            onOpenScreener={() => setScreenerOpen(true)}
            onOpenPhotoRecognize={() => handleOpenPhotoRecognize('radicals-80')}
            onSpeakText={handleSpeakText}
            onPracticeChar={handlePracticeChar}
            onPrintSingleRadical={handleOpenPrintSingleRadical}
            onOpenPrintCheckIn={() => handleOpenPrintCheckIn('radicals-80')}
            onDownloadAllRadicals={() => setBulkDownloadOpen(true)}
            onRegenerateImage={handleRegenerateImage}
            onResetImage={handleResetImage}
            onGenerateAiRadicalStory={handleGenerateAiRadicalStory}
            onOpenBedtimeStory={() => {
              setReadingSubTab('bedtime');
              setActiveTab('reading');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPedagogyCenter={handleOpenPedagogyCenter}
          />
        )}

        {activeTab === 'daily300' && (
          <Daily300View
            gridStyle={progress.gridStyle}
            tracedChars={tracedCharsSet}
            recognizedChars={recognizedCharsSet}
            progress={progress}
            focusUnknownSignal={focusUnknownSignal}
            initialMethod={dailyMethodState.method}
            methodSignal={dailyMethodState.signal}
            onToggleRecognized={handleToggleRecognizedChar}
            onOpenScreener={() => setScreenerOpen(true)}
            onOpenPhotoRecognize={handleOpenPhotoRecognize}
            onSpeakText={handleSpeakText}
            onPracticeChar={handlePracticeChar}
            onJumpToRadical={(rid) => handleJumpToRadical(rid, false)}
            onOpenPrintDaily300={handleOpenPrintDaily300}
            onOpenPrintCheckIn={() => handleOpenPrintCheckIn('all')}
            onOpenLearnedHistory={handleOpenLearnedHistory}
            onOpenPedagogyCenter={handleOpenPedagogyCenter}
          />
        )}

        {activeTab === 'reading' && (
          <ReadingHubView
            subTab={readingSubTab}
            onChangeSubTab={setReadingSubTab}
            progress={progress}
            speechRate={progress.speechRate}
            stories={stories}
            activeStoryId={activeStoryId}
            selectedReadingRadicalId={selectedReadingRadicalId}
            onSelectReadingRadicalId={setSelectedReadingRadicalId}
            recognizedChars={recognizedCharsSet}
            masteredRadicals={masteredRadicalsSet}
            customImages={customImages}
            customImagesLoaded={customImagesLoaded}
            generatingStory={generatingStory}
            storyError={storyError}
            lastGeneratedRadicalStoryTitle={lastGeneratedRadicalStoryTitle}
            generatingIllustMap={generatingMap}
            illustErrorMap={imageErrorMap}
            onSelectStory={setActiveStoryId}
            onGenerateStory={handleGenerateStory}
            onSettleStory={handleSettleStory}
            onGenerateAiRadicalStory={handleGenerateAiRadicalStory}
            onGenerateIllustration={handleGenerateStoryIllustration}
            onResetIllustration={handleResetStoryIllustration}
            onEnsureCharPictograph={handleEnsureCharPictograph}
            onToggleChecklist={handleToggleStoryChecklist}
            onDeleteStory={handleDeleteStory}
            onToggleRecognized={handleToggleReadingLearnedChar}
            onMarkRecognized={handleMarkRecognizedChar}
            onToggleMasteredRadical={handleToggleMasteredRadical}
            onJumpToRadical={handleJumpToRadical}
            onOpenScreener={() => setScreenerOpen(true)}
            onPracticeChar={handlePracticeChar}
            onSpeakText={handleSpeakText}
            onOpenPrintStory={handleOpenPrintStory}
            onOpenPrintChants={handleOpenPrintChants}
            onOpenPedagogyCenter={handleOpenPedagogyCenter}
          />
        )}

        {activeTab === 'workshop' && (
          <WorkshopHubView
            subTab={workshopSubTab}
            onChangeSubTab={setWorkshopSubTab}
            activeChar={practiceChar}
            activeRadicalId={practiceRadicalId}
            progress={progress}
            builtWordChars={builtWordCharsSet}
            recognizedChars={recognizedCharsSet}
            tracedChars={tracedCharsSet}
            onRecordBuiltWord={handleRecordBuiltWord}
            onToggleRecognized={handleToggleWorkshopLearnedChar}
            onMarkRecognized={handleMarkRecognizedChar}
            onMarkTraced={handleMarkTraced}
            onSelectPracticeChar={(ch, rId) => {
              setPracticeChar(ch);
              setPracticeRadicalId(rId);
            }}
            onPracticeChar={handlePracticeChar}
            onSpeakText={handleSpeakText}
            onOpenScreener={() => setScreenerOpen(true)}
            onOpenPrintWordBuilder={handleOpenPrintWordBuilder}
            onUpdateSettings={handleUpdateSettings}
            onImportProgress={(next) => setProgress(next)}
            onOpenPedagogyCenter={handleOpenPedagogyCenter}
          />
        )}

        {activeTab === 'cosmic' && activeGameMode === 'hub' && (
          <GamesHubView
            progress={progress}
            onLaunchOceanFishing={() => setActiveGameMode('fishing')}
            onLaunchCosmicGame={() => setActiveGameMode('cosmic')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer (hidden in print) */}
      <footer className="no-print border-t border-slate-200 bg-white mt-10">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span>
              字趣启蒙 · 参考发明专利 CN101441821A《汉字结构快速识字法》与六大字理学习法构建
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleOpenPedagogyCenter}
              className="font-semibold text-[#157A6E] hover:underline cursor-pointer"
            >
              查看专利与教学理念专栏
            </button>
          </div>
          <p className="tabular-nums">
            {cloudUser ? '已云端永久保存' : '仅存本机'}：{progress.masteredRadicals.length}/80 偏旁 · 已认识 {progress.recognizedChars.length} 字 · 已拼字 {progress.builtWordChars.length} 字
          </p>
        </div>
      </footer>

      {/* Quick Known-Character Screener Modal */}
      <KnownCharsScreenerModal
        isOpen={screenerOpen}
        recognizedChars={recognizedCharsSet}
        charMemory={progress.charMemory}
        onToggleRecognized={handleToggleRecognizedChar}
        onBatchRecognize={handleBatchRecognizeChars}
        onClearAllRecognized={handleClearAllRecognized}
        onSpeakText={handleSpeakText}
        onClose={() => setScreenerOpen(false)}
        onSwitchToPhotoRecognize={() => {
          setScreenerOpen(false);
          handleOpenPhotoRecognize('auto');
        }}
        onFinishFocusUnknown={() => {
          setFocusUnknownSignal((n) => n + 1);
          setActiveTab('daily300');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* AI Photo Sheet Recognition Modal */}
      <PhotoRecognizeModal
        isOpen={photoModalOpen}
        initialSheetHint={photoSheetHint}
        recognizedChars={recognizedCharsSet}
        masteredRadicals={masteredRadicalsSet}
        onBatchRecognizeChars={handleBatchRecognizeChars}
        onBatchMasterRadicals={handleBatchMasterRadicals}
        onClose={() => setPhotoModalOpen(false)}
        onFinishFocusUnknown={() => {
          setFocusUnknownSignal((n) => n + 1);
          setActiveTab('daily300');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* A4 Print Studio Modal */}
      <PrintStudioModal
        isOpen={printOpen}
        initialConfig={printConfig}
        masteredRadicals={masteredRadicalsSet}
        tracedChars={tracedCharsSet}
        recognizedChars={recognizedCharsSet}
        charMemory={progress.charMemory}
        customImages={customImages}
        stories={stories}
        onDownloadAllRadicals={() => setBulkDownloadOpen(true)}
        onClose={() => setPrintOpen(false)}
      />

      {/* One-Click All-80-Radicals Printable Materials ZIP Packager */}
      <RadicalBulkDownloadModal
        isOpen={bulkDownloadOpen}
        progress={progress}
        gridStyle={progress.gridStyle}
        masteredRadicals={masteredRadicalsSet}
        recognizedChars={recognizedCharsSet}
        customImages={customImages}
        onClose={() => setBulkDownloadOpen(false)}
      />
    </div>
  );
}

