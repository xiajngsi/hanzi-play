import React, { useEffect, useRef } from 'react';
import {
  FISH_SPECIES_CATALOG,
  type FishSpecies,
  type SwimmingFishSlot,
} from '../utils/oceanFishingEngine';
import {
  getCachedFishSprite,
  getCachedOceanBackdrop,
  type ExtractedFishSprite,
} from '../services/fishSpriteProcessor';

export interface OceanCanvasEffectTrigger {
  id: number;
  kind: 'catch' | 'wrong' | 'sonar';
  fishId: string;
}

interface OceanFishingCanvasProps {
  waveFish: SwimmingFishSlot[];
  isTitleMode: boolean;
  isPaused: boolean;
  speedMultiplier: number;
  showPinyin: boolean;
  hintTier: 0 | 1 | 2;
  assetsReadyTick: number;
  effectTrigger: OceanCanvasEffectTrigger | null;
  onSelectFish: (fishId: string) => void;
  onHoverFishChange?: (fish: SwimmingFishSlot | null) => void;
}

interface LiveFishActor {
  fishId: string;
  slot: SwimmingFishSlot | null; // null in ambient title school
  species: FishSpecies;
  word: string;
  pinyin: string;
  isTarget: boolean;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  facing: 1 | -1; // 1 = moving right, -1 = moving left
  widthPx: number;
  heightPx: number;
  phase: number;
  bobAmp: number;
  bobFreq: number;
  wagFreq: number;
  // Reaction animations
  startleTimer: number;
  startleDir: number;
  catchState: 'none' | 'hooked' | 'reeling';
  catchTimer: number;
  catchStartX: number;
  catchStartY: number;
  enterProgress: number; // 0..1 smooth swim-in fade
}

interface PooledBubble {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
  isGolden: boolean;
}

const MAX_AMBIENT_BUBBLES = 48;
const MAX_BURST_BUBBLES = 64;
const TITLE_SHOWCASE_IDS = [
  'emperor-angelfish',
  'clownfish',
  'regal-blue-tang',
  'whale-shark',
  'green-sea-turtle',
  'red-lionfish',
  'bottlenose-dolphin',
  'mandarinfish',
];

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/**
 * Draws a natural-history fish sprite with smooth multi-strip sinusoidal tail undulation
 * so realistic painted fish genuinely swim and flex their tails underwater.
 */
function drawSwimmingFishSprite(
  ctx: CanvasRenderingContext2D,
  sprite: ExtractedFishSprite,
  actor: LiveFishActor,
  time: number,
  isHovered: boolean
): void {
  const w = actor.widthPx;
  const h = actor.heightPx;
  const strips = 14;
  const srcStripW = sprite.width / strips;
  const dstStripW = w / strips;

  const wagSpeed = actor.startleTimer > 0 ? actor.wagFreq * 2.4 : actor.wagFreq;
  const wagAmp =
    actor.species.swimStyle === 'bob'
      ? 2.2
      : actor.species.swimStyle === 'glide'
        ? 4.0
        : actor.startleTimer > 0
          ? 9.5
          : 5.5;

  ctx.save();
  ctx.translate(actor.x, actor.y);

  // Subtle upward tilt when reeling up into the harvest bucket
  if (actor.catchState === 'reeling') {
    const tilt = actor.facing === 1 ? -0.35 : 0.35;
    ctx.rotate(tilt);
  } else {
    const gentlePitch = Math.cos(time * actor.bobFreq + actor.phase) * 0.045;
    ctx.rotate(actor.facing === 1 ? gentlePitch : -gentlePitch);
  }

  // Flip horizontally when swimming left (sprite native space faces right!)
  if (actor.facing === -1) {
    ctx.scale(-1, 1);
  }

  if (isHovered) {
    ctx.shadowColor = 'rgba(254, 240, 138, 0.85)';
    ctx.shadowBlur = 18;
  } else {
    ctx.shadowColor = 'rgba(2, 24, 52, 0.36)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
  }

  // Draw vertical strips from tail (i=0) to head (i=strips-1); tail flexes smoothly, head stays steady
  for (let i = 0; i < strips; i += 1) {
    const u = i / (strips - 1); // 0 = tail tip, 1 = nose tip
    const flexFactor = Math.pow(1 - u, 1.55);
    const offsetY = Math.sin(time * wagSpeed + actor.phase + (1 - u) * 4.2) * wagAmp * flexFactor;
    const sx = i * srcStripW;
    const dx = -w / 2 + i * dstStripW;
    ctx.drawImage(
      sprite.canvas,
      sx,
      0,
      srcStripW + 0.6,
      sprite.height,
      dx,
      -h / 2 + offsetY,
      dstStripW + 0.9,
      h
    );
  }

  ctx.restore();
}

