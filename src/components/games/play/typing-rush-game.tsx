import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, RotateCcw, Shuffle, SkipForward, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Mode = "typing" | "scramble";
type Phase = "idle" | "playing" | "done";

const DURATION_SEC = 60;

const PASSAGES = [
  "Fast fingers stay calm under pressure. Focus on clean rhythm before chasing raw speed, because accurate typing builds effortless momentum across every sentence.",
  "Great tools feel invisible when they work well. Small details like crisp spacing, clear contrast, and instant feedback turn everyday web apps into joyful experiences.",
  "Practice a few minutes every day and watch your words per minute climb steadily. Keep your eyes ahead of the cursor and let muscle memory guide each keystroke.",
  "Technology moves quickly, yet simple ideas always endure. Build cleanly, test thoughtfully, and ship improvements that genuinely save people time and effort.",
];

const SCRAMBLE_WORDS = [
  "BROWSER",
  "ARCADE",
  "PUZZLE",
  "ROCKET",
  "PYTHON",
  "WIDGET",
  "PIXELS",
  "SHIELD",
  "BINARY",
  "CLOUD",
  "MATRIX",
  "VECTOR",
  "TURBO",
  "SIGNAL",
  "STREAM",
  "PLANET",
  "DESIGN",
  "SYNTAX",
  "CANVAS",
  "FILTER",
];

function scrambleWord(word: string): string {
  if (word.length < 2) return word;
  let result = word;
  for (let tries = 0; tries < 8 && result === word; tries++) {
    const arr = word.split("");
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    result = arr.join("");
  }
  return result;
}

