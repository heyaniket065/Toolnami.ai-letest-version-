// Synthesized Web Audio API sound effects for ToolNami Arcade.
// Zero external audio assets needed; degrades silently if blocked or unavailable.

export type GameSoundType =
  | "click"
  | "move"
  | "capture"
  | "check"
  | "king"
  | "dice"
  | "drop"
  | "slide"
  | "merge"
  | "strike"
  | "pocket"
  | "ladder"
  | "snake"
  | "win"
  | "lose"
  | "draw"
  | "error";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08,
  delay = 0,
  endFreq?: number,
) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playGameSound(sound: GameSoundType, enabled = true) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    switch (sound) {
      case "click":
        tone(ctx, 560, 0.055, "triangle", 0.06, 0, 420);
        break;
      case "move":
        tone(ctx, 320, 0.07, "triangle", 0.07, 0, 210);
        break;
      case "capture":
        tone(ctx, 420, 0.08, "sawtooth", 0.06, 0, 150);
        tone(ctx, 210, 0.11, "triangle", 0.08, 0.03, 95);
        break;
      case "check":
        tone(ctx, 640, 0.09, "triangle", 0.09, 0);
        tone(ctx, 880, 0.14, "triangle", 0.08, 0.08);
        break;
      case "king":
        tone(ctx, 440, 0.1, "triangle", 0.08, 0);
        tone(ctx, 554, 0.1, "triangle", 0.08, 0.07);
        tone(ctx, 659, 0.18, "triangle", 0.09, 0.14);
        break;
      case "dice":
        for (let i = 0; i < 4; i++) {
          tone(ctx, 260 + i * 70 + Math.random() * 80, 0.04, "square", 0.035, i * 0.055);
        }
        break;
      case "drop":
        tone(ctx, 290, 0.09, "sine", 0.09, 0, 130);
        break;
      case "slide":
        tone(ctx, 240, 0.06, "sine", 0.045, 0, 340);
        break;
      case "merge":
        tone(ctx, 440, 0.08, "triangle", 0.07, 0, 620);
        break;
      case "strike":
        tone(ctx, 190, 0.08, "triangle", 0.11, 0, 65);
        break;
      case "pocket":
        tone(ctx, 520, 0.08, "sine", 0.09, 0);
        tone(ctx, 780, 0.14, "sine", 0.08, 0.06);
        break;
      case "ladder":
        tone(ctx, 330, 0.08, "triangle", 0.07, 0);
        tone(ctx, 440, 0.08, "triangle", 0.07, 0.07);
        tone(ctx, 554, 0.08, "triangle", 0.07, 0.14);
        tone(ctx, 659, 0.18, "triangle", 0.08, 0.21);
        break;
      case "snake":
        tone(ctx, 480, 0.12, "sawtooth", 0.05, 0, 180);
        tone(ctx, 220, 0.16, "sawtooth", 0.045, 0.1, 110);
        break;
      case "win":
        tone(ctx, 523.25, 0.11, "triangle", 0.09, 0);
        tone(ctx, 659.25, 0.11, "triangle", 0.09, 0.09);
        tone(ctx, 783.99, 0.12, "triangle", 0.09, 0.18);
        tone(ctx, 1046.5, 0.3, "triangle", 0.1, 0.27);
        break;
      case "lose":
        tone(ctx, 392, 0.14, "triangle", 0.08, 0);
        tone(ctx, 330, 0.14, "triangle", 0.08, 0.12);
        tone(ctx, 261.6, 0.28, "triangle", 0.09, 0.24);
        break;
      case "draw":
        tone(ctx, 440, 0.12, "sine", 0.07, 0);
        tone(ctx, 440, 0.18, "sine", 0.07, 0.15);
        break;
      case "error":
        tone(ctx, 160, 0.12, "sawtooth", 0.05, 0, 130);
        break;
    }
  } catch {
    // Silently ignore Web Audio errors
  }
}
