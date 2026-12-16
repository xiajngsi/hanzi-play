import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DAILY_800_CHARACTERS, DAILY_800_GROUPS } from '../data/characters300';
import type { CharacterItem } from '../types/literacy';
import {
  extractUniqueCjkChars,
  mergeRecognitionResults,
  type NormalizedPhotoRecognition,
  type PhotoMarkRule,
  type PhotoSheetHint,
} from '../utils/photoRecognitionEngine';
import {
  preparePhotoForUpload,
  requestPhotoSheetRecognition,
} from '../services/photoRecognitionClient';

interface UploadedPhoto {
  id: string;
  name: string;
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  previewUnsupported?: boolean;
}

interface PhotoRecognizeModalProps {
  isOpen: boolean;
  initialSheetHint?: PhotoSheetHint;
  recognizedChars: Set<string>;
  masteredRadicals: Set<number>;
  onBatchRecognizeChars: (chars: string[], recognized: boolean) => void;
  onBatchMasterRadicals: (radicalIds: number[], mastered: boolean) => void;
  onClose: () => void;
  onFinishFocusUnknown: () => void;
}

const MARK_RULE_OPTIONS: Array<{
  id: PhotoMarkRule;
  title: string;
  badge?: string;
  desc: string;
}> = [
  {
    id: 'marked-as-known',
    title: '打勾 / 画圈 / 涂色 / 贴纸 = 已认识',
    badge: '推荐',
    desc: '适合把孩子认出来的字打勾、画圈、涂星星或贴上小贴纸',
  },
  {
    id: 'marked-as-unknown',
    title: '划圈 / 打叉的 = 还不认识',
    desc: '只标出少数不会的生字，选好对应分组后其余字自动标为已认识',
  },
  {
    id: 'all-visible-as-known',
    title: '照片里拍到的字 = 全部已认识',
    desc: '适合单独拍下已学完的字卡、单页字表直接一键录入',
  },
];