/**
 * Clean fallback realistic fish silhouette while high-res natural-history plates finish loading.
 */
function drawFallbackFish(
  ctx: CanvasRenderingContext2D,
  actor: LiveFishActor,
  time: number
): void {
  const w = actor.widthPx;
  const h = actor.heightPx;
  const wag = Math.sin(time * actor.wagFreq + actor.phase) * 6;

  ctx.save();
  ctx.translate(actor.x, actor.y);
  if (actor.facing === -1) ctx.scale(-1, 1);

  const grad = ctx.createLinearGradient(0, -h * 0.45, 0, h * 0.45);
  grad.addColorStop(0, actor.species.accentHex);
  grad.addColorStop(0.55, '#38BDF8');
  grad.addColorStop(1, '#E0F2FE');

  // Tail fin
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, 0);
  ctx.lineTo(-w * 0.52, -h * 0.34 + wag);
  ctx.quadraticCurveTo(-w * 0.44, wag * 0.4, -w * 0.52, h * 0.34 + wag);
  ctx.closePath();
  ctx.fillStyle = actor.species.accentHex;
  ctx.fill();

  // Streamlined body
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.38, h * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Glossy eye
  ctx.beginPath();
  ctx.arc(w * 0.22, -h * 0.08, Math.max(4, h * 0.07), 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w * 0.23, -h * 0.1, Math.max(1.5, h * 0.025), 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.restore();
}

