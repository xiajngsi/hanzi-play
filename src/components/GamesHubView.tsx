import React, { useEffect, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import type { LearningProgress } from '../types/literacy';
import {
  FISH_SPECIES_CATALOG,
  loadFishCollectionBook,
  type FishCollectionBook,
} from '../utils/oceanFishingEngine';
import {
  getCachedFishSprite,
  OCEAN_BACKDROP_URL,
  preloadAllOceanAssets,
} from '../services/fishSpriteProcessor';

interface GamesHubViewProps {
  progress: LearningProgress;
  onLaunchOceanFishing: () => void;
  onLaunchCosmicGame: () => void;
}

const PREVIEW_SPECIES_IDS = [
  'clownfish',
  'emperor-angelfish',
  'whale-shark',
  'green-sea-turtle',
  'red-lionfish',
  'mandarinfish',
];

export const GamesHubView: React.FC<GamesHubViewProps> = ({
  progress,
  onLaunchOceanFishing,
  onLaunchCosmicGame,
}) => {
  const [assetsTick, setAssetsTick] = useState(0);
  const [fishBook, setFishBook] = useState<FishCollectionBook>(() =>
    loadFishCollectionBook()
  );

  useEffect(() => {
    setFishBook(loadFishCollectionBook());
    let active = true;
    preloadAllOceanAssets().then(() => {
      if (active) setAssetsTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  const unlockedCount = useMemo(() => Object.keys(fishBook).length, [fishBook]);
  const totalCatches = useMemo(
    () => Object.values(fishBook).reduce((sum, rec) => sum + rec.catchCount, 0),
    [fishBook]
  );
  const unknownWordCount = useMemo(
    () => Math.max(0, 800 - progress.recognizedChars.length),
    [progress.recognizedChars.length]
  );

  // Trigger dependency read so preview sprites appear as soon as extracted
  void assetsTick;

  return (
    <div className="space-y-6" data-testid="games-hub-view">
      {/* Clean Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            趣味识字游戏乐园
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            听语音、认生字、收图鉴——所有游戏自动同步你的 800 字学习档案，边玩边巩固
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          <span>待巩固生字 {unknownWordCount} 字</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>海洋图鉴 {unlockedCount} / {FISH_SPECIES_CATALOG.length} 种</span>
        </div>
      </div>

      {/* 2-Column Balanced Showcase Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Card 1: Underwater Ocean Fishing (NEW) */}
        <article className="flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="relative h-56 sm:h-60 bg-[#063257] overflow-hidden">
            <img
              src={OCEAN_BACKDROP_URL}
              alt="阳光穿透珊瑚礁的真实热带海底景观"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#031B32]/90 via-[#042A4B]/35 to-transparent" />

            {/* Live extracted realistic fish parade floating over the ocean cover */}
            <div className="absolute inset-x-4 top-6 flex items-center justify-around gap-2 pointer-events-none">
              {PREVIEW_SPECIES_IDS.slice(0, 4).map((spId, idx) => {
                const sprite = getCachedFishSprite(spId);
                const sp = FISH_SPECIES_CATALOG.find((s) => s.id === spId);
                if (!sprite?.dataUrl || !sp) return null;
                return (
                  <div
                    key={spId}
                    className="flex flex-col items-center"
                    style={{
                      transform: `translateY(${idx % 2 === 0 ? '-6px' : '12px'})`,
                    }}
                  >
                    <img
                      src={sprite.dataUrl}
                      alt={sp.name}
                      referrerPolicy="no-referrer"
                      className="h-14 sm:h-16 w-auto object-contain drop-shadow-[0_6px_12px_rgba(2,18,38,0.65)]"
                    />
                  </div>
                );
              })}
            </div>

            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-cyan-200">
                  双字词语听音捕捞 · 24 种真实海洋鱼类
                </p>
                <h2 className="mt-0.5 text-2xl font-extrabold text-white tracking-tight">
                  海底抓鱼
                </h2>
              </div>
              <div className="text-right text-xs text-amber-200 font-semibold tabular-nums whitespace-nowrap">
                已收集 {unlockedCount} / 24 种
              </div>
            </div>
          </div>

          <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <p className="text-sm text-slate-600 leading-relaxed">
                听清语音播报的双字词语（如「大海」「浪花」「蝴蝶」），点击游过珊瑚礁的真实海洋鱼儿即可撒网捕获。结束后进入专属鱼获馆，欣赏本次收获的每条鱼并点亮 24 种真实海洋生物图鉴。
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                <span>浅海 / 海草湾 / 深海 3 大海域</span>
                <span aria-hidden="true">·</span>
                <span>每条鱼身自带双字词语</span>
                <span aria-hidden="true">·</span>
                <span>累计已捕获 {totalCatches} 条</span>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onLaunchOceanFishing}
                data-testid="btn-launch-ocean-fishing"
                className="inline-flex items-center gap-2 rounded-xl bg-[#157A6E] hover:bg-[#0F5E55] px-5 py-2.5 text-sm font-bold text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>开始海底抓鱼</span>
              </button>
              <span className="text-xs text-slate-400">
                支持鼠标与触屏点击
              </span>
            </div>
          </div>
        </article>

        {/* Card 2: 3D Cosmic Literacy Galaxy */}
        <article className="flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="relative h-56 sm:h-60 bg-[#07112A] overflow-hidden flex items-center justify-center">
            <svg
              viewBox="0 0 640 280"
              className="h-full w-full object-cover"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="hubCosmicGlow" cx="50%" cy="46%" r="58%">
                  <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="#0B193D" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#050B1D" />
                </radialGradient>
              </defs>
              <rect width="640" height="280" fill="url(#hubCosmicGlow)" />
              <ellipse
                cx="320"
                cy="126"
                rx="220"
                ry="56"
                fill="none"
                stroke="#2DD4BF"
                strokeOpacity="0.32"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              <ellipse
                cx="320"
                cy="126"
                rx="138"
                ry="34"
                fill="none"
                stroke="#FBBF24"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <circle cx="156" cy="112" r="24" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="2" />
              <text x="156" y="121" textAnchor="middle" fill="#FEF3C7" fontSize="24" fontWeight="800">
                星
              </text>
              <circle cx="320" cy="118" r="32" fill="#B45309" stroke="#FDE68A" strokeWidth="2.5" />
              <text x="320" y="129" textAnchor="middle" fill="#FFFBEB" fontSize="30" fontWeight="800">
                海
              </text>
              <circle cx="484" cy="108" r="24" fill="#0F766E" stroke="#5EEAD4" strokeWidth="2" />
              <text x="484" y="117" textAnchor="middle" fill="#F0FDFA" fontSize="24" fontWeight="800">
                月
              </text>
              <circle cx="90" cy="52" r="2.2" fill="#FEF08A" />
              <circle cx="235" cy="48" r="2" fill="#BAE6FD" />
              <circle cx="420" cy="44" r="2.5" fill="#FDE68A" />
              <circle cx="555" cy="64" r="2" fill="#99F6E4" />
            </svg>
            <div className="absolute inset-0 bg-gradient-to-t from-[#050B1D]/90 via-transparent to-transparent" />

            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-amber-200">
                  3D 粒子汉字宇宙 · 体感手势 / 触屏摘星
                </p>
                <h2 className="mt-0.5 text-2xl font-extrabold text-white tracking-tight">
                  星际识字
                </h2>
              </div>
              <div className="text-right text-xs text-teal-200 font-semibold whitespace-nowrap">
                3 种太空玩法
              </div>
            </div>
          </div>

          <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <p className="text-sm text-slate-600 leading-relaxed">
                在 3D 星空粒子宇宙中旋转银河、听语音寻字摘星、连线组词或吸纳同偏旁星云。支持普通鼠标/触屏操作，也支持开启摄像头隔空手势操控。
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span>听音摘星</span>
                <span aria-hidden="true">·</span>
                <span>双字连星座</span>
                <span aria-hidden="true">·</span>
                <span>偏旁聚星云</span>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onLaunchCosmicGame}
                data-testid="btn-launch-cosmic-game"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:border-[#157A6E] hover:text-[#157A6E] px-5 py-2.5 text-sm font-bold text-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>进入星际识字</span>
              </button>
              <span className="text-xs text-slate-400">
                支持摄像头隔空手势
              </span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