export const PhotoRecognizeModal: React.FC<PhotoRecognizeModalProps> = ({
  isOpen,
  initialSheetHint = 'auto',
  recognizedChars,
  masteredRadicals,
  onBatchRecognizeChars,
  onBatchMasterRadicals,
  onClose,
  onFinishFocusUnknown,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<'upload' | 'review' | 'done'>('upload');
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [markRule, setMarkRule] = useState<PhotoMarkRule>('marked-as-known');
  const [sheetHint, setSheetHint] = useState<PhotoSheetHint>(initialSheetHint);

  const [preparingText, setPreparingText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isPreparing = preparingText.length > 0;

  const [result, setResult] = useState<NormalizedPhotoRecognition | null>(null);
  const [selectedChars, setSelectedChars] = useState<Set<string>>(() => new Set());
  const [selectedRadicalIds, setSelectedRadicalIds] = useState<Set<number>>(() => new Set());
  const [manualInput, setManualInput] = useState('');
  const [manualChars, setManualChars] = useState<string[]>([]);
  const [previewPhotoIdx, setPreviewPhotoIdx] = useState<number | null>(null);

  const [savedSummary, setSavedSummary] = useState<{
    newlyAddedChars: number;
    totalConfirmedChars: number;
    newlyAddedRadicals: number;
    totalConfirmedRadicals: number;
  } | null>(null);

  const charCatalogMap = useMemo(() => {
    const map = new Map<string, CharacterItem>();
    for (const item of DAILY_800_CHARACTERS) {
      map.set(item.char, item);
    }
    return map;
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSheetHint(initialSheetHint);
      setErrorMsg(null);
    }
  }, [isOpen, initialSheetHint]);

  const recognizedInDailyCount = useMemo(
    () => DAILY_800_CHARACTERS.filter((c) => recognizedChars.has(c.char)).length,
    [recognizedChars]
  );

  // Combine AI matchedChars + extraChars + parent-added manualChars without duplicates
  const reviewCharList = useMemo(() => {
    if (!result) return [];
    const seen = new Set<string>();
    const list: Array<{
      char: string;
      pinyin?: string;
      rank?: number;
      source: 'ai' | 'manual';
      alreadyKnown: boolean;
    }> = [];

    for (const item of result.matchedChars) {
      if (seen.has(item.char)) continue;
      seen.add(item.char);
      list.push({
        char: item.char,
        pinyin: item.pinyin,
        rank: item.rank,
        source: 'ai',
        alreadyKnown: recognizedChars.has(item.char),
      });
    }
    for (const ch of result.extraChars) {
      if (seen.has(ch)) continue;
      seen.add(ch);
      list.push({
        char: ch,
        source: 'ai',
        alreadyKnown: recognizedChars.has(ch),
      });
    }
    for (const ch of manualChars) {
      if (seen.has(ch)) continue;
      seen.add(ch);
      const catalogItem = charCatalogMap.get(ch);
      list.push({
        char: ch,
        pinyin: catalogItem?.pinyin,
        rank: catalogItem?.rank,
        source: 'manual',
        alreadyKnown: recognizedChars.has(ch),
      });
    }
    return list;
  }, [result, manualChars, recognizedChars, charCatalogMap]);

  const reviewStats = useMemo(() => {
    let newlyDetected = 0;
    let alreadyInSystem = 0;
    for (const item of reviewCharList) {
      if (item.alreadyKnown) {
        alreadyInSystem += 1;
      } else {
        newlyDetected += 1;
      }
    }
    const uncertainCount = result?.uncertainChars.length ?? 0;
    const radicalCount = result?.matchedRadicals.length ?? 0;
    return { newlyDetected, alreadyInSystem, uncertainCount, radicalCount };
  }, [reviewCharList, result]);

  if (!isOpen) return null;

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/') || /\.(heic|heif|jpg|jpeg|png|webp)$/i.test(f.name));
    if (files.length === 0) {
      setErrorMsg('请选择 JPG、PNG、WEBP 或 HEIC 格式的清晰照片。');
      return;
    }

    setErrorMsg(null);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setPreparingText(
          files.length > 1
            ? `正在转换并压缩照片（第 ${i + 1} / ${files.length} 张：${file.name || '照片'}）…`
            : `正在转换并压缩照片（${file.name || '照片'}）…`
        );
        const res = await preparePhotoForUpload(file);
        const item: UploadedPhoto = {
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name || '拍照上传.jpg',
          ...res,
        };
        setPhotos((prev) => [...prev, item]);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : '图片处理失败，请重试。');
    } finally {
      setPreparingText('');
    }
  };

  const handleMarkPreviewUnsupported = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, previewUnsupported: true, previewUrl: '' } : p))
    );
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setPreviewPhotoIdx(null);
  };

  const handleAnalyzePhotos = async () => {
    if (photos.length === 0 || analyzing || isPreparing) return;
    setAnalyzing(true);
    setErrorMsg(null);

    try {
      const results: NormalizedPhotoRecognition[] = [];
      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        setProgressText(`正在智能识别第 ${i + 1} / ${photos.length} 张照片（${photo.name}）…`);
        try {
          const single = await requestPhotoSheetRecognition({
            mimeType: photo.mimeType,
            base64Data: photo.base64Data,
            markRule,
            sheetHint,
          });
          results.push(single);
        } catch (photoErr: unknown) {
          const detail =
            photoErr instanceof Error ? photoErr.message : 'AI 识图服务暂时不可用，请稍后重试。';
          throw new Error(
            photos.length > 1
              ? `第 ${i + 1} 张（${photo.name}）识别失败：${detail}`
              : detail
          );
        }
      }

      const merged = mergeRecognitionResults(results);
      const initialChars = new Set<string>([
        ...merged.matchedChars.map((c) => c.char),
        ...merged.extraChars,
      ]);
      const initialRadicals = new Set<number>(merged.matchedRadicals.map((r) => r.id));

      setResult(merged);
      setSelectedChars(initialChars);
      setSelectedRadicalIds(initialRadicals);
      setManualChars([]);
      setManualInput('');
      setPreviewPhotoIdx(null);
      setStep('review');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'AI 识图服务暂时不可用，请稍后重试。');
    } finally {
      setAnalyzing(false);
      setProgressText('');
    }
  };

  const toggleCharSelection = (ch: string) => {
    setSelectedChars((prev) => {
      const next = new Set(prev);
      if (next.has(ch)) {
        next.delete(ch);
      } else {
        next.add(ch);
      }
      return next;
    });
  };

  const toggleRadicalSelection = (id: number) => {
    setSelectedRadicalIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleAddManualChars = () => {
    const extracted = extractUniqueCjkChars(manualInput);
    if (extracted.length === 0) return;

    setManualChars((prev) => {
      const seen = new Set(prev);
      const next = [...prev];
      for (const ch of extracted) {
        if (!seen.has(ch)) {
          seen.add(ch);
          next.push(ch);
        }
      }
      return next;
    });
    setSelectedChars((prev) => {
      const next = new Set(prev);
      for (const ch of extracted) {
        next.add(ch);
      }
      return next;
    });
    setManualInput('');
  };

  const handleConfirmSave = () => {
    const charsToSave = Array.from(selectedChars);
    const radicalsToSave = Array.from(selectedRadicalIds);

    const newlyAddedChars = charsToSave.filter((ch) => !recognizedChars.has(ch)).length;
    const newlyAddedRadicals = radicalsToSave.filter((id) => !masteredRadicals.has(id)).length;

    if (charsToSave.length > 0) {
      onBatchRecognizeChars(charsToSave, true);
    }
    if (radicalsToSave.length > 0) {
      onBatchMasterRadicals(radicalsToSave, true);
    }

    setSavedSummary({
      newlyAddedChars,
      totalConfirmedChars: charsToSave.length,
      newlyAddedRadicals,
      totalConfirmedRadicals: radicalsToSave.length,
    });
    setStep('done');
  };

  const handleResetForNextBatch = () => {
    setPhotos([]);
    setResult(null);
    setSelectedChars(new Set());
    setSelectedRadicalIds(new Set());
    setManualChars([]);
    setManualInput('');
    setSavedSummary(null);
    setErrorMsg(null);
    setPreviewPhotoIdx(null);
    setStep('upload');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="拍照识图录入已认识汉字"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Camera className="h-5 w-5 text-[#157A6E] shrink-0" />
              <span>拍照识图 · 批量标识已认识的字</span>
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
              把打印出来给孩子过完一遍的字表或打卡海报拍张照，自动识别已认汉字和偏旁并同步到系统
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭拍照识图弹窗"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Indicator Strip */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs">
          <div className="flex items-center gap-2 sm:gap-3 font-medium">
            <span
              className={
                step === 'upload'
                  ? 'text-[#157A6E] font-bold'
                  : 'text-slate-500'
              }
            >
              1. 上传字表照片
            </span>
            <span aria-hidden="true" className="text-slate-300">
              →
            </span>
            <span
              className={
                step === 'review'
                  ? 'text-[#157A6E] font-bold'
                  : 'text-slate-500'
              }
            >
              2. 核对识别结果
            </span>
            <span aria-hidden="true" className="text-slate-300">
              →
            </span>
            <span
              className={
                step === 'done'
                  ? 'text-emerald-700 font-bold'
                  : 'text-slate-500'
              }
            >
              3. 一键标识入库
            </span>
          </div>
          <span className="text-slate-500 tabular-nums hidden sm:inline">
            当前已标 {recognizedInDailyCount} / 800 字 · {masteredRadicals.size} / 80 偏旁
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800"
            >
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">{errorMsg}</div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                aria-label="关闭错误提示"
                className="text-red-500 hover:text-red-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* STEP 1: UPLOAD & SETTINGS */}
          {step === 'upload' && (
            <>
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.heic,.heif"
                multiple
                aria-label="选择或拍摄字表照片"
                data-testid="photo-recognize-file-input"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void handleFilesSelected(e.target.files);
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    void handleFilesSelected(e.dataTransfer.files);
                  }
                }}
                className={`rounded-2xl border-2 border-dashed p-5 sm:p-6 transition-colors ${
                  isDragging
                    ? 'border-[#157A6E] bg-teal-50/70'
                    : 'border-slate-300 bg-[#FFFBF2]/70 hover:border-teal-600/60'
                }`}
              >
                {isPreparing && (
                  <div
                    role="status"
                    className="mb-3 flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/80 px-3.5 py-2.5 text-xs font-medium text-teal-900"
                  >
                    <Loader2 className="h-4 w-4 animate-spin text-[#157A6E] shrink-0" />
                    <span className="truncate">{preparingText}</span>
                  </div>
                )}

                {photos.length === 0 ? (
                  <div className="flex flex-col items-center text-center py-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100/80 text-[#157A6E]">
                      <Upload className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm sm:text-base font-bold text-slate-900">
                      上传或拍摄已勾画的打印字表 / 打卡海报
                    </p>
                    <p className="mt-1 text-xs text-slate-500 max-w-md">
                      支持 JPG、PNG、WEBP 及苹果手机 HEIC 照片，一次可批量上传多张（不限张数）· 尽量正面垂直拍摄、光线均匀
                    </p>
                    <button
                      type="button"
                      disabled={isPreparing || analyzing}
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#157A6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5E55] disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      <ImagePlus className="h-4 w-4" />
                      <span>选择照片 / 拍照上传</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 tabular-nums">
                        已添加 {photos.length} 张照片
                      </span>
                      <div className="flex items-center gap-2">
                        {photos.length > 1 && (
                          <button
                            type="button"
                            disabled={analyzing || isPreparing}
                            onClick={() => {
                              setPhotos([]);
                              setPreviewPhotoIdx(null);
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-45 cursor-pointer"
                          >
                            清空全部
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={analyzing || isPreparing}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-lg border border-teal-700/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#157A6E] hover:bg-teal-50 disabled:opacity-45 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>继续添加照片</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-72 overflow-y-auto pr-1">
                      {photos.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white"
                        >
                          {photo.previewUnsupported || !photo.previewUrl ? (
                            <div
                              data-testid="photo-preview-fallback"
                              className="flex h-32 w-full flex-col items-center justify-center gap-1.5 bg-teal-50/60 px-3 text-center"
                            >
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#157A6E] shadow-2xs">
                                <Camera className="h-4 w-4" />
                              </div>
                              <span className="text-xs font-semibold text-teal-950">
                                原图已就绪
                              </span>
                              <span className="text-[10px] leading-tight text-slate-500">
                                浏览器暂不预览此格式，可直接 AI 识别
                              </span>
                            </div>
                          ) : (
                            <img
                              src={photo.previewUrl}
                              alt={`上传的第 ${idx + 1} 张字表照片`}
                              onError={() => handleMarkPreviewUnsupported(photo.id)}
                              className="h-32 w-full object-cover"
                            />
                          )}
                          <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 text-[11px] text-slate-600 bg-white border-t border-slate-100">
                            <span className="truncate font-medium">
                              第{idx + 1}张 · {photo.name}
                            </span>
                            <button
                              type="button"
                              disabled={analyzing || isPreparing}
                              onClick={() => handleRemovePhoto(photo.id)}
                              aria-label={`移除第 ${idx + 1} 张照片`}
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Marking Rule Selector */}
              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-800">
                  纸面标记方式（告诉系统您和孩子是怎么做记号的）
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MARK_RULE_OPTIONS.map((opt) => {
                    const active = markRule === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMarkRule(opt.id)}
                        aria-pressed={active}
                        className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                          active
                            ? 'border-[#157A6E] bg-teal-50/70 ring-1 ring-[#157A6E]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`text-xs font-bold leading-snug ${
                              active ? 'text-[#157A6E]' : 'text-slate-900'
                            }`}
                          >
                            {opt.title}
                          </span>
                          {active && <Check className="h-4 w-4 text-[#157A6E] shrink-0" />}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Sheet Hint Selector */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <label
                    htmlFor="photo-sheet-hint-select"
                    className="block text-xs sm:text-sm font-bold text-slate-800"
                  >
                    对应纸张 / 分组（可选，选准后即使被贴纸遮挡也能精准匹配）
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {markRule === 'marked-as-unknown' && sheetHint === 'auto'
                      ? '提示：选择“标出不认识的字”时，建议在右侧指定具体哪一组，系统能精确反推其余已认识的字'
                      : '如果不确定或一次拍了多组页面，保持“自动识别”即可'}
                  </p>
                </div>
                <select
                  id="photo-sheet-hint-select"
                  value={sheetHint}
                  onChange={(e) => setSheetHint(e.target.value as PhotoSheetHint)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 focus:border-[#157A6E] focus:outline-none sm:w-64 shrink-0"
                >
                  <option value="auto">自动识别（字表 / 打卡海报通用）</option>
                  {DAILY_800_GROUPS.map((g) => (
                    <option key={g.index} value={`group-${g.index}`}>
                      第{g.index}组 · {g.theme}（{(g.index - 1) * 100 + 1}-{g.index * 100}字）
                    </option>
                  ))}
                  <option value="radicals-80">80个偏旁打卡海报 / 偏旁图卡</option>
                </select>
              </div>
            </>
          )}

          {/* STEP 2: REVIEW & CONFIRM */}
          {step === 'review' && result && (
            <>
              {/* AI Summary & Unboxed Stats */}
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 px-4 py-3 space-y-1.5">
                <p className="text-xs sm:text-sm font-semibold text-teal-950">
                  {result.summary}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                  <span>
                    本次新识别 <strong className="text-emerald-700">{reviewStats.newlyDetected}</strong> 字
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    原本已标 <strong className="text-slate-700">{reviewStats.alreadyInSystem}</strong> 字
                  </span>
                  {reviewStats.uncertainCount > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>
                        标记较浅待核对 <strong className="text-amber-700">{reviewStats.uncertainCount}</strong> 字
                      </span>
                    </>
                  )}
                  {reviewStats.radicalCount > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>
                        已掌握偏旁 <strong className="text-teal-800">{reviewStats.radicalCount}</strong> 个
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Compact Photo Reference Strip */}
              {photos.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      对照原图：
                    </span>
                    {photos.map((photo, idx) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() =>
                          setPreviewPhotoIdx((prev) => (prev === idx ? null : idx))
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium shrink-0 cursor-pointer ${
                          previewPhotoIdx === idx
                            ? 'border-[#157A6E] bg-teal-50 text-[#157A6E]'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {photo.previewUnsupported || !photo.previewUrl ? (
                          <span className="flex h-6 w-6 items-center justify-center rounded bg-teal-50 text-[#157A6E]">
                            <Camera className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <img
                            src={photo.previewUrl}
                            alt={`原图缩略图 ${idx + 1}`}
                            onError={() => handleMarkPreviewUnsupported(photo.id)}
                            className="h-6 w-6 rounded object-cover"
                          />
                        )}
                        <span>第{idx + 1}张{previewPhotoIdx === idx ? '（收起）' : ''}</span>
                      </button>
                    ))}
                  </div>
                  {previewPhotoIdx !== null && photos[previewPhotoIdx] && (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900/5 p-2 flex justify-center">
                      {photos[previewPhotoIdx].previewUnsupported || !photos[previewPhotoIdx].previewUrl ? (
                        <div className="py-6 text-center text-xs text-slate-600">
                          第 {previewPhotoIdx + 1} 张（{photos[previewPhotoIdx].name}）为浏览器不支持直接预览的格式，已完成 AI 识别。
                        </div>
                      ) : (
                        <img
                          src={photos[previewPhotoIdx].previewUrl}
                          alt={`放大查看第 ${previewPhotoIdx + 1} 张原图`}
                          onError={() => handleMarkPreviewUnsupported(photos[previewPhotoIdx].id)}
                          className="max-h-72 rounded-lg object-contain"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Recognized Characters Selection Grid */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    识别到的已认识汉字（点击可取消或勾选）
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedChars(new Set(reviewCharList.map((item) => item.char)))
                      }
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      全选 ({reviewCharList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedChars(new Set())}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      清空勾选
                    </button>
                  </div>
                </div>

                {reviewCharList.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                    未从照片中提取出明确的已认识汉字，您可以在下方手动补充，或返回更换“纸面标记方式”重新识别。
                  </div>
                ) : (
                  <div
                    className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2"
                    data-testid="photo-review-char-grid"
                  >
                    {reviewCharList.map((item) => {
                      const checked = selectedChars.has(item.char);
                      return (
                        <button
                          key={item.char}
                          type="button"
                          onClick={() => toggleCharSelection(item.char)}
                          aria-pressed={checked}
                          aria-label={`${item.char}，${checked ? '已勾选将标为已认识' : '未勾选'}，点击切换`}
                          className={`relative flex flex-col items-center justify-center rounded-xl border py-2 px-1 transition-all cursor-pointer ${
                            checked
                              ? item.alreadyKnown
                                ? 'border-slate-300 bg-slate-100/80 text-slate-700'
                                : 'border-emerald-400 bg-emerald-50 text-emerald-950 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300'
                          }`}
                        >
                          {item.pinyin && (
                            <span className="text-[10px] leading-none text-slate-500 mb-0.5">
                              {item.pinyin}
                            </span>
                          )}
                          <span className="font-kai text-2xl font-bold leading-none">
                            {item.char}
                          </span>
                          <span
                            className={`mt-1 text-[10px] font-medium leading-none ${
                              !checked
                                ? 'text-slate-400'
                                : item.source === 'manual'
                                  ? 'text-teal-700'
                                  : item.alreadyKnown
                                    ? 'text-slate-500'
                                    : 'text-emerald-700'
                            }`}
                          >
                            {!checked
                              ? '跳过'
                              : item.source === 'manual'
                                ? '手动补充'
                                : item.alreadyKnown
                                  ? '原已标'
                                  : '新识别'}
                          </span>
                          {checked && (
                            <Check
                              className={`absolute top-1 right-1 h-3 w-3 ${
                                item.alreadyKnown ? 'text-slate-500' : 'text-emerald-600'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Uncertain Characters Section (Amber, Unchecked by Default) */}
              {result.uncertainChars.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-amber-950">
                        标记较浅或反光 · 请家长核对（默认不勾选，点一下即可加入）
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedChars((prev) => {
                          const next = new Set(prev);
                          for (const ch of result.uncertainChars) {
                            next.add(ch);
                          }
                          return next;
                        })
                      }
                      className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      全部勾选加入 ({result.uncertainChars.length})
                    </button>
                  </div>
                  <div
                    className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2"
                    data-testid="photo-review-uncertain-grid"
                  >
                    {result.uncertainChars.map((ch) => {
                      const checked = selectedChars.has(ch);
                      const catalogItem = charCatalogMap.get(ch);
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => toggleCharSelection(ch)}
                          aria-pressed={checked}
                          className={`relative flex flex-col items-center justify-center rounded-xl border py-2 px-1 transition-all cursor-pointer ${
                            checked
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                              : 'border-amber-300 bg-white text-amber-950 hover:border-amber-500'
                          }`}
                        >
                          {catalogItem?.pinyin && (
                            <span className="text-[10px] leading-none text-slate-500 mb-0.5">
                              {catalogItem.pinyin}
                            </span>
                          )}
                          <span className="font-kai text-2xl font-bold leading-none">
                            {ch}
                          </span>
                          <span className="mt-1 text-[10px] font-medium leading-none text-amber-800">
                            {checked ? '已加入' : '待核对'}
                          </span>
                          {checked && (
                            <Check className="absolute top-1 right-1 h-3 w-3 text-emerald-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Matched Radicals Section */}
              {result.matchedRadicals.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      识别到的已掌握偏旁（{selectedRadicalIds.size} / {result.matchedRadicals.length}）
                    </h3>
                  </div>
                  <div
                    className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2"
                    data-testid="photo-review-radical-grid"
                  >
                    {result.matchedRadicals.map((rad) => {
                      const checked = selectedRadicalIds.has(rad.id);
                      const alreadyMastered = masteredRadicals.has(rad.id);
                      return (
                        <button
                          key={rad.id}
                          type="button"
                          onClick={() => toggleRadicalSelection(rad.id)}
                          aria-pressed={checked}
                          className={`relative flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                            checked
                              ? 'border-teal-400 bg-teal-50 text-teal-950'
                              : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300'
                          }`}
                        >
                          <span className="font-kai text-2xl font-bold text-[#C62828] leading-none">
                            {rad.symbol}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold truncate">{rad.name}</div>
                            <div className="text-[10px] text-slate-500">
                              {!checked ? '跳过' : alreadyMastered ? '原已掌握' : '新掌握'}
                            </div>
                          </div>
                          {checked && <Check className="h-3.5 w-3.5 text-teal-700 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Manual Supplement Bar */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddManualChars();
                      }
                    }}
                    aria-label="手动补充漏识别的汉字"
                    placeholder="漏识别了？直接在这里输入补充汉字（如：天地人山水）…"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#157A6E] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={extractUniqueCjkChars(manualInput).length === 0}
                    onClick={handleAddManualChars}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#157A6E] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#157A6E] hover:bg-teal-50 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>加入核对清单</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* STEP 3: DONE */}
          {step === 'done' && savedSummary && (
            <div className="py-6 flex flex-col items-center text-center space-y-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                  已成功标识到系统！
                </h3>
                <p className="text-sm text-slate-600 tabular-nums">
                  本次确认{' '}
                  <strong className="text-emerald-700">
                    {savedSummary.totalConfirmedChars}
                  </strong>{' '}
                  个已认识汉字（其中新增加{' '}
                  <strong className="text-emerald-700">
                    {savedSummary.newlyAddedChars}
                  </strong>{' '}
                  字）
                  {savedSummary.totalConfirmedRadicals > 0 && (
                    <>
                      ，以及{' '}
                      <strong className="text-teal-800">
                        {savedSummary.totalConfirmedRadicals}
                      </strong>{' '}
                      个已掌握偏旁（新增加{' '}
                      <strong className="text-teal-800">
                        {savedSummary.newlyAddedRadicals}
                      </strong>{' '}
                      个）
                    </>
                  )}
                  。
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  当前总进度：日常高频字已认识{' '}
                  <strong className="text-slate-800">{recognizedInDailyCount} / 800</strong> · 剩余待学生字{' '}
                  <strong className="text-orange-700">{800 - recognizedInDailyCount}</strong> 字（后续学字、睡前短文和打印字帖都会自动避开已认识的字）
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleResetForNextBatch}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>继续拍下一张</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFinishFocusUnknown();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>去看剩余待学生字 ({800 - recognizedInDailyCount})</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          {step === 'upload' && (
            <>
              <span className="text-xs text-slate-500">
                {analyzing
                  ? progressText
                  : isPreparing
                    ? preparingText
                    : '识别结果会先给您核对，确认后才写入系统'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={analyzing || isPreparing}
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={photos.length === 0 || analyzing || isPreparing}
                  onClick={() => void handleAnalyzePhotos()}
                  data-testid="photo-recognize-submit-btn"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F5E55] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>正在识别…</span>
                    </>
                  ) : isPreparing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>正在转换照片…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>
                        开始 AI 识图识别
                        {photos.length > 0 ? `（共 ${photos.length} 张）` : ''}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {step === 'review' && (
            <>
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                返回重选照片
              </button>
              <button
                type="button"
                disabled={selectedChars.size === 0 && selectedRadicalIds.size === 0}
                onClick={handleConfirmSave}
                data-testid="photo-recognize-confirm-btn"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  确认标识到系统（共 {selectedChars.size} 字
                  {selectedRadicalIds.size > 0 ? ` + ${selectedRadicalIds.size} 偏旁` : ''}）
                </span>
              </button>
            </>
          )}

          {step === 'done' && (
            <>
              <span className="text-xs text-slate-500">
                记录已自动保存在本机，随时可再次拍照补充
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                关闭
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
