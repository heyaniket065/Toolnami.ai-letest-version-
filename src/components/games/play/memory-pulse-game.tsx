import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";

type Phase = "idle" | "showing" | "input" | "gameover";

interface PadDef {
  id: number;
  label: string;
  freq: number;
  idleClass: string;
  activeClass: string;
  radiusClass: string;
}

const PADS: PadDef[] = [
  {
    id: 0,
    label: "Green",
    freq: 329.63, // E4
    idleClass: "bg-emerald-500 hover:bg-emerald-400",
    activeClass: "bg-emerald-300 scale-[1.03] shadow-[0_0_28px_rgba(52,211,153,0.9)]",
    radiusClass: "rounded-tl-[110px] rounded-tr-2xl rounded-bl-2xl rounded-br-2xl",
  },
  {
    id: 1,
    label: "Red",
    freq: 440.0, // A4
    idleClass: "bg-rose-500 hover:bg-rose-400",
    activeClass: "bg-rose-300 scale-[1.03] shadow-[0_0_28px_rgba(251,113,133,0.9)]",
    radiusClass: "rounded-tr-[110px] rounded-tl-2xl rounded-bl-2xl rounded-br-2xl",
  },
  {
    id: 2,
    label: "Yellow",
    freq: 554.37, // C#5
    idleClass: "bg-amber-400 hover:bg-amber-300",
    activeClass: "bg-yellow-200 scale-[1.03] shadow-[0_0_28px_rgba(253,224,71,0.9)]",
    radiusClass: "rounded-bl-[110px] rounded-tl-2xl rounded-tr-2xl rounded-br-2xl",
  },
  {
    id: 3,
    label: "Blue",
    freq: 659.25, // E5
    idleClass: "bg-blue-600 hover:bg-blue-500",
    activeClass: "bg-sky-300 scale-[1.03] shadow-[0_0_28px_rgba(56,189,248,0.9)]",
    radiusClass: "rounded-br-[110px] rounded-tl-2xl rounded-tr-2xl rounded-bl-2xl",
  },
];

let sharedCtx: AudioContext | null = null;

function playPulseTone(freq: number, enabled: boolean, duration = 0.28, isError = false) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === "suspended") void sharedCtx.resume();

    const osc = sharedCtx.createOscillator();
    const gain = sharedCtx.createGain();
    osc.type = isError ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(freq, sharedCtx.currentTime);
    if (isError) {
      osc.frequency.exponentialRampToValueAtTime(95, sharedCtx.currentTime + duration);
    }

    gain.gain.setValueAtTime(0.001, sharedCtx.currentTime);
    gain.gain.linearRampToValueAtTime(isError ? 0.1 : 0.12, sharedCtx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, sharedCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(sharedCtx.destination);
    osc.start();
    osc.stop(sharedCtx.currentTime + duration + 0.03);
  } catch {
    // Ignore audio errors
  }
}

