import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CosmicGameState,
  CosmicPlanetNode,
  CosmicSession,
} from '../utils/cosmicGameEngine';
import { getActiveTargetPlanetIds } from '../utils/cosmicGameEngine';
import type { HandGestureOutput } from '../utils/handGestureEngine';

export interface CosmicStageEffectTrigger {
  id: number;
  kind: 'collect' | 'link' | 'absorb' | 'wrong' | 'victory';
  planetId?: string;
}

interface CosmicGalaxyStageProps {
  session: CosmicSession;
  gameState: CosmicGameState;
  isTitleMode: boolean;
  isPaused: boolean;
  spotlightPlanetId: string | null;
  resetViewSignal: number;
  effectTrigger: CosmicStageEffectTrigger | null;
  gestureRef: React.MutableRefObject<HandGestureOutput | null>;
  onSelectPlanet: (planetId: string) => void;
  onHoverPlanetChange?: (planet: CosmicPlanetNode | null) => void;
}

// Reusable scratch math objects (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Procedural soft circular star sprite texture so Points render as luminous orbs, never harsh squares. */
function createStarGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 248, 225, 0.85)');
  grad.addColorStop(0.62, 'rgba(180, 215, 255, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** High-DPI Kai-script character planet medallion texture (512x512, crisp at any viewing angle). */
function createCharacterCardTexture(
  planet: CosmicPlanetNode,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const r = 212;

  ctx.clearRect(0, 0, size, size);

  // Outer warm/cool aura ring
  const isReview = planet.role === 'review-stuck' || planet.role === 'review-due';
  const ringHex = isReview ? '#F59E0B' : '#2DD4BF';
  const glowGrad = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, size / 2);
  glowGrad.addColorStop(0, isReview ? 'rgba(245, 158, 11, 0.34)' : 'rgba(45, 212, 191, 0.3)');
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.fill();

  // Deep-space translucent medallion core
  const bodyGrad = ctx.createRadialGradient(cx - 48, cy - 58, 26, cx, cy, r);
  bodyGrad.addColorStop(0, '#1B2E59');
  bodyGrad.addColorStop(0.7, '#0D1836');
  bodyGrad.addColorStop(1, '#081026');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp double orbital rim
  ctx.strokeStyle = ringHex;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 22, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle Tianzige crosshair behind character for visual familiarity
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 118, cy + 12);
  ctx.lineTo(cx + 118, cy + 12);
  ctx.moveTo(cx, cy - 102);
  ctx.lineTo(cx, cy + 126);
  ctx.stroke();
  ctx.restore();

  // Pinyin at top
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 44px "Plus Jakarta Sans", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(planet.pinyin, cx, cy - 128);

  // Hero Chinese character (smooth vector KaiTi on macOS/Windows, smooth Noto Sans CJK on Linux/Web)
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = isReview ? 'rgba(245, 158, 11, 0.55)' : 'rgba(56, 189, 248, 0.5)';
  ctx.shadowBlur = 18;
  ctx.font = '700 214px "Kaiti SC", "STKaiti", "KaiTi", "Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(planet.char, cx, cy + 18);
  ctx.shadowBlur = 0;

  // Bottom radical indicator text (clean unboxed label)
  ctx.fillStyle = isReview ? '#FCD34D' : '#99F6E4';
  ctx.font = '600 32px "Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  const footerText = isReview
    ? `${planet.radicalSymbol} · 待复习`
    : `${planet.radicalSymbol} · ${planet.radicalName.slice(0, 3)}`;
  ctx.fillText(footerText, cx, cy + 150);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** High-DPI central Radical Nebula emblem texture for radical-nebula mode. */
function createRadicalCoreTexture(
  core: NonNullable<CosmicSession['radicalCore']>,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 32, cx, cy, 240);
  grad.addColorStop(0, 'rgba(254, 243, 199, 0.98)');
  grad.addColorStop(0.45, 'rgba(245, 158, 11, 0.85)');
  grad.addColorStop(0.82, 'rgba(217, 119, 6, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 182px "Kaiti SC", "STKaiti", "KaiTi", "Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(core.symbol, cx, cy - 16);

  ctx.fillStyle = '#FFFBEB';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.8)';
  ctx.shadowBlur = 10;
  ctx.font = '700 36px "Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`${core.name} · ${core.meaningTag}`, cx, cy + 124);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

interface PlanetVisualRig {
  node: CosmicPlanetNode;
  root: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  dustPoints: THREE.Points;
  cardSprite: THREE.Sprite;
  proxyMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  hitFlash: number;
  absorbProgress: number; // 0 = normal, >0 = flying into central nebula
}

interface PooledParticle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  targetCenter: boolean;
}

