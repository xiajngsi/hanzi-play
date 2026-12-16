/**
 * 100% procedural Web Audio API sound effects for the 3D Cosmic Literacy Galaxy.
 * Zero external audio assets / zero 404 risk. Warm, gentle timbres suited for 5-6yo ears.
 */

let audioCtx: AudioContext | null = null;
let muted = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockCosmicAudio(): void {
  getAudioContext();
}

export function setCosmicAudioMuted(nextMuted: boolean): void {
  muted = nextMuted;
}

export function isCosmicAudioMuted(): boolean {
  return muted;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  delay = 0,
  endFreq?: number
): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Light crystalline shimmer when aiming at a star planet */
export function playStarHoverChime(): void {
  const jitter = 0.94 + Math.random() * 0.12;
  playTone(660 * jitter, 0.11, 'sine', 0.045, 0, 880 * jitter);
}

/** Joyful pentatonic star-catch chime */
export function playStarCollectChime(): void {
  playTone(523.25, 0.18, 'triangle', 0.14, 0);
  playTone(659.25, 0.2, 'triangle', 0.14, 0.07);
  playTone(783.99, 0.26, 'sine', 0.15, 0.14);
  playTone(1046.5, 0.36, 'sine', 0.12, 0.22);
}

/** Warm ascending chord when linking a 2-character constellation */
export function playConstellationLinkChime(): void {
  playTone(440, 0.24, 'triangle', 0.12, 0);
  playTone(554.37, 0.26, 'triangle', 0.12, 0.06);
  playTone(659.25, 0.32, 'sine', 0.13, 0.12);
  playTone(880, 0.45, 'sine', 0.12, 0.18);
}

/** Swirling nebula absorption sweep */
export function playNebulaAbsorbChime(): void {
  playTone(320, 0.32, 'sine', 0.1, 0, 740);
  playTone(587.33, 0.24, 'triangle', 0.12, 0.14);
  playTone(880, 0.34, 'sine', 0.12, 0.22);
}

/** Soft, non-scary wooden boop for a wrong guess */
export function playGentleRetryBoop(): void {
  playTone(310, 0.14, 'sine', 0.09, 0, 240);
}

/** Bright victory fanfare when completing the galaxy round */
export function playGalaxyVictoryFanfare(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  const delays = [0, 0.1, 0.2, 0.32, 0.48, 0.58];
  const durations = [0.16, 0.16, 0.18, 0.24, 0.14, 0.55];
  notes.forEach((n, i) => {
    playTone(n, durations[i], i % 2 === 0 ? 'triangle' : 'sine', 0.14, delays[i]);
  });
}