export const OceanFishingCanvas: React.FC<OceanFishingCanvasProps> = ({
  waveFish,
  isTitleMode,
  isPaused,
  speedMultiplier,
  showPinyin,
  hintTier,
  assetsReadyTick,
  effectTrigger,
  onSelectFish,
  onHoverFishChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Latest props mirrored to refs so the 60Hz loop never tears down on HUD updates
  const propsRef = useRef({
    waveFish,
    isTitleMode,
    isPaused,
    speedMultiplier,
    showPinyin,
    hintTier,
    assetsReadyTick,
    onSelectFish,
    onHoverFishChange,
  });
  propsRef.current = {
    waveFish,
    isTitleMode,
    isPaused,
    speedMultiplier,
    showPinyin,
    hintTier,
    assetsReadyTick,
    onSelectFish,
    onHoverFishChange,
  };

  const actorsRef = useRef<LiveFishActor[]>([]);
  const hoveredFishIdRef = useRef<string | null>(null);
  const hitstopRef = useRef<number>(0);
  const lastEffectIdRef = useRef<number>(0);
  const sizeRef = useRef({ width: 1280, height: 720 });
  const burstPoolRef = useRef<PooledBubble[]>(
    Array.from({ length: MAX_BURST_BUBBLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: 4,
      alpha: 1,
      life: 0,
      maxLife: 1,
      isGolden: false,
    }))
  );
  const burstCursorRef = useRef<number>(0);

  const spawnBubbleBurst = (x: number, y: number, count: number, isGolden: boolean) => {
    const pool = burstPoolRef.current;
    for (let i = 0; i < count; i += 1) {
      const b = pool[burstCursorRef.current];
      burstCursorRef.current = (burstCursorRef.current + 1) % pool.length;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 42 + Math.random() * 110;
      b.active = true;
      b.x = x + (Math.random() - 0.5) * 28;
      b.y = y + (Math.random() - 0.5) * 20;
      b.vx = Math.cos(angle) * speed;
      b.vy = Math.sin(angle) * speed - 48;
      b.r = 3 + Math.random() * 7;
      b.alpha = 0.92;
      b.life = 0;
      b.maxLife = 0.65 + Math.random() * 0.5;
      b.isGolden = isGolden && i % 2 === 0;
    }
  };

  // Rebuild swimming fish actors whenever waveFish or Title Mode changes
  useEffect(() => {
    const { width, height } = sizeRef.current;
    const safeW = Math.max(width, 640);
    const safeH = Math.max(height, 440);

    const buildSize = (sp: FishSpecies, scaleFactor: number): { w: number; h: number } => {
      const sprite = getCachedFishSprite(sp.id);
      const baseW = Math.min(248, Math.max(168, safeW * 0.162)) * sp.baseScale * scaleFactor;
      if (sprite && sprite.width > 0 && sprite.height > 0) {
        const aspect = sprite.height / sprite.width;
        const clampedAspect = Math.min(1.15, Math.max(0.36, aspect));
        return { w: baseW, h: Math.min(182, Math.max(84, baseW * clampedAspect)) };
      }
      return { w: baseW, h: baseW * 0.52 };
    };

    if (isTitleMode) {
      const showcaseSpecies = TITLE_SHOWCASE_IDS.map(
        (id) => FISH_SPECIES_CATALOG.find((s) => s.id === id) ?? FISH_SPECIES_CATALOG[0]
      );
      actorsRef.current = showcaseSpecies.map((sp, idx) => {
        const dims = buildSize(sp, 0.92);
        const laneY = safeH * (0.17 + (idx % 4) * 0.17) + (idx >= 4 ? 26 : -14);
        const facing: 1 | -1 = idx % 2 === 0 ? 1 : -1;
        const speed = (34 + (idx % 3) * 14) * facing;
        return {
          fishId: `ambient-${sp.id}-${idx}`,
          slot: null,
          species: sp,
          word: '',
          pinyin: '',
          isTarget: false,
          x: safeW * (0.1 + ((idx * 0.17 + 0.08) % 0.82)),
          y: laneY,
          baseY: laneY,
          vx: speed,
          facing,
          widthPx: dims.w,
          heightPx: dims.h,
          phase: idx * 1.37,
          bobAmp: 8 + (idx % 3) * 4,
          bobFreq: 1.1 + (idx % 3) * 0.35,
          wagFreq: 4.2 + (idx % 4) * 0.55,
          startleTimer: 0,
          startleDir: 1,
          catchState: 'none',
          catchTimer: 0,
          catchStartX: 0,
          catchStartY: 0,
          enterProgress: 1,
        };
      });
      return;
    }

    // Active play wave: place 4–6 fish strictly inside the crystal-clear open water above the coral floor!
    const count = waveFish.length;
    const topSafe = Math.max(126, safeH * 0.19);
    const bottomSafe = safeH - Math.max(215, safeH * 0.28);
    const spanY = Math.max(180, bottomSafe - topSafe);

    actorsRef.current = waveFish.map((slot, idx) => {
      const dims = buildSize(slot.species, 1.0);
      const laneRatio = count <= 1 ? 0.5 : idx / (count - 1);
      const baseY = topSafe + laneRatio * spanY;
      const facing: 1 | -1 = idx % 2 === 0 ? 1 : -1;
      const styleSpeed =
        slot.species.swimStyle === 'pelagic-cruise'
          ? 62
          : slot.species.swimStyle === 'reef-dart'
            ? 48
            : slot.species.swimStyle === 'bob'
              ? 35
              : 42;

      // Distribute X across left/middle/right so all 2-char words are immediately visible & well-spaced
      const colSpread = ((idx * 0.37 + 0.18) % 0.68) + 0.16;
      const startX = safeW * colSpread;

      return {
        fishId: slot.fishId,
        slot,
        species: slot.species,
        word: slot.word,
        pinyin: slot.pinyin,
        isTarget: slot.isTarget,
        x: startX,
        y: baseY,
        baseY,
        vx: styleSpeed * facing,
        facing,
        widthPx: dims.w,
        heightPx: dims.h,
        phase: idx * 1.7 + 0.4,
        bobAmp: slot.species.swimStyle === 'bob' ? 12 : 8,
        bobFreq: slot.species.swimStyle === 'reef-dart' ? 1.8 : 1.2,
        wagFreq: slot.species.swimStyle === 'pelagic-cruise' ? 6.0 : 4.5,
        startleTimer: 0,
        startleDir: facing,
        catchState: 'none',
        catchTimer: 0,
        catchStartX: startX,
        catchStartY: baseY,
        enterProgress: 1,
      };
    });
  }, [waveFish, isTitleMode, assetsReadyTick]);

  // Trigger catch / wrong / sonar animations when parent signals an outcome
  useEffect(() => {
    if (!effectTrigger || effectTrigger.id === lastEffectIdRef.current) return;
    lastEffectIdRef.current = effectTrigger.id;

    const actor = actorsRef.current.find((a) => a.fishId === effectTrigger.fishId);
    if (!actor) return;

    if (effectTrigger.kind === 'catch') {
      actor.catchState = 'hooked';
      actor.catchTimer = 0;
      actor.catchStartX = actor.x;
      actor.catchStartY = actor.y;
      hitstopRef.current = 0.05; // Crisp 50ms hitstop juice!
      spawnBubbleBurst(actor.x, actor.y, 26, true);
    } else if (effectTrigger.kind === 'wrong') {
      actor.startleTimer = 0.42;
      actor.startleDir = actor.facing;
      spawnBubbleBurst(actor.x, actor.y, 10, false);
    } else if (effectTrigger.kind === 'sonar') {
      spawnBubbleBurst(actor.x, actor.y, 14, true);
    }
  }, [effectTrigger]);

  // Main isolated 60 FPS Canvas2D simulation & render loop (mounted ONCE)
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pre-allocated ambient underwater bubbles
    const ambientBubbles: PooledBubble[] = Array.from({ length: MAX_AMBIENT_BUBBLES }, (_, i) => ({
      active: true,
      x: Math.random() * 1400,
      y: Math.random() * 900,
      vx: 0,
      vy: -(18 + Math.random() * 34),
      r: 2 + Math.random() * 5.2,
      alpha: 0.16 + Math.random() * 0.34,
      life: i * 0.3,
      maxLife: 10,
      isGolden: false,
    }));

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(320, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { width: w, height: h };
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    const hitTestFish = (wx: number, wy: number): LiveFishActor | null => {
      const actors = actorsRef.current;
      // Check front-most fish first with generous kid-friendly hit radius
      for (let i = actors.length - 1; i >= 0; i -= 1) {
        const a = actors[i];
        if (!a.slot || a.catchState !== 'none') continue;
        const rx = Math.max(a.widthPx * 0.56, 72);
        const ry = Math.max(a.heightPx * 0.62, 54);
        const dx = (wx - a.x) / rx;
        const dy = (wy - a.y) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          return a;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const { isTitleMode: inTitle, isPaused: paused, onHoverFishChange: onHover } = propsRef.current;
      if (inTitle || paused) {
        canvas.style.cursor = 'default';
        return;
      }
      const pt = screenToWorld(e.clientX, e.clientY);
      const hit = hitTestFish(pt.x, pt.y);
      const nextId = hit ? hit.fishId : null;
      canvas.style.cursor = hit ? 'pointer' : 'crosshair';
      if (nextId !== hoveredFishIdRef.current) {
        hoveredFishIdRef.current = nextId;
        onHover?.(hit?.slot ?? null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const { isTitleMode: inTitle, isPaused: paused, onSelectFish: onSelect } = propsRef.current;
      if (inTitle || paused) return;
      const pt = screenToWorld(e.clientX, e.clientY);
      const hit = hitTestFish(pt.x, pt.y);
      if (hit && hit.slot) {
        onSelect(hit.fishId);
      } else {
        // Gentle ambient water ripple bubbles even when tapping open water
        spawnBubbleBurst(pt.x, pt.y, 5, false);
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const {
        isTitleMode: inTitle,
        isPaused: paused,
        speedMultiplier: spdMul,
        showPinyin: pinyinOn,
        hintTier: currentHintTier,
      } = propsRef.current;

      const { width: w, height: h } = sizeRef.current;

      // Advance simulation unless paused
      let simDt = paused ? 0 : dt;
      if (hitstopRef.current > 0) {
        hitstopRef.current = Math.max(0, hitstopRef.current - dt);
        simDt = 0;
      }
      elapsed += simDt;

      // Update ambient bubbles
      if (simDt > 0) {
        for (const b of ambientBubbles) {
          b.y += b.vy * simDt;
          b.x += Math.sin(elapsed * 1.4 + b.life) * 8 * simDt;
          if (b.y < -12) {
            b.y = h + 12 + Math.random() * 40;
            b.x = Math.random() * w;
          }
        }
        // Update burst bubbles
        for (const b of burstPoolRef.current) {
          if (!b.active) continue;
          b.life += simDt;
          if (b.life >= b.maxLife) {
            b.active = false;
            continue;
          }
          b.x += b.vx * simDt;
          b.y += b.vy * simDt;
          b.vx *= 0.94;
          b.vy -= 42 * simDt; // buoyancy upward
          b.alpha = 1 - b.life / b.maxLife;
        }

        // Update fish actors
        const actors = actorsRef.current;
        for (const a of actors) {
          if (a.enterProgress < 1) {
            a.enterProgress = Math.min(1, a.enterProgress + simDt * 2.8);
          }

          if (a.catchState === 'hooked') {
            a.catchTimer += simDt;
            // Small celebratory bounce before reeling upward
            if (a.catchTimer >= 0.14) {
              a.catchState = 'reeling';
              a.catchTimer = 0;
              a.catchStartX = a.x;
              a.catchStartY = a.y;
            }
            continue;
          }

          if (a.catchState === 'reeling') {
            a.catchTimer += simDt;
            const t = Math.min(1, a.catchTimer / 0.48);
            const ease = 1 - Math.pow(1 - t, 3);
            const targetX = Math.min(180, w * 0.15);
            const targetY = 34;
            a.x = a.catchStartX + (targetX - a.catchStartX) * ease;
            a.y = a.catchStartY + (targetY - a.catchStartY) * ease - Math.sin(t * Math.PI) * 35;
            continue;
          }

          const startleBoost = a.startleTimer > 0 ? 2.6 : 1.0;
          if (a.startleTimer > 0) {
            a.startleTimer = Math.max(0, a.startleTimer - simDt);
          }

          a.x += a.vx * spdMul * startleBoost * simDt;
          const margin = Math.max(a.widthPx * 0.56, 86);
          if (a.x > w - margin && a.vx > 0) {
            a.vx = -Math.abs(a.vx);
            a.facing = -1;
          } else if (a.x < margin && a.vx < 0) {
            a.vx = Math.abs(a.vx);
            a.facing = 1;
          }

          // Smooth gentle sinusoidal vertical bobbing
          a.y = a.baseY + Math.sin(elapsed * a.bobFreq + a.phase) * a.bobAmp;
        }
      }

      if (!inTitle) {
        const targetActor = actorsRef.current.find((a) => a.isTarget && a.catchState === 'none');
        const wrongActor = actorsRef.current.find((a) => !a.isTarget && a.catchState === 'none');
        canvas.dataset.targetPos = targetActor
          ? `${Math.round(targetActor.x)},${Math.round(targetActor.y)}`
          : '';
        canvas.dataset.wrongPos = wrongActor
          ? `${Math.round(wrongActor.x)},${Math.round(wrongActor.y)}`
          : '';
      } else {
        canvas.dataset.targetPos = '';
        canvas.dataset.wrongPos = '';
      }

      // ================= RENDER PASS =================
      ctx.clearRect(0, 0, w, h);

      // 1. Photorealistic Sunlit Coral Reef Backdrop (or rich deep ocean gradient fallback)
      const bg = getCachedOceanBackdrop();
      if (bg && bg.naturalWidth > 0) {
        const bgAspect = bg.naturalWidth / bg.naturalHeight;
        const viewAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (viewAspect > bgAspect) {
          dw = w;
          dh = w / bgAspect;
          dy = (h - dh) * 0.5;
        } else {
          dh = h;
          dw = h * bgAspect;
          dx = (w - dw) * 0.5;
        }
        ctx.drawImage(bg, dx, dy, dw, dh);
        // Subtle water depth veil so realistic fish and crisp 2-character plaques pop cleanly
        const veil = ctx.createLinearGradient(0, 0, 0, h);
        veil.addColorStop(0, 'rgba(4, 34, 62, 0.24)');
        veil.addColorStop(0.5, 'rgba(5, 42, 74, 0.14)');
        veil.addColorStop(1, 'rgba(3, 24, 48, 0.34)');
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, w, h);
      } else {
        const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
        oceanGrad.addColorStop(0, '#0C6F9D');
        oceanGrad.addColorStop(0.45, '#074572');
        oceanGrad.addColorStop(1, '#042341');
        ctx.fillStyle = oceanGrad;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Animated Diagonal Volumetric Sunbeams from water surface
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 5; i += 1) {
        const beamX = w * (0.14 + i * 0.18) + Math.sin(elapsed * 0.45 + i * 1.3) * 28;
        const beamW = 54 + (i % 3) * 26;
        const rayGrad = ctx.createLinearGradient(beamX, 0, beamX + 75, h * 0.8);
        rayGrad.addColorStop(0, 'rgba(186, 244, 255, 0.14)');
        rayGrad.addColorStop(0.65, 'rgba(125, 211, 252, 0.04)');
        rayGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(beamX - beamW * 0.4, 0);
        ctx.lineTo(beamX + beamW * 0.6, 0);
        ctx.lineTo(beamX + beamW * 1.45 + 65, h * 0.82);
        ctx.lineTo(beamX - beamW * 0.2 + 45, h * 0.82);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Ambient Rising Underwater Bubbles
      for (const b of ambientBubbles) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(224, 247, 255, ${b.alpha})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.26, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha * 1.4})`;
        ctx.fill();
      }

      // 4. Realistic Swimming Fish + Fishing Line / Sonar + Upright 2-Char Word Plaques
      for (const actor of actorsRef.current) {
        const isHovered = !inTitle && hoveredFishIdRef.current === actor.fishId;
        const isSonarLocked = !inTitle && currentHintTier >= 2 && actor.isTarget && actor.catchState === 'none';

        ctx.save();
        ctx.globalAlpha =
          actor.catchState === 'reeling'
            ? Math.max(0.15, 1 - actor.catchTimer / 0.5)
            : actor.enterProgress;

        // Golden sonar ring behind target fish on Hint Tier 2
        if (isSonarLocked) {
          const pulse = (elapsed * 1.5) % 1;
          const rOuter = Math.max(actor.widthPx, actor.heightPx) * (0.48 + pulse * 0.34);
          ctx.beginPath();
          ctx.arc(actor.x, actor.y, rOuter, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - pulse) * 0.85})`;
          ctx.lineWidth = 3.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(actor.x, actor.y, Math.max(actor.widthPx, actor.heightPx) * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
          ctx.fill();
        }

        // Gleaming fishing line & bubble net ring when hooked / reeling
        if (actor.catchState === 'hooked' || actor.catchState === 'reeling') {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(actor.x, 0);
          ctx.lineTo(actor.x, actor.y - actor.heightPx * 0.15);
          ctx.strokeStyle = 'rgba(254, 249, 195, 0.92)';
          ctx.lineWidth = 2.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(actor.x, actor.y, Math.max(actor.widthPx, actor.heightPx) * 0.46, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
          ctx.lineWidth = 3.5;
          ctx.setLineDash([7, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Render the realistic swimming fish!
        const sprite = getCachedFishSprite(actor.species.id);
        if (sprite) {
          drawSwimmingFishSprite(ctx, sprite, actor, elapsed, isHovered);
        } else {
          drawFallbackFish(ctx, actor, elapsed);
        }

        // Render upright, ultra-legible 2-character Chinese word plaque neatly anchored on the fish
        if (!inTitle && actor.word) {
          const showPy = pinyinOn || currentHintTier >= 1;
          const plaqueW = 90;
          const plaqueH = showPy ? 54 : 40;
          const px = actor.x - plaqueW / 2;
          const py = actor.y + Math.min(20, actor.heightPx * 0.12) - plaqueH / 2;

          ctx.save();
          ctx.shadowColor = 'rgba(2, 18, 38, 0.46)';
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 4;

          drawRoundedRectPath(ctx, px, py, plaqueW, plaqueH, 13);
          if (actor.catchState !== 'none') {
            ctx.fillStyle = 'rgba(254, 243, 199, 0.98)';
          } else if (isSonarLocked) {
            ctx.fillStyle = 'rgba(255, 251, 235, 0.98)';
          } else if (isHovered) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.99)';
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
          }
          ctx.fill();

          ctx.shadowColor = 'transparent';
          ctx.lineWidth = isSonarLocked || isHovered ? 2.6 : 1.9;
          ctx.strokeStyle =
            actor.catchState !== 'none' || isSonarLocked
              ? '#F59E0B'
              : isHovered
                ? '#0284C7'
                : 'rgba(12, 74, 110, 0.65)';
          ctx.stroke();

          // Optional Pinyin row (on top of the 2-char word)
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          if (showPy && actor.pinyin) {
            ctx.font =
              '700 12px "Plus Jakarta Sans", "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.fillStyle = '#0369A1';
            ctx.fillText(actor.pinyin, actor.x, py + 13);
          }

          // Primary 2-character Chinese word in crisp KaiTi bold
          ctx.font =
            '800 26px "Kaiti SC", "STKaiti", "KaiTi", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillStyle = '#071D38';
          ctx.fillText(actor.word, actor.x, showPy ? py + 36 : py + 21);
          ctx.restore();
        }

        ctx.restore();
      }

      // 5. Splash & Catch Celebration Bubbles (pooled, zero-GC)
      for (const b of burstPoolRef.current) {
        if (!b.active) continue;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        if (b.isGolden) {
          ctx.fillStyle = `rgba(253, 224, 71, ${b.alpha * 0.85})`;
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(224, 242, 254, ${b.alpha * 0.45})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 255, 255, ${b.alpha * 0.9})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none"
        data-testid="ocean-fishing-canvas"
      />
    </div>
  );
};
