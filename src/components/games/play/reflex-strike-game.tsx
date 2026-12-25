import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Award, Play, RotateCcw, Timer, Zap } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Phase = "idle" | "waiting" | "ready" | "tooSoon" | "result" | "summary";

const TOTAL_ROUNDS = 5;

function getRankBadge(ms: number): { label: string; colorClass: string; note: string } {
  if (ms < 190) {
    return {
      label: "Pro Esports",
      colorClass: "bg-amber-400 text-amber-950",
      note: "Elite tourney-level reflexes.",
    };
  }
  if (ms < 240) {
    return {
      label: "Lightning",
      colorClass: "bg-emerald-500 text-white",
      note: "Razor-sharp reaction speed.",
    };
  }
  if (ms < 300) {
    return {
      label: "Sharp",
      colorClass: "bg-primary text-primary-foreground",
      note: "Quicker than average humans.",
    };
  }
  if (ms < 380) {
    return {
      label: "Steady",
      colorClass: "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200",
      note: "Solid timing — try one more run.",
    };
  }
  return {
    label: "Warming Up",
    colorClass: "bg-muted text-foreground",
    note: "Focus on the green flash and tap instantly.",
  };
}

export function ReflexStrikeGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [rounds, setRounds] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [sessionBest, setSessionBest] = useState<number | null>(null);

  const timeoutRef = useRef<number | null>(null);
  const greenAtRef = useRef<number>(0);
  const soundRef = useRef(soundEnabled);
  const recordScoreRef = useRef(onRecordScore);
  const recordPlayRef = useRef(onRecordPlay);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    recordScoreRef.current = onRecordScore;
    recordPlayRef.current = onRecordPlay;
  }, [onRecordScore, onRecordPlay]);

  const clearWait = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => () => clearWait(), [clearWait]);

  const queueNextGreen = useCallback(() => {
    clearWait();
    setPhase("waiting");
    const delay = 1400 + Math.random() * 2500;
    timeoutRef.current = window.setTimeout(() => {
      greenAtRef.current = performance.now();
      setPhase("ready");
      playGameSound("check", soundRef.current);
    }, delay);
  }, [clearWait]);

  const startTrial = useCallback(() => {
    setRounds([]);
    setLastMs(null);
    playGameSound("click", soundRef.current);
    queueNextGreen();
  }, [queueNextGreen]);

  const handlePadPointerDown = useCallback(() => {
    if (phase === "idle" || phase === "summary") {
      startTrial();
      return;
    }
    if (phase === "waiting") {
      clearWait();
      setPhase("tooSoon");
      playGameSound("error", soundRef.current);
      return;
    }
    if (phase === "tooSoon" || phase === "result") {
      queueNextGreen();
      return;
    }
    if (phase === "ready") {
      const elapsed = Math.max(1, Math.round(performance.now() - greenAtRef.current));
      setLastMs(elapsed);
      playGameSound("strike", soundRef.current);

      const updated = [...rounds, elapsed];
      setRounds(updated);

      if (updated.length >= TOTAL_ROUNDS) {
        const avg = Math.round(updated.reduce((a, b) => a + b, 0) / updated.length);
        setSessionBest((prev) => (prev === null ? avg : Math.min(prev, avg)));
        setPhase("summary");
        playGameSound("win", soundRef.current);
        recordPlayRef.current();
        recordScoreRef.current(avg, "asc");
      } else {
        setPhase("result");
      }
    }
  }, [phase, rounds, startTrial, clearWait, queueNextGreen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        handlePadPointerDown();
      }
    };
    window.addEventListener("keydown", onKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePadPointerDown]);

  const averageMs =
    rounds.length > 0 ? Math.round(rounds.reduce((sum, r) => sum + r, 0) / rounds.length) : null;
  const fastestMs = rounds.length > 0 ? Math.min(...rounds) : null;
  const rank = averageMs !== null ? getRankBadge(averageMs) : null;

  const padClasses =
    phase === "waiting"
      ? "bg-rose-600 text-white border-rose-500"
      : phase === "ready"
        ? "bg-emerald-500 text-white border-emerald-400 scale-[1.01]"
        : phase === "tooSoon"
          ? "bg-amber-500 text-amber-950 border-amber-400"
          : phase === "result"
            ? "bg-primary text-primary-foreground border-primary"
            : "bg-card text-foreground border-border hover:border-primary/40";

  return (
    <div className="flex w-full max-w-[520px] flex-col items-center gap-4">
      {/* Top Stats Strip */}
      <div className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 shadow-soft">
        <div className="flex items-center gap-5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Round
            </div>
            <div className="font-mono text-lg font-bold leading-tight text-foreground tabular-nums">
              {Math.min(
                rounds.length + (phase === "waiting" || phase === "ready" ? 1 : 0),
                TOTAL_ROUNDS,
              )}{" "}
              / {TOTAL_ROUNDS}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Average
            </div>
            <div className="font-mono text-lg font-bold leading-tight text-primary tabular-nums">
              {averageMs !== null ? `${averageMs} ms` : "—"}
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Session Best
          </div>
          <div className="font-mono text-lg font-bold leading-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
            {sessionBest !== null ? `${sessionBest} ms` : "—"}
          </div>
        </div>
      </div>

      {/* Main High-Speed Tap Pad */}
      <button
        type="button"
        onPointerDown={handlePadPointerDown}
        className={`flex min-h-[290px] w-full select-none touch-none flex-col items-center justify-center gap-3 rounded-3xl border-2 p-8 text-center shadow-lift transition-colors duration-75 cursor-pointer sm:min-h-[320px] ${padClasses}`}
      >
        {phase === "idle" ? (
          <>
            <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Zap className="size-7" />
            </span>
            <h3 className="text-2xl font-bold">Reflex Strike</h3>
            <p className="max-w-xs text-sm text-muted-foreground">
              Wait for the pad to turn{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">green</strong>, then tap
              instantly. Lower milliseconds win!
            </p>
            <span className="mt-2 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground">
              <Play className="size-4 fill-current" />
              Start 5-Round Test
            </span>
          </>
        ) : null}

        {phase === "waiting" ? (
          <>
            <Timer className="size-10 opacity-90" />
            <h3 className="text-3xl font-extrabold tracking-tight">Wait for green...</h3>
            <p className="text-sm text-rose-100">Don&apos;t tap yet — stay focused.</p>
          </>
        ) : null}

        {phase === "ready" ? (
          <>
            <Zap className="size-12 fill-current" />
            <h3 className="text-4xl font-black tracking-tight">TAP NOW!</h3>
          </>
        ) : null}

        {phase === "tooSoon" ? (
          <>
            <AlertTriangle className="size-10" />
            <h3 className="text-2xl font-extrabold">Too Soon!</h3>
            <p className="text-sm opacity-90">False start — tap anywhere to retry this round.</p>
          </>
        ) : null}

        {phase === "result" && lastMs !== null ? (
          <>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide">
              Round {rounds.length} of {TOTAL_ROUNDS}
            </span>
            <div className="font-mono text-5xl font-black tabular-nums">{lastMs} ms</div>
            <p className="text-sm opacity-90">Tap anywhere for the next round</p>
          </>
        ) : null}

        {phase === "summary" && averageMs !== null && rank ? (
          <>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${rank.colorClass}`}
            >
              <Award className="size-3.5" />
              {rank.label}
            </span>
            <div className="font-mono text-5xl font-black tabular-nums text-foreground">
              {averageMs} <span className="text-xl font-bold text-primary">ms avg</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {rank.note} Fastest round:{" "}
              <strong className="font-mono text-foreground">{fastestMs} ms</strong>
            </p>
            <span className="mt-1 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground">
              <RotateCcw className="size-4" />
              Run Again
            </span>
          </>
        ) : null}
      </button>

      {/* Round Splits Pills */}
      <div className="grid w-full grid-cols-5 gap-2">
        {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => {
          const val = rounds[i];
          return (
            <div
              key={i}
              className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center ${
                val !== undefined
                  ? "border-primary/30 bg-primary-soft/60 text-foreground"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              <span className="text-[10px] font-semibold uppercase">R{i + 1}</span>
              <span className="font-mono text-xs font-bold tabular-nums">
                {val !== undefined ? `${val}ms` : "—"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
