import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Play, RotateCcw, Trophy, Zap } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type DiffId = "easy" | "medium" | "hard";
type Phase = "idle" | "playing" | "done";

interface Problem {
  prompt: string;
  answer: number;
  choices: number[];
}

const DURATION_SEC = 60;
const BASE_POINTS: Record<DiffId, number> = { easy: 10, medium: 15, hard: 25 };

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function generateProblem(diff: DiffId): Problem {
  const ops =
    diff === "easy" ? ["+", "-"] : diff === "medium" ? ["+", "-", "×"] : ["+", "-", "×", "÷"];
  const op = ops[Math.floor(Math.random() * ops.length)];

  let a = 0;
  let b = 0;
  let answer = 0;

  if (op === "+") {
    a = diff === "easy" ? randInt(2, 20) : diff === "medium" ? randInt(10, 50) : randInt(25, 140);
    b = diff === "easy" ? randInt(2, 20) : diff === "medium" ? randInt(10, 50) : randInt(15, 120);
    answer = a + b;
  } else if (op === "-") {
    b = diff === "easy" ? randInt(1, 14) : diff === "medium" ? randInt(6, 35) : randInt(12, 80);
    answer = diff === "easy" ? randInt(2, 18) : diff === "medium" ? randInt(5, 45) : randInt(8, 90);
    a = b + answer;
  } else if (op === "×") {
    a = diff === "medium" ? randInt(3, 12) : randInt(6, 16);
    b = diff === "medium" ? randInt(3, 10) : randInt(4, 12);
    answer = a * b;
  } else {
    b = randInt(3, 12);
    answer = randInt(3, 15);
    a = b * answer;
  }

  const set = new Set<number>([answer]);
  while (set.size < 4) {
    const spread = op === "×" || diff === "hard" ? 12 : 6;
    const offset = randInt(1, spread) * (Math.random() < 0.5 ? 1 : -1);
    const candidate = answer + offset;
    if (candidate >= 0 && candidate !== answer) {
      set.add(candidate);
    }
  }

  const choices = Array.from(set);
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }

  return { prompt: `${a} ${op} ${b}`, answer, choices };
}

