import { useCallback, useEffect, useRef, useState } from "react";
import { Bug, CheckCircle2, Flame, Play, RotateCcw, Terminal, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Phase = "idle" | "playing" | "gameover";
type SlotKind = "empty" | "bug" | "gold" | "clean";

interface SlotState {
  kind: SlotKind;
  token: number;
  tag: string;
}

interface PopFeedback {
  id: number;
  slot: number;
  text: string;
  positive: boolean;
}

const ROUND_SECONDS = 30;
const SLOT_COUNT = 9;
const BUG_TAGS = ["NULL", "404", "NaN", "TYPE", "LOOP", "ERR!", "HEAP", "BUG"];

function makeEmptySlots(): SlotState[] {
  return Array.from({ length: SLOT_COUNT }, () => ({ kind: "empty", token: 0, tag: "" }));
}

export function WhackABugGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [combo, setCombo] = useState(0);
  const [squashed, setSquashed] = useState(0);
  const [sessionBest, setSessionBest] = useState(0);
  const [slots, setSlots] = useState<SlotState[]>(() => makeEmptySlots());
  const [pops, setPops] = useState<PopFeedback[]>([]);

  const soundRef = useRef(soundEnabled);
  const recordScoreRef = useRef(onRecordScore);
  const recordPlayRef = useRef(onRecordPlay);
  const phaseRef = useRef<Phase>("idle");
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const tokenRef = useRef(1);
  const popIdRef = useRef(1);
  const spawnTimerRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);
  const hideTimersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    recordScoreRef.current = onRecordScore;
    recordPlayRef.current = onRecordPlay;
  }, [onRecordScore, onRecordPlay]);

  const clearAllTimers = useCallback(() => {
    if (spawnTimerRef.current !== null) {
      window.clearTimeout(spawnTimerRef.current);
      spawnTimerRef.current = null;
    }
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
    hideTimersRef.current.forEach((id) => window.clearTimeout(id));
    hideTimersRef.current.clear();
  }, []);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  const scheduleSpawn = useCallback((elapsedSec: number) => {
    if (phaseRef.current !== "playing") return;
    const pace = Math.max(360, 740 - elapsedSec * 12);
    spawnTimerRef.current = window.setTimeout(() => {
      if (phaseRef.current !== "playing") return;

      setSlots((prev) => {
        const emptyIndices = prev
          .map((s, idx) => (s.kind === "empty" ? idx : -1))
          .filter((idx) => idx >= 0);
        if (emptyIndices.length === 0) return prev;

        const pick = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        const roll = Math.random();
        const kind: SlotKind = roll < 0.18 ? "gold" : roll < 0.36 ? "clean" : "bug";
        const token = tokenRef.current++;
        const tag =
          kind === "gold"
            ? "CRIT"
            : kind === "clean"
              ? "OK ✓"
              : BUG_TAGS[Math.floor(Math.random() * BUG_TAGS.length)];

        const stayMs =
          kind === "gold"
            ? Math.max(620, 920 - elapsedSec * 8)
            : Math.max(760, 1280 - elapsedSec * 14);

        const hideId = window.setTimeout(() => {
          hideTimersRef.current.delete(hideId);
          setSlots((cur) =>
            cur[pick]?.token === token
              ? cur.map((s, i) => (i === pick ? { kind: "empty", token: 0, tag: "" } : s))
              : cur,
          );
        }, stayMs);
        hideTimersRef.current.add(hideId);

        return prev.map((s, i) => (i === pick ? { kind, token, tag } : s));
      });

      scheduleSpawn(Math.min(ROUND_SECONDS, elapsedSec + pace / 1000));
    }, pace);
  }, []);

  const finishGame = useCallback(() => {
    clearAllTimers();
    phaseRef.current = "gameover";
    setPhase("gameover");
    setSlots(makeEmptySlots());
    const finalScore = scoreRef.current;
    setSessionBest((b) => Math.max(b, finalScore));
    playGameSound("win", soundRef.current);
    recordPlayRef.current();
    if (finalScore > 0) recordScoreRef.current(finalScore, "desc");
  }, [clearAllTimers]);

  const startGame = useCallback(() => {
    clearAllTimers();
    scoreRef.current = 0;
    comboRef.current = 0;
    phaseRef.current = "playing";

    setScore(0);
    setCombo(0);
    setSquashed(0);
    setTimeLeft(ROUND_SECONDS);
    setSlots(makeEmptySlots());
    setPops([]);
    setPhase("playing");
    playGameSound("click", soundRef.current);

    let remaining = ROUND_SECONDS;
    tickTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      setTimeLeft(remaining);
      if (remaining <= 0) {
        finishGame();
      }
    }, 1000);

    scheduleSpawn(0);
  }, [clearAllTimers, finishGame, scheduleSpawn]);

  const pushPop = (slot: number, text: string, positive: boolean) => {
    const id = popIdRef.current++;
    setPops((prev) => [...prev, { id, slot, text, positive }]);
    const tid = window.setTimeout(() => {
      hideTimersRef.current.delete(tid);
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 520);
    hideTimersRef.current.add(tid);
  };

  const handleTapSlot = (idx: number) => {
    if (phaseRef.current !== "playing") return;
    const slot = slots[idx];
    if (!slot || slot.kind === "empty") return;

    setSlots((prev) => prev.map((s, i) => (i === idx ? { kind: "empty", token: 0, tag: "" } : s)));

    if (slot.kind === "clean") {
      comboRef.current = 0;
      scoreRef.current = Math.max(0, scoreRef.current - 15);
      setCombo(0);
      setScore(scoreRef.current);
      pushPop(idx, "-15", false);
      playGameSound("error", soundRef.current);
      return;
    }

    const nextCombo = comboRef.current + 1;
    comboRef.current = nextCombo;
    setCombo(nextCombo);
    const mult = nextCombo >= 7 ? 3 : nextCombo >= 3 ? 2 : 1;
    const base = slot.kind === "gold" ? 30 : 10;
    const gained = base * mult;
    scoreRef.current += gained;
    setScore(scoreRef.current);
    setSquashed((s) => s + 1);
    pushPop(idx, `+${gained}`, true);
    playGameSound(slot.kind === "gold" ? "pocket" : "strike", soundRef.current);
  };

  const multiplier = combo >= 7 ? 3 : combo >= 3 ? 2 : 1;
  const progressPct = Math.max(0, (timeLeft / ROUND_SECONDS) * 100);

  return (
    <div className="flex w-full max-w-[460px] flex-col items-center gap-3">
      {/* HUD */}
      <div className="flex w-full flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3 shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Score
              </div>
              <div className="font-mono text-lg font-bold leading-tight text-foreground tabular-nums">
                {score}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Squashed
              </div>
              <div className="font-mono text-lg font-bold leading-tight text-primary tabular-nums">
                {squashed}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {multiplier > 1 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">
                <Flame className="size-3" /> {multiplier}x
              </span>
            ) : null}
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Time
              </div>
              <div
                className={`font-mono text-lg font-bold leading-tight tabular-nums ${
                  timeLeft <= 6 ? "text-rose-500" : "text-foreground"
                }`}
              >
                {timeLeft}s
              </div>
            </div>
          </div>
        </div>

        {/* Smooth Timer Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full transition-all duration-300 ${
              timeLeft <= 6 ? "bg-rose-500" : "bg-primary"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Developer Terminal Grid */}
      <div className="relative w-full overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-4 shadow-lift sm:p-5">
        {/* Console Titlebar */}
        <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2.5 text-[11px] font-mono text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="size-3.5 text-emerald-400" />
            debug-console.sh
          </span>
          <span>combo: {combo}</span>
        </div>

        <div className="grid grid-cols-3 gap-3 touch-none select-none">
          {slots.map((slot, idx) => {
            const slotPops = pops.filter((p) => p.slot === idx);
            return (
              <button
                key={idx}
                type="button"
                onPointerDown={() => handleTapSlot(idx)}
                aria-label={`Terminal slot ${idx + 1}`}
                className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border transition-all duration-100 cursor-pointer ${
                  slot.kind === "bug"
                    ? "border-rose-400 bg-rose-500/20 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.28)] active:scale-95"
                    : slot.kind === "gold"
                      ? "border-amber-400 bg-amber-400/20 text-amber-200 shadow-[0_0_22px_rgba(250,204,21,0.35)] active:scale-95"
                      : slot.kind === "clean"
                        ? "border-emerald-400/80 bg-emerald-500/15 text-emerald-300 active:scale-95"
                        : "border-slate-800 bg-slate-900/90 text-slate-600"
                }`}
              >
                <span className="absolute top-1.5 left-2 font-mono text-[9px] text-slate-500">
                  0{idx + 1}
                </span>

                {slot.kind === "bug" ? (
                  <div className="flex flex-col items-center gap-1">
                    <Bug className="size-9 text-rose-400" />
                    <span className="rounded bg-rose-500/30 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-200">
                      {slot.tag}
                    </span>
                  </div>
                ) : slot.kind === "gold" ? (
                  <div className="flex flex-col items-center gap-1">
                    <Bug className="size-9 text-amber-300" />
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black text-amber-950">
                      CRIT +30
                    </span>
                  </div>
                ) : slot.kind === "clean" ? (
                  <div className="flex flex-col items-center gap-1">
                    <CheckCircle2 className="size-9 text-emerald-400" />
                    <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200">
                      SKIP!
                    </span>
                  </div>
                ) : (
                  <span className="size-2.5 rounded-full bg-slate-800" />
                )}

                {slotPops.map((pop) => (
                  <span
                    key={pop.id}
                    className={`pointer-events-none absolute top-2 right-2 font-mono text-xs font-black ${
                      pop.positive ? "text-amber-300" : "text-rose-400"
                    }`}
                  >
                    {pop.text}
                  </span>
                ))}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] text-slate-400">
          <span className="text-rose-300">Bug +10</span>
          <span className="text-amber-300">Crit +30</span>
          <span className="text-emerald-300">Clean Check -15</span>
        </div>

        {phase === "idle" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/80 p-6 text-center backdrop-blur-[2px]">
            <div className="rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-300">
              Whack-a-Bug
            </div>
            <h3 className="text-2xl font-bold text-white">Squash bugs before ship!</h3>
            <p className="max-w-xs text-xs text-slate-300">
              Tap popping Red &amp; Gold bugs for 30 seconds. Skip green clean-code checkmarks to
              keep your combo!
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-soft hover:brightness-110 cursor-pointer"
            >
              <Play className="size-4 fill-current" />
              Start Debug Sprint
            </button>
          </div>
        ) : null}

        {phase === "gameover" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/85 p-6 text-center backdrop-blur-xs">
            <Trophy className="size-8 text-amber-400" />
            <span className="text-xs font-bold uppercase tracking-wide text-emerald-400">
              Build Deployed!
            </span>
            <div className="font-mono text-4xl font-extrabold text-white tabular-nums">
              {score} <span className="text-lg font-semibold text-sky-300">pts</span>
            </div>
            <p className="text-xs text-slate-300">
              {squashed} bugs squashed · Session best: {sessionBest} pts
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-soft hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              Sprint Again
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
