import type { CraftToyThemeId } from './craftThemeEngine';

export type CraftSoundAction = 'pull' | 'spin' | 'flip' | 'snap';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.12
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Plays a lightweight, cheerful cartoon sound effect matched to the active toy theme
 * (e.g., beatbox kick + synth pop for 节奏盒子, bubble pop for 动物乐园, dino marimba, train chime).
 */
export function playCraftToySound(
  themeId: CraftToyThemeId,
  action: CraftSoundAction,
  enabled = true
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (themeId === 'beatbox') {
      // Fun Sprunki / Incredibox-style beatbox bass kick + bouncy synth chord!
      if (action === 'pull' || action === 'snap') {
        playTone(ctx, 150, 52, 0, 0.11, 'sine', 0.18);
        playTone(ctx, 523.25, 659.25, 0.07, 0.12, 'triangle', 0.11);
        playTone(ctx, 783.99, 783.99, 0.14, 0.11, 'sine', 0.09);
      } else if (action === 'spin') {
        // DJ scratch chirp + beat drop
        playTone(ctx, 320, 640, 0, 0.07, 'sawtooth', 0.06);
        playTone(ctx, 160, 55, 0.06, 0.11, 'sine', 0.17);
        playTone(ctx, 587.33, 880, 0.12, 0.12, 'triangle', 0.1);
      } else {
        playTone(ctx, 440, 660, 0, 0.09, 'square', 0.06);
        playTone(ctx, 660, 880, 0.08, 0.12, 'triangle', 0.1);
      }
      return;
    }

    if (themeId === 'magic-train') {
      // Cheerful dual-note soft train whistle "toot-toot!"
      playTone(ctx, 587.33, 587.33, 0, 0.1, 'sine', 0.11);
      playTone(ctx, 739.99, 739.99, 0, 0.1, 'triangle', 0.07);
      playTone(ctx, 659.25, 659.25, 0.11, 0.13, 'sine', 0.11);
      return;
    }

    if (themeId === 'dino-adventure') {
      // Bouncy wooden xylophone pop
      playTone(ctx, 392, 523.25, 0, 0.09, 'triangle', 0.13);
      playTone(ctx, 659.25, 783.99, 0.08, 0.11, 'sine', 0.11);
      return;
    }

    // Default 'auto-animal': joyful cartoon bubble-marimba pop
    if (action === 'flip') {
      playTone(ctx, 440, 740, 0, 0.11, 'sine', 0.12);
    } else {
      playTone(ctx, 360, 620, 0, 0.08, 'sine', 0.12);
      playTone(ctx, 660, 880, 0.07, 0.1, 'triangle', 0.1);
    }
  } catch {
    // Never break interactions if browser blocks autoplay AudioContext
  }
}
