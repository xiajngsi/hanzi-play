/**
 * 100% procedural Web Audio API underwater soundscape effects for the Ocean Fishing Literacy Game.
 * Gentle, crystalline aquatic timbres tailored for 5-6 year old ears. Zero external audio assets.
 */

let ctx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function unlockOceanAudio(): void {
  getCtx();
}

export function setOceanAudioMuted(nextMuted: boolean): void {
  muted = nextMuted;
}

function playNote(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  peak = 0.13,
  delay = 0,
  endFreq?: number
): void {
  if (muted) return;
  const ac = getCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
  }

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(peak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** Light water droplet plink when hovering a fish */
export function playWaterHoverPlink(): void {
  const jitter = 0.94 + Math.random() * 0.12;
  playNote(520 * jitter, 0.09, 'sine', 0.04, 0, 790 * jitter);
}

/** Joyful water-splash + ascending ocean harp chime on catching the right fish */
export function playFishCatchSplash(): void {
  // Water bubble upward pop
  playNote(280, 0.12, 'sine', 0.11, 0, 620);
  playNote(440, 0.14, 'sine', 0.1, 0.05, 880);
  // Bright coastal marimba/harp triad
  playNote(523.25, 0.2, 'triangle', 0.13, 0.08);
  playNote(659.25, 0.22, 'triangle', 0.13, 0.15);
  playNote(783.99, 0.26, 'sine', 0.14, 0.22);
  playNote(1046.5, 0.36, 'sine', 0.11, 0.3);
}

/** Soft, non-scary bubble bloop on picking a wrong fish */
export function playGentleBubbleBoop(): void {
  playNote(340, 0.13, 'sine', 0.09, 0, 215);
  playNote(260, 0.11, 'sine', 0.06, 0.08, 320);
}

/** Gentle submarine sonar ping when hint tier 2 highlights the target fish */
export function playSonarHintPing(): void {
  playNote(880, 0.28, 'sine', 0.09, 0, 860);
  playNote(1320, 0.24, 'sine', 0.05, 0.09);
}

/** Celebratory ocean harvest fanfare when finishing all catches */
export function playHarvestFanfare(): void {
  const freqs = [523.25, 587.33, 659.25, 783.99, 1046.5, 987.77, 1046.5];
  const delays = [0, 0.09, 0.18, 0.28, 0.4, 0.54, 0.64];
  const durs = [0.15, 0.15, 0.18, 0.2, 0.24, 0.14, 0.56];
  freqs.forEach((f, i) => {
    playNote(f, durs[i], i % 2 === 0 ? 'triangle' : 'sine', 0.13, delays[i]);
  });
}