export function MemoryPulseGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [level, setLevel] = useState(0);
  const [sessionBest, setSessionBest] = useState(0);

  const timersRef = useRef<number[]>([]);
  const soundRef = useRef(soundEnabled);
  const scoreRef = useRef(onRecordScore);
  const playRef = useRef(onRecordPlay);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    scoreRef.current = onRecordScore;
    playRef.current = onRecordPlay;
  }, [onRecordScore, onRecordPlay]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearTimers();
      setPhase("showing");
      setActivePad(null);
      setInputIndex(0);

      const stepMs = Math.max(380, 620 - seq.length * 22);
      const litMs = Math.max(210, stepMs - 170);

      seq.forEach((padId, idx) => {
        const startId = window.setTimeout(
          () => {
            setActivePad(padId);
            playPulseTone(PADS[padId].freq, soundRef.current, litMs / 1000);
          },
          380 + idx * stepMs,
        );

        const endId = window.setTimeout(
          () => {
            setActivePad(null);
          },
          380 + idx * stepMs + litMs,
        );

        timersRef.current.push(startId, endId);
      });

      const doneId = window.setTimeout(
        () => {
          setActivePad(null);
          setPhase("input");
        },
        420 + seq.length * stepMs,
      );
      timersRef.current.push(doneId);
    },
    [clearTimers],
  );

  const startGame = useCallback(() => {
    clearTimers();
    const first = Math.floor(Math.random() * 4);
    const seq = [first];
    setSequence(seq);
    setLevel(1);
    playSequence(seq);
  }, [clearTimers, playSequence]);

  const handlePadPress = (padId: number) => {
    if (phase !== "input") return;
    setActivePad(padId);
    const offId = window.setTimeout(() => setActivePad((cur) => (cur === padId ? null : cur)), 190);
    timersRef.current.push(offId);

    if (sequence[inputIndex] !== padId) {
      playPulseTone(190, soundRef.current, 0.42, true);
      setPhase("gameover");
      const reached = Math.max(0, level - 1);
      setSessionBest((b) => Math.max(b, reached));
      playRef.current();
      if (reached > 0) scoreRef.current(reached, "desc");
      return;
    }

    playPulseTone(PADS[padId].freq, soundRef.current, 0.22);
    const nextIdx = inputIndex + 1;
    if (nextIdx >= sequence.length) {
      const nextLevel = level + 1;
      setSessionBest((b) => Math.max(b, level));
      setLevel(nextLevel);
      const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
      setSequence(nextSeq);
      const pauseId = window.setTimeout(() => playSequence(nextSeq), 420);
      timersRef.current.push(pauseId);
      setPhase("showing");
    } else {
      setInputIndex(nextIdx);
    }
  };

  return (
    <div className="flex w-full max-w-[420px] flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-4 py-2.5 shadow-soft">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Level
          </div>
          <div className="font-mono text-lg font-bold leading-tight text-foreground tabular-nums">
            {level}
          </div>
        </div>
        <div className="text-center text-xs font-bold uppercase tracking-wide text-primary">
          {phase === "idle"
            ? "Ready"
            : phase === "showing"
              ? "Watch & Listen"
              : phase === "input"
                ? `Your Turn (${inputIndex}/${sequence.length})`
                : "Missed!"}
        </div>
        <div className="text-right">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Best
          </div>
          <div className="inline-flex items-center gap-1 font-mono text-lg font-bold leading-tight text-amber-600 dark:text-amber-400 tabular-nums">
            <Trophy className="size-3.5" />
            {sessionBest}
          </div>
        </div>
      </div>

      {/* Circular 4-Color Simon Pad */}
      <div className="relative aspect-square w-full max-w-[340px] rounded-full bg-slate-900 p-4 shadow-lift">
        <div className="grid h-full w-full grid-cols-2 gap-3 touch-none select-none">
          {PADS.map((pad) => {
            const isLit = activePad === pad.id;
            return (
              <button
                key={pad.id}
                type="button"
                aria-label={`${pad.label} pad`}
                disabled={phase !== "input"}
                onPointerDown={() => handlePadPress(pad.id)}
                className={`transition-all duration-100 cursor-pointer disabled:cursor-default ${pad.radiusClass} ${
                  isLit ? pad.activeClass : pad.idleClass
                }`}
              />
            );
          })}
        </div>

        {/* Center Control Hub */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="pointer-events-auto flex size-24 flex-col items-center justify-center rounded-full border-4 border-slate-900 bg-white text-center shadow-lg">
            {phase === "idle" ? (
              <button
                type="button"
                onClick={startGame}
                className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-full text-slate-900 hover:bg-slate-50 cursor-pointer"
              >
                <Play className="size-6 fill-primary text-primary" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">Start</span>
              </button>
            ) : phase === "gameover" ? (
              <button
                type="button"
                onClick={startGame}
                className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-full text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <RotateCcw className="size-5" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">Retry</span>
              </button>
            ) : (
              <>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  {phase === "showing" ? "WATCH" : "PLAY"}
                </span>
                <span className="font-mono text-2xl font-black text-slate-900 tabular-nums">
                  {level}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {phase === "gameover" ? (
        <p className="text-center text-sm font-semibold text-muted-foreground">
          You completed <strong className="text-foreground">{Math.max(0, level - 1)}</strong>{" "}
          {level - 1 === 1 ? "level" : "levels"}. Tap{" "}
          <strong className="text-rose-500">Retry</strong> to beat your record!
        </p>
      ) : null}
    </div>
  );
}