export function TypingRushGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const [mode, setMode] = useState<Mode>("typing");
  const [phase, setPhase] = useState<Phase>("idle");
  const [timeLeft, setTimeLeft] = useState(DURATION_SEC);

  // Typing Rush state
  const [passageIdx, setPassageIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [completedChars, setCompletedChars] = useState(0);
  const [completedErrors, setCompletedErrors] = useState(0);

  // Scramble state
  const [wordIdx, setWordIdx] = useState(0);
  const [guess, setGuess] = useState("");
  const [solvedWords, setSolvedWords] = useState(0);
  const [scrambleDisplay, setScrambleDisplay] = useState(() => scrambleWord(SCRAMBLE_WORDS[0]));

  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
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

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopTimer(), [stopTimer]);

  const passage = PASSAGES[passageIdx % PASSAGES.length];
  const targetWord = SCRAMBLE_WORDS[wordIdx % SCRAMBLE_WORDS.length];

  // Current typing metrics
  const currentMetrics = useMemo(() => {
    let correct = 0;
    let errors = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === passage[i]) correct += 1;
      else errors += 1;
    }
    const elapsedMin = Math.max(1 / 60, (DURATION_SEC - timeLeft) / 60);
    const totalTyped = completedChars + typed.length;
    const totalErrors = completedErrors + errors;
    const wpm =
      mode === "typing"
        ? Math.max(0, Math.round((completedChars + correct) / 5 / elapsedMin))
        : Math.round(solvedWords * (60 / Math.max(1, DURATION_SEC - timeLeft)) * 4);
    const accuracy =
      totalTyped > 0
        ? Math.max(0, Math.round(((totalTyped - totalErrors) / totalTyped) * 100))
        : 100;
    return { wpm, accuracy, correct, errors };
  }, [typed, passage, timeLeft, completedChars, completedErrors, mode, solvedWords]);

  const metricsRef = useRef(currentMetrics);
  useEffect(() => {
    metricsRef.current = currentMetrics;
  }, [currentMetrics]);

  const startClock = useCallback(() => {
    stopTimer();
    setPhase("playing");
    let remaining = DURATION_SEC;
    timerRef.current = window.setInterval(() => {
      remaining -= 1;
      setTimeLeft(remaining);
      if (remaining <= 0) {
        stopTimer();
        setPhase("done");
        playGameSound("win", soundRef.current);
        playRef.current();
        if (metricsRef.current.wpm > 0) {
          scoreRef.current(metricsRef.current.wpm, "desc");
        }
      }
    }, 1000);
  }, [stopTimer]);

  const reset = useCallback(
    (nextMode: Mode = mode) => {
      stopTimer();
      setMode(nextMode);
      setPhase("idle");
      setTimeLeft(DURATION_SEC);
      setTyped("");
      setCompletedChars(0);
      setCompletedErrors(0);
      setPassageIdx((i) => (i + 1) % PASSAGES.length);
      const nextWordIdx = Math.floor(Math.random() * SCRAMBLE_WORDS.length);
      setWordIdx(nextWordIdx);
      setScrambleDisplay(scrambleWord(SCRAMBLE_WORDS[nextWordIdx]));
      setGuess("");
      setSolvedWords(0);
      playGameSound("click", soundRef.current);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    },
    [mode, stopTimer],
  );

  const handleTypingChange = (val: string) => {
    if (phase === "done") return;
    if (phase === "idle") startClock();

    if (val.length >= passage.length) {
      let errs = 0;
      for (let i = 0; i < passage.length; i++) {
        if (val[i] !== passage[i]) errs += 1;
      }
      setCompletedChars((c) => c + passage.length);
      setCompletedErrors((e) => e + errs);
      setPassageIdx((i) => i + 1);
      setTyped("");
      playGameSound("merge", soundRef.current);
      return;
    }

    if (val.length > typed.length) {
      const idx = val.length - 1;
      if (val[idx] === passage[idx]) playGameSound("click", soundRef.current);
      else playGameSound("error", soundRef.current);
    }
    setTyped(val);
  };

  const advanceScramble = () => {
    const nextIdx = (wordIdx + 1 + Math.floor(Math.random() * 4)) % SCRAMBLE_WORDS.length;
    setWordIdx(nextIdx);
    setScrambleDisplay(scrambleWord(SCRAMBLE_WORDS[nextIdx]));
    setGuess("");
  };

  const handleScrambleChange = (raw: string) => {
    if (phase === "done") return;
    if (phase === "idle") startClock();
    const val = raw.toUpperCase();
    setGuess(val);
    if (val === targetWord) {
      setSolvedWords((s) => s + 1);
      playGameSound("merge", soundRef.current);
      advanceScramble();
    }
  };

  return (
    <div className="flex w-full max-w-[560px] flex-col items-center gap-3">
      {/* Mode Switch + Live HUD */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2 shadow-soft">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => reset("typing")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === "typing"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Keyboard className="size-3.5" />
            Typing Rush
          </button>
          <button
            type="button"
            onClick={() => reset("scramble")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === "scramble"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Shuffle className="size-3.5" />
            Word Scramble
          </button>
        </div>

        <div className="flex items-center gap-4 px-2 font-mono text-xs font-bold tabular-nums">
          <span className="text-primary">
            {mode === "typing" ? `${currentMetrics.wpm} WPM` : `${solvedWords} solved`}
          </span>
          {mode === "typing" ? (
            <span className="text-emerald-600 dark:text-emerald-400">
              {currentMetrics.accuracy}%
            </span>
          ) : null}
          <span className={timeLeft <= 10 ? "text-rose-500" : "text-foreground"}>{timeLeft}s</span>
        </div>
      </div>

      {/* Main Arena Card */}
      <div className="relative w-full rounded-3xl border border-border bg-card p-5 shadow-lift sm:p-6">
        {mode === "typing" ? (
          <div className="space-y-4">
            <div
              onClick={() => inputRef.current?.focus()}
              className="rounded-2xl border border-border bg-muted/40 p-4 font-mono text-base leading-relaxed tracking-wide sm:text-lg cursor-text"
            >
              {passage.split("").map((ch, idx) => {
                const isTyped = idx < typed.length;
                const isCursor = idx === typed.length;
                const ok = isTyped && typed[idx] === ch;
                return (
                  <span
                    key={idx}
                    className={
                      isTyped
                        ? ok
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "rounded bg-rose-200 text-rose-800 dark:bg-rose-900/70 dark:text-rose-200"
                        : isCursor
                          ? "border-b-2 border-primary bg-primary-soft text-foreground"
                          : "text-muted-foreground"
                    }
                  >
                    {ch}
                  </span>
                );
              })}
            </div>

            <input
              ref={inputRef}
              type="text"
              value={typed}
              disabled={phase === "done"}
              onChange={(e) => handleTypingChange(e.target.value)}
              placeholder={
                phase === "idle" ? "Start typing here to launch the 60s clock..." : "Keep typing..."
              }
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="h-12 w-full rounded-xl border border-border bg-background px-4 font-mono text-sm outline-none focus:border-primary"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5 py-3 text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Unscramble the letters
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {scrambleDisplay.split("").map((ch, i) => (
                <span
                  key={i}
                  className="flex size-11 items-center justify-center rounded-xl border-2 border-primary/30 bg-primary-soft font-mono text-xl font-black text-primary sm:size-12 sm:text-2xl"
                >
                  {ch}
                </span>
              ))}
            </div>

            <div className="flex w-full max-w-xs items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={guess}
                disabled={phase === "done"}
                onChange={(e) => handleScrambleChange(e.target.value)}
                placeholder="Type word..."
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                className="h-12 flex-1 rounded-xl border border-border bg-background px-4 text-center font-mono text-base font-bold uppercase tracking-widest outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={advanceScramble}
                disabled={phase === "done"}
                aria-label="Skip word"
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted text-foreground hover:bg-accent cursor-pointer"
              >
                <SkipForward className="size-4" />
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {phase === "idle"
              ? "Timer starts automatically on your first keystroke"
              : "60-second sprint"}
          </span>
          <button
            type="button"
            onClick={() => reset(mode)}
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            Restart
          </button>
        </div>

        {phase === "done" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-background/90 p-6 text-center backdrop-blur-xs">
            <Trophy className="size-9 text-amber-500" />
            <h3 className="text-2xl font-bold text-foreground">Time&apos;s Up!</h3>
            {mode === "typing" ? (
              <>
                <div className="font-mono text-4xl font-extrabold text-primary tabular-nums">
                  {currentMetrics.wpm} <span className="text-xl">WPM</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Accuracy: <strong className="text-foreground">{currentMetrics.accuracy}%</strong>
                </p>
              </>
            ) : (
              <>
                <div className="font-mono text-4xl font-extrabold text-primary tabular-nums">
                  {solvedWords} <span className="text-xl">words</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Speed rating:{" "}
                  <strong className="text-foreground">{currentMetrics.wpm} WPM</strong>
                </p>
              </>
            )}
            <button
              type="button"
              onClick={() => reset(mode)}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              Run Again
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