export const CosmicGalaxyStage: React.FC<CosmicGalaxyStageProps> = ({
  session,
  gameState,
  isTitleMode,
  isPaused,
  spotlightPlanetId,
  resetViewSignal,
  effectTrigger,
  gestureRef,
  onSelectPlanet,
  onHoverPlanetChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Store latest React state/callbacks in refs so WebGLRenderer mounts ONCE and never resets!
  const gameStateRef = useRef(gameState);
  const isTitleRef = useRef(isTitleMode);
  const isPausedRef = useRef(isPaused);
  const spotlightRef = useRef(spotlightPlanetId);
  const onSelectRef = useRef(onSelectPlanet);
  const onHoverRef = useRef(onHoverPlanetChange);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  useEffect(() => {
    isTitleRef.current = isTitleMode;
  }, [isTitleMode]);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);
  useEffect(() => {
    spotlightRef.current = spotlightPlanetId;
    if (spotlightPlanetId) {
      clearManualOverrideFnRef.current?.();
    }
  }, [spotlightPlanetId]);
  useEffect(() => {
    onSelectRef.current = onSelectPlanet;
  }, [onSelectPlanet]);
  useEffect(() => {
    onHoverRef.current = onHoverPlanetChange;
  }, [onHoverPlanetChange]);

  // Ref hooks into imperative Three.js scene controllers
  const rebuildPlanetsFnRef = useRef<((nextSession: CosmicSession) => void) | null>(null);
  const resetCameraFnRef = useRef<(() => void) | null>(null);
  const clearManualOverrideFnRef = useRef<(() => void) | null>(null);
  const triggerEffectFnRef = useRef<((trigger: CosmicStageEffectTrigger) => void) | null>(null);

  // Rebuild 3D planets when session changes (new game / mode switch)
  useEffect(() => {
    rebuildPlanetsFnRef.current?.(session);
  }, [session]);

  // Reset camera when user clicks "视角归位"
  useEffect(() => {
    if (resetViewSignal > 0) {
      resetCameraFnRef.current?.();
    }
  }, [resetViewSignal]);

  // Trigger particle fireworks / nebula absorption / shake on selection outcome
  useEffect(() => {
    if (effectTrigger) {
      triggerEffectFnRef.current?.(effectTrigger);
    }
  }, [effectTrigger]);

  // Mount WebGLRenderer & Three.js scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070d1f);
    scene.fog = new THREE.FogExp2(0x070d1f, 0.0155);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 180);
    camera.position.set(0, 1.4, 18.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Mandatory studio environment map for glossy planetary cores & metallic rings
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Warm / cool lighting contrast (no flat white AmbientLight alone)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe6b3, 1.55);
    keyLight.position.set(14, 18, 16);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-16, -8, -14);
    scene.add(rimLight);

    const starTexture = createStarGlowTexture();

    // 1. Deep-space starfield & galactic dust swirl (Points)
    const bgGroup = new THREE.Group();
    scene.add(bgGroup);

    const starCount = 1400;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + Math.random() * 58;
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      starPositions[i * 3] = r * s * Math.cos(theta);
      starPositions[i * 3 + 1] = r * u;
      starPositions[i * 3 + 2] = r * s * Math.sin(theta);

      const tintPick = i % 5;
      if (tintPick === 0) _color.set('#FDE68A');
      else if (tintPick === 1) _color.set('#BAE6FD');
      else if (tintPick === 2) _color.set('#99F6E4');
      else _color.set('#F8FAFC');
      starColors[i * 3] = _color.r;
      starColors[i * 3 + 1] = _color.g;
      starColors[i * 3 + 2] = _color.b;
    }
    const bgStarsGeo = new THREE.BufferGeometry();
    bgStarsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    bgStarsGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const bgStarsMat = new THREE.PointsMaterial({
      size: 0.42,
      map: starTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bgStars = new THREE.Points(bgStarsGeo, bgStarsMat);
    bgGroup.add(bgStars);

    // Galactic particle spiral band
    const bandCount = 520;
    const bandPos = new Float32Array(bandCount * 3);
    const bandCol = new Float32Array(bandCount * 3);
    for (let i = 0; i < bandCount; i++) {
      const arm = i % 3;
      const dist = 5.5 + Math.random() * 14.5;
      const angle = dist * 0.42 + arm * ((Math.PI * 2) / 3) + (Math.random() - 0.5) * 0.65;
      bandPos[i * 3] = Math.cos(angle) * dist;
      bandPos[i * 3 + 1] = (Math.random() - 0.5) * 2.8;
      bandPos[i * 3 + 2] = Math.sin(angle) * dist;
      _color.setHSL(0.55 + (dist / 22) * 0.08, 0.65, 0.62);
      bandCol[i * 3] = _color.r;
      bandCol[i * 3 + 1] = _color.g;
      bandCol[i * 3 + 2] = _color.b;
    }
    const bandGeo = new THREE.BufferGeometry();
    bandGeo.setAttribute('position', new THREE.BufferAttribute(bandPos, 3));
    bandGeo.setAttribute('color', new THREE.BufferAttribute(bandCol, 3));
    const bandMat = new THREE.PointsMaterial({
      size: 0.28,
      map: starTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const galaxyBand = new THREE.Points(bandGeo, bandMat);
    galaxyBand.rotation.x = 0.24;
    bgGroup.add(galaxyBand);

    // 2. Zero-GC Pooled Particle Burst System (240 pre-allocated particles)
    const POOL_SIZE = 240;
    const pool: PooledParticle[] = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      life: 0,
      maxLife: 1,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      r: 1,
      g: 0.85,
      b: 0.35,
      targetCenter: false,
    }));
    const burstPosArr = new Float32Array(POOL_SIZE * 3);
    const burstColArr = new Float32Array(POOL_SIZE * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPosArr, 3));
    burstGeo.setAttribute('color', new THREE.BufferAttribute(burstColArr, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.58,
      map: starTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    burstPoints.frustumCulled = false;
    scene.add(burstPoints);
    let poolCursor = 0;

    const spawnBurst = (
      origin: THREE.Vector3,
      count: number,
      hexColor: string,
      targetCenter = false
    ) => {
      _color.set(hexColor);
      for (let i = 0; i < count; i++) {
        const p = pool[poolCursor];
        poolCursor = (poolCursor + 1) % POOL_SIZE;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const speed = targetCenter ? 2.5 + Math.random() * 2.5 : 3.2 + Math.random() * 5.2;
        p.active = true;
        p.life = 0;
        p.maxLife = targetCenter ? 0.85 + Math.random() * 0.35 : 0.65 + Math.random() * 0.45;
        p.x = origin.x + (Math.random() - 0.5) * 0.4;
        p.y = origin.y + (Math.random() - 0.5) * 0.4;
        p.z = origin.z + (Math.random() - 0.5) * 0.4;
        p.vx = Math.sin(phi) * Math.cos(theta) * speed;
        p.vy = Math.sin(phi) * Math.sin(theta) * speed;
        p.vz = Math.cos(phi) * speed;
        p.r = _color.r;
        p.g = _color.g;
        p.b = _color.b;
        p.targetCenter = targetCenter;
      }
    };

    // 3. Shared Geometries for Composite 4-Part Character Planets
    const sharedCoreGeo = new THREE.SphereGeometry(1.12, 24, 20);
    const sharedRingGeo = new THREE.TorusGeometry(1.62, 0.042, 10, 48);
    const sharedHaloGeo = new THREE.TorusGeometry(1.94, 0.065, 10, 48);
    const sharedProxyGeo = new THREE.SphereGeometry(1.95, 12, 10);
    const sharedProxyMat = new THREE.MeshBasicMaterial({ visible: false });

    // 4. Dynamic containers for planets, central radical nebula, and constellation links
    const planetsGroup = new THREE.Group();
    scene.add(planetsGroup);

    const linksGroup = new THREE.Group();
    scene.add(linksGroup);

    let nebulaCoreGroup: THREE.Group | null = null;
    let nebulaDisposableTextures: THREE.Texture[] = [];
    let nebulaDisposableGeos: THREE.BufferGeometry[] = [];
    let nebulaDisposableMats: THREE.Material[] = [];

    let planetRigs: PlanetVisualRig[] = [];
    let proxyMeshes: THREE.Object3D[] = [];
    let planetDisposableTextures: THREE.Texture[] = [];
    let planetDisposableGeos: THREE.BufferGeometry[] = [];
    let planetDisposableMats: THREE.Material[] = [];

    const clearPlanets = () => {
      while (planetsGroup.children.length > 0) {
        planetsGroup.remove(planetsGroup.children[0]);
      }
      planetDisposableTextures.forEach((t) => t.dispose());
      planetDisposableGeos.forEach((g) => g.dispose());
      planetDisposableMats.forEach((m) => m.dispose());
      planetDisposableTextures = [];
      planetDisposableGeos = [];
      planetDisposableMats = [];
      planetRigs = [];
      proxyMeshes = [];

      if (nebulaCoreGroup) {
        scene.remove(nebulaCoreGroup);
        nebulaCoreGroup = null;
      }
      nebulaDisposableTextures.forEach((t) => t.dispose());
      nebulaDisposableGeos.forEach((g) => g.dispose());
      nebulaDisposableMats.forEach((m) => m.dispose());
      nebulaDisposableTextures = [];
      nebulaDisposableGeos = [];
      nebulaDisposableMats = [];
    };

    const buildSessionVisuals = (nextSession: CosmicSession) => {
      clearPlanets();

      // Build each composite 4-part character particle planet
      nextSession.planets.forEach((node) => {
        const root = new THREE.Group();
        root.position.set(node.position.x, node.position.y, node.position.z);

        // Part 1: Translucent luminous crystal planet core (depthWrite:false so character billboard & stardust shine cleanly)
        const coreColor = new THREE.Color().setHSL(node.hue / 360, 0.72, 0.48);
        const coreMat = new THREE.MeshPhysicalMaterial({
          color: coreColor,
          emissive: coreColor.clone().multiplyScalar(0.45),
          roughness: 0.22,
          metalness: 0.15,
          clearcoat: 0.8,
          clearcoatRoughness: 0.22,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        });
        planetDisposableMats.push(coreMat);
        const coreMesh = new THREE.Mesh(sharedCoreGeo, coreMat);
        coreMesh.renderOrder = 2;
        root.add(coreMesh);

        // Part 2: Metallic planetary orbital ring
        const ringMat = new THREE.MeshStandardMaterial({
          color: node.role === 'review-stuck' || node.role === 'review-due' ? 0xfbbf24 : 0x5eead4,
          emissive:
            node.role === 'review-stuck' || node.role === 'review-due' ? 0x92400e : 0x115e59,
          emissiveIntensity: 0.55,
          metalness: 0.72,
          roughness: 0.24,
        });
        planetDisposableMats.push(ringMat);
        const ringMesh = new THREE.Mesh(sharedRingGeo, ringMat);
        ringMesh.rotation.set(node.ringTiltX, 0, node.ringTiltZ);
        root.add(ringMesh);

        // Part 3: Orbiting particle dust cloud around each planet (68 particles)
        const pCount = 68;
        const pPos = new Float32Array(pCount * 3);
        for (let i = 0; i < pCount; i++) {
          const ang = (i / pCount) * Math.PI * 2;
          const rad = 1.38 + (i % 5) * 0.14;
          pPos[i * 3] = Math.cos(ang) * rad;
          pPos[i * 3 + 1] = ((i % 7) - 3) * 0.12;
          pPos[i * 3 + 2] = Math.sin(ang) * rad;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        planetDisposableGeos.push(dustGeo);
        const dustMat = new THREE.PointsMaterial({
          color: node.role === 'review-stuck' || node.role === 'review-due' ? 0xfde68a : 0x99f6e4,
          size: 0.26,
          map: starTexture,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        planetDisposableMats.push(dustMat);
        const dustPoints = new THREE.Points(dustGeo, dustMat);
        dustPoints.rotation.set(node.ringTiltX, 0, node.ringTiltZ);
        root.add(dustPoints);

        // Part 4: Outer selection / spotlight halo ring
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        planetDisposableMats.push(haloMat);
        const haloMesh = new THREE.Mesh(sharedHaloGeo, haloMat);
        root.add(haloMesh);

        // Part 5: Razor-sharp Kai-script billboard character face positioned cleanly on front face toward camera
        const cardTex = createCharacterCardTexture(node, maxAnisotropy);
        planetDisposableTextures.push(cardTex);
        const spriteMat = new THREE.SpriteMaterial({
          map: cardTex,
          transparent: true,
          depthTest: true,
          depthWrite: false,
        });
        planetDisposableMats.push(spriteMat);
        const cardSprite = new THREE.Sprite(spriteMat);
        cardSprite.scale.set(2.55, 2.55, 1);
        cardSprite.renderOrder = 6;
        root.add(cardSprite);

        // Invisible simplified raycast collision sphere
        const proxyMesh = new THREE.Mesh(sharedProxyGeo, sharedProxyMat);
        proxyMesh.userData.planetId = node.id;
        root.add(proxyMesh);
        proxyMeshes.push(proxyMesh);

        planetsGroup.add(root);
        planetRigs.push({
          node,
          root,
          coreMesh,
          ringMesh,
          haloMesh,
          dustPoints,
          cardSprite,
          proxyMesh,
          basePos: new THREE.Vector3(node.position.x, node.position.y, node.position.z),
          hitFlash: 0,
          absorbProgress: 0,
        });
      });

      // Build central Radical Nebula Vortex Core in radical-nebula mode
      if (nextSession.radicalCore) {
        const coreGroup = new THREE.Group();

        const coreGeo = new THREE.SphereGeometry(1.55, 28, 24);
        const coreMat = new THREE.MeshPhysicalMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.65,
          roughness: 0.18,
          metalness: 0.3,
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
        });
        nebulaDisposableGeos.push(coreGeo);
        nebulaDisposableMats.push(coreMat);
        const nebulaSphere = new THREE.Mesh(coreGeo, coreMat);
        nebulaSphere.renderOrder = 2;
        coreGroup.add(nebulaSphere);

        const outerRingGeo = new THREE.TorusGeometry(2.55, 0.08, 12, 64);
        const outerRingMat = new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
          metalness: 0.75,
          roughness: 0.2,
        });
        nebulaDisposableGeos.push(outerRingGeo);
        nebulaDisposableMats.push(outerRingMat);
        const r1 = new THREE.Mesh(outerRingGeo, outerRingMat);
        r1.rotation.set(0.65, 0.2, 0);
        r1.name = 'nebulaRing1';
        coreGroup.add(r1);

        const r2 = new THREE.Mesh(outerRingGeo, outerRingMat);
        r2.rotation.set(-0.55, 0.7, 0.4);
        r2.scale.setScalar(1.16);
        r2.name = 'nebulaRing2';
        coreGroup.add(r2);

        // Swirling nebula particle cloud (260 particles)
        const nCount = 260;
        const nPos = new Float32Array(nCount * 3);
        for (let i = 0; i < nCount; i++) {
          const a = (i / nCount) * Math.PI * 10;
          const r = 1.85 + (i / nCount) * 1.95;
          nPos[i * 3] = Math.cos(a) * r;
          nPos[i * 3 + 1] = (Math.random() - 0.5) * 1.2;
          nPos[i * 3 + 2] = Math.sin(a) * r;
        }
        const nGeo = new THREE.BufferGeometry();
        nGeo.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
        nebulaDisposableGeos.push(nGeo);
        const nMat = new THREE.PointsMaterial({
          color: 0xfde68a,
          size: 0.3,
          map: starTexture,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        nebulaDisposableMats.push(nMat);
        const vortexPoints = new THREE.Points(nGeo, nMat);
        vortexPoints.name = 'nebulaVortex';
        coreGroup.add(vortexPoints);

        // Giant crisp Radical symbol billboard positioned cleanly on front face toward camera
        const radTex = createRadicalCoreTexture(nextSession.radicalCore, maxAnisotropy);
        nebulaDisposableTextures.push(radTex);
        const radSpriteMat = new THREE.SpriteMaterial({
          map: radTex,
          transparent: true,
          depthTest: true,
          depthWrite: false,
        });
        nebulaDisposableMats.push(radSpriteMat);
        const radSprite = new THREE.Sprite(radSpriteMat);
        radSprite.name = 'nebulaRadSprite';
        radSprite.scale.set(3.4, 3.4, 1);
        radSprite.renderOrder = 7;
        coreGroup.add(radSprite);

        scene.add(coreGroup);
        nebulaCoreGroup = coreGroup;
      }
    };

    rebuildPlanetsFnRef.current = buildSessionVisuals;
    buildSessionVisuals(session);

    // Constellation Link Line Cache (for word-link mode)
    let renderedLinksKey = '';
    let linkDisposables: Array<THREE.BufferGeometry | THREE.Material> = [];
    const syncConstellationLinks = (state: CosmicGameState) => {
      const key = JSON.stringify(state.completedLinks) + '|' + (state.activeAnchorPlanetId ?? '');
      if (key === renderedLinksKey) return;
      renderedLinksKey = key;

      while (linksGroup.children.length > 0) {
        linksGroup.remove(linksGroup.children[0]);
      }
      linkDisposables.forEach((d) => d.dispose());
      linkDisposables = [];

      const byId = new Map(planetRigs.map((r) => [r.node.id, r]));
      for (const [fromId, toId] of state.completedLinks) {
        const a = byId.get(fromId);
        const b = byId.get(toId);
        if (!a || !b) continue;
        const pts = [a.basePos.clone(), b.basePos.clone()];
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.95,
        });
        linkDisposables.push(geo, mat);
        linksGroup.add(new THREE.Line(geo, mat));
      }
    };

    // Camera spherical rig with smooth exponential damping
    const camRig = {
      yaw: 0,
      targetYaw: 0,
      pitch: 0.08,
      targetPitch: 0.08,
      radius: 18.5,
      targetRadius: 18.5,
      panX: 0,
      targetPanX: 0,
      panY: 0,
      targetPanY: 0,
      trauma: 0,
      hitstop: 0,
      manualOverrideUntil: 0,
    };

    resetCameraFnRef.current = () => {
      camRig.targetYaw = 0;
      camRig.targetPitch = 0.08;
      camRig.targetRadius = 18.5;
      camRig.targetPanX = 0;
      camRig.targetPanY = 0;
    };

    clearManualOverrideFnRef.current = () => {
      camRig.manualOverrideUntil = 0;
    };

    triggerEffectFnRef.current = (trigger) => {
      const rig = trigger.planetId
        ? planetRigs.find((p) => p.node.id === trigger.planetId)
        : undefined;
      if (trigger.kind === 'collect' || trigger.kind === 'link') {
        camRig.hitstop = 0.045;
        camRig.trauma = Math.min(1, camRig.trauma + 0.35);
        if (rig) {
          rig.hitFlash = 1;
          spawnBurst(rig.root.position, 44, trigger.kind === 'link' ? '#FBBF24' : '#34D399', false);
        }
      } else if (trigger.kind === 'absorb') {
        camRig.hitstop = 0.045;
        camRig.trauma = Math.min(1, camRig.trauma + 0.3);
        if (rig) {
          rig.hitFlash = 1;
          rig.absorbProgress = 0.01;
          spawnBurst(rig.root.position, 52, '#FBBF24', true);
        }
      } else if (trigger.kind === 'wrong') {
        camRig.trauma = Math.min(1, camRig.trauma + 0.22);
        if (rig) {
          rig.hitFlash = -0.8;
        }
      } else if (trigger.kind === 'victory') {
        camRig.trauma = Math.min(1, camRig.trauma + 0.45);
        spawnBurst(new THREE.Vector3(0, 1, 0), 90, '#FBBF24', false);
        spawnBurst(new THREE.Vector3(-4, 0, 2), 60, '#2DD4BF', false);
        spawnBurst(new THREE.Vector3(4, 1, -2), 60, '#F97316', false);
      }
    };

    // Unified pointer / touch / keyboard input state
    const keysPressed = new Set<string>();
    let pointerDown = false;
    let pointerButton = 0;
    let pointerMovedDist = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let mouseNdc: { x: number; y: number } | null = null;
    let hoveredPlanetId: string | null = null;
    let lastPinchDist = 0;
    const activeTouches = new Map<number, { x: number; y: number }>();

    const updateMouseNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      mouseNdc = {
        x: ((clientX - rect.left) / rect.width) * 2 - 1,
        y: -((clientY - rect.top) / rect.height) * 2 + 1,
      };
    };

    const raycastAtNdc = (nx: number, ny: number): string | null => {
      _ndc.set(nx, ny);
      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObjects(proxyMeshes, false);
      for (const hit of hits) {
        if (hit.object.parent && !hit.object.parent.visible) continue;
        const pid = hit.object.userData.planetId as string | undefined;
        if (!pid) continue;
        const rig = planetRigs.find((r) => r.node.id === pid);
        if (rig && rig.absorbProgress > 0) continue;
        return pid;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouches.size === 2) {
        const pts = Array.from(activeTouches.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pointerDown = false;
        return;
      }
      pointerDown = true;
      pointerButton = e.button;
      pointerMovedDist = 0;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      updateMouseNdc(e.clientX, e.clientY);
      camRig.manualOverrideUntil = performance.now() + 2500;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      // Two-finger touch pinch zoom
      if (activeTouches.size === 2) {
        const pts = Array.from(activeTouches.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          const delta = (dist - lastPinchDist) * 0.04;
          camRig.targetRadius = THREE.MathUtils.clamp(camRig.targetRadius - delta, 10.5, 28);
        }
        lastPinchDist = dist;
        return;
      }

      updateMouseNdc(e.clientX, e.clientY);

      if (!pointerDown || isTitleRef.current || isPausedRef.current) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      pointerMovedDist += Math.hypot(dx, dy);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      camRig.manualOverrideUntil = performance.now() + 2500;

      if (pointerButton === 2 || e.shiftKey) {
        // Right drag or Shift+drag pans
        camRig.targetPanX = THREE.MathUtils.clamp(camRig.targetPanX - dx * 0.018, -5.5, 5.5);
        camRig.targetPanY = THREE.MathUtils.clamp(camRig.targetPanY + dy * 0.018, -4.5, 4.5);
      } else {
        // Primary drag rotates 3D galaxy smoothly
        camRig.targetYaw -= dx * 0.0075;
        camRig.targetPitch = THREE.MathUtils.clamp(
          camRig.targetPitch + dy * 0.006,
          -0.95,
          0.95
        );
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activeTouches.delete(e.pointerId);
      if (activeTouches.size < 2) lastPinchDist = 0;
      const wasClick = pointerDown && pointerMovedDist < 8 && pointerButton === 0;
      pointerDown = false;

      if (wasClick && !isTitleRef.current && !isPausedRef.current) {
        updateMouseNdc(e.clientX, e.clientY);
        if (mouseNdc) {
          const hitId = raycastAtNdc(mouseNdc.x, mouseNdc.y);
          if (hitId) {
            onSelectRef.current(hitId);
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (isTitleRef.current || isPausedRef.current) return;
      e.preventDefault();
      camRig.targetRadius = THREE.MathUtils.clamp(
        camRig.targetRadius + e.deltaY * 0.012,
        10.5,
        28
      );
      camRig.manualOverrideUntil = performance.now() + 2000;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onKeyDown = (e: KeyboardEvent) => {
      keysPressed.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.delete(e.code);
    };
    const clearHeldInputs = () => {
      keysPressed.clear();
      pointerDown = false;
      activeTouches.clear();
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });
    domEl.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeldInputs);
    const onVisChange = () => {
      if (document.hidden) clearHeldInputs();
    };
    document.addEventListener('visibilitychange', onVisChange);

    // Context loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    domEl.addEventListener('webglcontextlost', onContextLost);

    // Live ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 320);
      const h = Math.max(entry.contentRect.height, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Pre-warm shaders on real GPU only (skip on software WebGL per threejs skill)
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Frame loop with software-WebGL afterDraw pacing
    let disposed = false;
    let frameId = 0;
    let lastTimeMs = performance.now();
    let elapsed = 0;
    let lastRaycastMs = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const nowMs = performance.now();
      const rawDt = (nowMs - lastTimeMs) / 1000;
      lastTimeMs = nowMs;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const paused = isPausedRef.current;
      const titleMode = isTitleRef.current;
      const state = gameStateRef.current;

      // Sim-level hitstop freeze (visual shake/flash still tick in real dt)
      let simDt = paused ? 0 : dt;
      if (camRig.hitstop > 0) {
        camRig.hitstop = Math.max(0, camRig.hitstop - dt);
        simDt = 0;
      }
      elapsed += simDt;

      // 1. Apply continuous controls (Title tour, Keyboard WASD/Arrows, Hand Gestures)
      if (titleMode) {
        camRig.targetYaw += dt * 0.16;
        camRig.targetPitch = Math.sin(elapsed * 0.25) * 0.12 + 0.08;
        camRig.targetRadius = 20.5 + Math.sin(elapsed * 0.32) * 0.8;
        camRig.targetPanX = 0;
        camRig.targetPanY = -2.35;
      } else if (!paused) {
        // Keyboard controls (WASD + Arrows + +/- zoom)
        const rotSpeed = 1.45 * dt;
        const panSpeed = 4.2 * dt;
        if (keysPressed.has('ArrowLeft') || keysPressed.has('KeyA')) camRig.targetYaw += rotSpeed;
        if (keysPressed.has('ArrowRight') || keysPressed.has('KeyD')) camRig.targetYaw -= rotSpeed;
        if (keysPressed.has('ArrowUp') || keysPressed.has('KeyW'))
          camRig.targetPitch = THREE.MathUtils.clamp(camRig.targetPitch + rotSpeed * 0.7, -0.95, 0.95);
        if (keysPressed.has('ArrowDown') || keysPressed.has('KeyS'))
          camRig.targetPitch = THREE.MathUtils.clamp(camRig.targetPitch - rotSpeed * 0.7, -0.95, 0.95);
        if (keysPressed.has('KeyQ') || keysPressed.has('Minus'))
          camRig.targetRadius = THREE.MathUtils.clamp(camRig.targetRadius + panSpeed * 2.2, 10.5, 28);
        if (keysPressed.has('KeyE') || keysPressed.has('Equal'))
          camRig.targetRadius = THREE.MathUtils.clamp(camRig.targetRadius - panSpeed * 2.2, 10.5, 28);

        // Live Hand Gesture control frame
        const g = gestureRef.current;
        if (g && g.mode !== 'idle') {
          if (g.mode === 'two-hand-zoom') {
            camRig.targetRadius = THREE.MathUtils.clamp(
              camRig.targetRadius - g.zoomDelta * 8.5,
              10.5,
              28
            );
            camRig.targetPanX = THREE.MathUtils.clamp(
              camRig.targetPanX + g.panDelta.x * 0.45,
              -5.5,
              5.5
            );
            camRig.targetPanY = THREE.MathUtils.clamp(
              camRig.targetPanY + g.panDelta.y * 0.45,
              -4.5,
              4.5
            );
            camRig.manualOverrideUntil = nowMs + 1500;
          } else {
            camRig.targetYaw -= g.rotateDelta.yaw * 0.9;
            camRig.targetPitch = THREE.MathUtils.clamp(
              camRig.targetPitch + g.rotateDelta.pitch * 0.75,
              -0.95,
              0.95
            );
            camRig.targetPanX = THREE.MathUtils.clamp(
              camRig.targetPanX + g.panDelta.x * 0.9,
              -5.5,
              5.5
            );
            camRig.targetPanY = THREE.MathUtils.clamp(
              camRig.targetPanY + g.panDelta.y * 0.9,
              -4.5,
              4.5
            );
            if (Math.abs(g.rotateDelta.yaw) > 0.01) {
              camRig.manualOverrideUntil = nowMs + 1200;
            }
          }

          // Edge-triggered pinch selection at gesture cursor!
          if (g.justPinched && g.cursorNdc) {
            const hitId = raycastAtNdc(g.cursorNdc.x, g.cursorNdc.y);
            // Consume edge flag so we never fire twice if React hasn't ticked
            g.justPinched = false;
            if (hitId) {
              onSelectRef.current(hitId);
            }
          }
        }

        // Gentle Tier-2 spotlight assist (smoothly brings target planet to center of view)
        const spId = spotlightRef.current;
        if (spId && nowMs > camRig.manualOverrideUntil) {
          const spRig = planetRigs.find((r) => r.node.id === spId);
          if (spRig) {
            const desiredYaw = Math.atan2(spRig.basePos.x, spRig.basePos.z);
            const horiz = Math.hypot(spRig.basePos.x, spRig.basePos.z);
            const desiredPitch = THREE.MathUtils.clamp(
              Math.atan2(spRig.basePos.y, Math.max(0.1, horiz)),
              -0.75,
              0.75
            );
            // Shortest angular path for yaw
            let diff = desiredYaw - camRig.targetYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const aimSpeed = Math.min(1, dt * 6.5);
            camRig.targetYaw += diff * aimSpeed;
            camRig.targetPitch += (desiredPitch - camRig.targetPitch) * aimSpeed;
            camRig.targetPanX += (0 - camRig.targetPanX) * aimSpeed;
            camRig.targetPanY += (0 - camRig.targetPanY) * aimSpeed;
            camRig.targetRadius += (16.2 - camRig.targetRadius) * Math.min(1, dt * 4.5);
          }
        }
      }

      // Exponentially damp camera rig
      const dampK = 7.5;
      camRig.yaw = THREE.MathUtils.damp(camRig.yaw, camRig.targetYaw, dampK, dt);
      camRig.pitch = THREE.MathUtils.damp(camRig.pitch, camRig.targetPitch, dampK, dt);
      camRig.radius = THREE.MathUtils.damp(camRig.radius, camRig.targetRadius, dampK, dt);
      camRig.panX = THREE.MathUtils.damp(camRig.panX, camRig.targetPanX, dampK, dt);
      camRig.panY = THREE.MathUtils.damp(camRig.panY, camRig.targetPanY, dampK, dt);

      // Compute camera position + trauma shake
      const cosPitch = Math.cos(camRig.pitch);
      const camX = Math.sin(camRig.yaw) * cosPitch * camRig.radius + camRig.panX;
      const camY = Math.sin(camRig.pitch) * camRig.radius + camRig.panY;
      const camZ = Math.cos(camRig.yaw) * cosPitch * camRig.radius;

      camRig.trauma = Math.max(0, camRig.trauma - dt * 1.75);
      const shakeAmp = camRig.trauma * camRig.trauma * 0.42;
      const shakeX = shakeAmp * Math.sin(nowMs * 0.055);
      const shakeY = shakeAmp * Math.cos(nowMs * 0.071);

      camera.position.set(camX + shakeX, camY + shakeY, camZ);
      camera.lookAt(camRig.panX, camRig.panY, 0);

      // 2. Throttled raycast hover detection (from active hand cursor OR mouse cursor)
      if (!titleMode && !paused && nowMs - lastRaycastMs >= 45) {
        lastRaycastMs = nowMs;
        const g = gestureRef.current;
        const activeCursor = g && g.cursorNdc ? g.cursorNdc : mouseNdc;
        const nextHover = activeCursor ? raycastAtNdc(activeCursor.x, activeCursor.y) : null;
        if (nextHover !== hoveredPlanetId) {
          hoveredPlanetId = nextHover;
          const found = nextHover
            ? planetRigs.find((r) => r.node.id === nextHover)?.node ?? null
            : null;
          onHoverRef.current?.(found);
          domEl.style.cursor = found ? 'pointer' : 'grab';
        }
      }

      // 3. Animate starfield, planets, nebula core & constellation links
      bgGroup.rotation.y += simDt * 0.015;
      galaxyBand.rotation.y -= simDt * 0.032;

      const activeTargets = new Set(getActiveTargetPlanetIds(state));
      const collectedSet = new Set(state.collectedPlanetIds);

      for (let i = 0; i < planetRigs.length; i++) {
        const rig = planetRigs[i];
        const isCollected = collectedSet.has(rig.node.id);
        const isHovered = rig.node.id === hoveredPlanetId;
        const isAnchor = state.activeAnchorPlanetId === rig.node.id;
        const isHintTarget =
          !titleMode &&
          activeTargets.has(rig.node.id) &&
          (state.hintTier >= 1 || spotlightRef.current === rig.node.id);

        // Gentle vertical floating bob
        const bobY = Math.sin(elapsed * 1.15 + rig.node.phase) * 0.24;
        if (rig.absorbProgress > 0 && rig.absorbProgress < 1) {
          rig.absorbProgress = Math.min(1, rig.absorbProgress + dt * 1.6);
          const ease = 1 - Math.pow(1 - rig.absorbProgress, 3);
          rig.root.position.lerpVectors(rig.basePos, _vec3A.set(0, 0, 0), ease);
          const s = Math.max(0.05, 1 - ease * 0.92);
          rig.root.scale.setScalar(s);
          rig.root.visible = rig.absorbProgress < 0.98;
        } else if (isCollected && state.session.mode === 'radical-nebula') {
          rig.root.visible = false;
        } else {
          rig.root.visible = true;
          rig.root.position.set(rig.basePos.x, rig.basePos.y + bobY, rig.basePos.z);

          const targetScale =
            rig.node.scale *
            (isHovered ? 1.18 : isAnchor ? 1.15 : isHintTarget && state.hintTier >= 2 ? 1.2 : 1) *
            (isCollected ? 0.78 : 1);
          const nextS = THREE.MathUtils.damp(rig.root.scale.x, targetScale, 10, dt);
          rig.root.scale.setScalar(nextS);
        }

        // Spin planetary ring and orbiting particle cloud, and float character sprite cleanly in front of sphere & ring toward camera
        rig.ringMesh.rotation.z += simDt * (isHovered ? 1.6 : 0.45);
        rig.dustPoints.rotation.y += simDt * (isHovered ? 1.4 : 0.55);
        rig.haloMesh.lookAt(camera.position);
        _vec3A.subVectors(camera.position, rig.root.position).normalize();
        rig.cardSprite.position.copy(_vec3A).multiplyScalar(1.86);

        // Selection / hint halo opacity & color
        const haloMat = rig.haloMesh.material as THREE.MeshBasicMaterial;
        if (isHovered || isAnchor) {
          haloMat.color.setHex(isAnchor ? 0xfbbf24 : 0x2dd4bf);
          haloMat.opacity = 0.88;
        } else if (isHintTarget) {
          haloMat.color.setHex(0xf59e0b);
          haloMat.opacity = 0.45 + Math.sin(elapsed * 5.2) * 0.35;
        } else {
          haloMat.opacity = THREE.MathUtils.damp(haloMat.opacity, 0, 10, dt);
        }

        // Hit flash decay
        if (Math.abs(rig.hitFlash) > 0.01) {
          rig.hitFlash = THREE.MathUtils.damp(rig.hitFlash, 0, 8, dt);
          const cMat = rig.coreMesh.material as THREE.MeshPhysicalMaterial;
          if (rig.hitFlash > 0) {
            cMat.emissiveIntensity = 0.45 + rig.hitFlash * 2.2;
          } else {
            // Subtle warm shake offset on wrong pick
            rig.root.position.x += Math.sin(nowMs * 0.08) * Math.abs(rig.hitFlash) * 0.32;
          }
        }

        // Dim collected planets subtly in voice-hunt so remaining ones pop
        const spriteMat = rig.cardSprite.material as THREE.SpriteMaterial;
        spriteMat.opacity = isCollected ? 0.42 : 1;
      }

      // Animate central radical nebula core & keep radical billboard cleanly on front face outside rings
      if (nebulaCoreGroup) {
        const r1 = nebulaCoreGroup.getObjectByName('nebulaRing1');
        const r2 = nebulaCoreGroup.getObjectByName('nebulaRing2');
        const vortex = nebulaCoreGroup.getObjectByName('nebulaVortex');
        const radSprite = nebulaCoreGroup.getObjectByName('nebulaRadSprite');
        if (r1) r1.rotation.z += simDt * 0.65;
        if (r2) r2.rotation.x -= simDt * 0.52;
        if (vortex) vortex.rotation.y += simDt * 0.85;
        if (radSprite) {
          _vec3A.copy(camera.position).normalize().multiplyScalar(3.15);
          radSprite.position.copy(_vec3A);
        }
      }

      syncConstellationLinks(state);

      // 4. Update zero-GC pooled burst particles in-place
      let anyParticleChanged = false;
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) {
          burstPosArr[i * 3] = 9999;
          burstPosArr[i * 3 + 1] = 9999;
          burstPosArr[i * 3 + 2] = 9999;
          continue;
        }
        anyParticleChanged = true;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          burstPosArr[i * 3] = 9999;
          burstPosArr[i * 3 + 1] = 9999;
          burstPosArr[i * 3 + 2] = 9999;
          continue;
        }
        if (p.targetCenter) {
          // Pull particles smoothly into the central Radical Nebula at (0,0,0)
          _vec3B.set(-p.x, -p.y, -p.z);
          p.vx += _vec3B.x * dt * 6.5;
          p.vy += _vec3B.y * dt * 6.5;
          p.vz += _vec3B.z * dt * 6.5;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.vz *= 0.94;
        } else {
          p.vx *= 0.95;
          p.vy *= 0.95;
          p.vz *= 0.95;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const fade = 1 - p.life / p.maxLife;
        burstPosArr[i * 3] = p.x;
        burstPosArr[i * 3 + 1] = p.y;
        burstPosArr[i * 3 + 2] = p.z;
        burstColArr[i * 3] = p.r * fade;
        burstColArr[i * 3 + 1] = p.g * fade;
        burstColArr[i * 3 + 2] = p.b * fade;
      }
      if (anyParticleChanged) {
        burstGeo.attributes.position.needsUpdate = true;
        burstGeo.attributes.color.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeldInputs);
      document.removeEventListener('visibilitychange', onVisChange);
      domEl.removeEventListener('webglcontextlost', onContextLost);

      clearPlanets();
      linkDisposables.forEach((d) => d.dispose());
      bgStarsGeo.dispose();
      bgStarsMat.dispose();
      bandGeo.dispose();
      bandMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      sharedCoreGeo.dispose();
      sharedRingGeo.dispose();
      sharedHaloGeo.dispose();
      sharedProxyGeo.dispose();
      sharedProxyMat.dispose();
      starTexture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="cosmic-webgl-stage"
      className="w-full h-full relative select-none"
      aria-label="3D 生字粒子宇宙互动舞台"
    />
  );
};