function getMultiplier(streak: number): number {
  if (streak >= 10) return 4;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

export function MathBlitzGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const [diff, setDiff] = useState<DiffId>("medium");
  const [phase, setPhase] = useState<Phase>("idle");
  const [problem, setProblem] = useState<Problem>(() => generateProblem("medium"));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DURATION_SEC);
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);

  const timerRef = useRef<number | null>(null);
  const flashRef = useRef<number | null>(null);
  const scoreValRef = useRef(0);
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

  const stopTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (flashRef.current !== null) {
      window.clearTimeout(flashRef.current);
      flashRef.current = null;
    }
  }, []);

  useEffect(() => () => stopTimers(), [stopTimers]);

  const startGame = useCallback(
    (nextDiff: DiffId = diff) => {
      stopTimers();
      setDiff(nextDiff);
      setPhase("playing");
      setProblem(generateProblem(nextDiff));
      setScore(0);
      scoreValRef.current = 0;
      setStreak(0);
      setBestStreak(0);
      setSolved(0);
      setWrong(0);
      setTimeLeft(DURATION_SEC);
      setFlash(null);
      playGameSound("click", soundRef.current);

      let remaining = DURATION_SEC;
      timerRef.current = window.setInterval(() => {
        remaining -= 1;
        setTimeLeft(remaining);
        if (remaining <= 0) {
          stopTimers();
          setPhase("done");
          playGameSound("win", soundRef.current);
          playRef.current();
          if (scoreValRef.current > 0) {
            scoreRef.current(scoreValRef.current, "desc");
          }
        }
      }, 1000);
    },
    [diff, stopTimers],
  );

  const submitChoice = useCallback(
    (val: number) => {
      if (phase !== "playing") return;
      if (flashRef.current !== null) window.clearTimeout(flashRef.current);

      if (val === problem.answer) {
        const nextStreak = streak + 1;
        const mult = getMultiplier(nextStreak);
        const gained = BASE_POINTS[diff] * mult;
        scoreValRef.current += gained;
        setScore(scoreValRef.current);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setSolved((s) => s + 1);
        setFlash("ok");
        playGameSound(mult >= 3 ? "pocket" : "merge", soundRef.current);
      } else {
        setStreak(0);
        setWrong((w) => w + 1);
        setFlash("bad");
        playGameSound("error", soundRef.current);
      }

      setProblem(generateProblem(diff));
      flashRef.current = window.setTimeout(() => setFlash(null), 220);
    },
    [phase, problem.answer, streak, diff],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== "playing") return;
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx >= 0 && problem.choices[idx] !== undefined) {
        submitChoice(problem.choices[idx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, problem.choices, submitChoice]);

  const multiplier = getMultiplier(streak);
  const pct = Math.max(0, (timeLeft / DURATION_SEC) * 100);
  const accuracy = solved + wrong > 0 ? Math.round((solved / (solved + wrong)) * 100) : 100;

  return (
    <div className="flex w-full max-w-[460px] flex-col items-center gap-3">
      {/* Difficulty + Live Stats */}
      <div className="flex w-full flex-col gap-2 rounded-2xl border border-border bg-card p-3 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {(["easy", "medium", "hard"] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => (phase === "playing" ? startGame(id) : setDiff(id))}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  diff === id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {id}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 font-mono text-xs font-bold tabular-nums">
            <span className="text-primary">{score} pts</span>
            {multiplier > 1 ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-accent px-2 py-0.5 text-[11px] font-black text-accent-foreground">
                <Flame className="size-3" /> {multiplier}x
              </span>
            ) : null}
            <span className={timeLeft <= 10 ? "text-rose-500" : "text-foreground"}>
              {timeLeft}s
            </span>
          </div>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full transition-all duration-300 ${timeLeft <= 10 ? "bg-rose-500" : "bg-amber-500"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Arithmetic Card */}
      <div
        className={`relative w-full rounded-3xl border-2 p-6 text-center shadow-lift transition-colors duration-100 ${
          flash === "ok"
            ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50"
            : flash === "bad"
              ? "border-rose-400 bg-rose-50 dark:bg-rose-950/50"
              : "border-border bg-card"
        }`}
      >
        {phase === "idle" ? (
          <div className="flex flex-col items-center gap-4 py-6">
            <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
              <Zap className="size-7" />
            </span>
            <h3 className="text-2xl font-bold text-foreground">Math Blitz</h3>
            <p className="max-w-xs text-sm text-muted-foreground">
              Solve rapid mental arithmetic for 60 seconds. Stack streaks to unlock up to{" "}
              <strong className="text-foreground">4× multipliers</strong>!
            </p>
            <button
              type="button"
              onClick={() => startGame(diff)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
            >
              <Play className="size-4 fill-current" />
              Start 60s Blitz
            </button>
          </div>
        ) : phase === "done" ? (
          <div className="flex flex-col items-center gap-3 py-5">
            <Trophy className="size-10 text-amber-500" />
            <h3 className="text-2xl font-bold text-foreground">Blitz Complete!</h3>
            <div className="font-mono text-4xl font-extrabold text-primary tabular-nums">
              {score} <span className="text-xl">pts</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {solved} solved · {accuracy}% accuracy · Best streak:{" "}
              <strong className="text-foreground">{bestStreak}</strong>
            </p>
            <button
              type="button"
              onClick={() => startGame(diff)}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              Play Again
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Streak: {streak}</span>
              <span>Solved: {solved}</span>
            </div>

            <div className="py-2 font-mono text-5xl font-black tracking-tight text-foreground sm:text-6xl tabular-nums">
              {problem.prompt} = ?
            </div>

            <div className="grid grid-cols-2 gap-3">
              {problem.choices.map((val, idx) => (
                <button
                  key={`${problem.prompt}-${val}`}
                  type="button"
                  onPointerDown={() => submitChoice(val)}
                  className="relative flex h-16 items-center justify-center rounded-2xl border-2 border-border bg-background font-mono text-2xl font-extrabold text-foreground shadow-sm transition-all hover:border-primary hover:bg-primary-soft hover:text-primary active:scale-95 cursor-pointer"
                >
                  <span className="absolute top-1.5 left-2.5 text-[10px] font-bold text-muted-foreground">
                    {idx + 1}
                  </span>
                  {val}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
