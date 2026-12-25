import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Flame, RotateCcw, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Hand = "rock" | "paper" | "scissors";
type Outcome = "win" | "lose" | "draw";
type AiMode = "casual" | "smart";

const HANDS: { id: Hand; label: string }[] = [
  { id: "rock", label: "Rock" },
  { id: "paper", label: "Paper" },
  { id: "scissors", label: "Scissors" },
];

const WIN_TARGET = 3; // Best of 5

function getOutcome(player: Hand, ai: Hand): Outcome {
  if (player === ai) return "draw";
  if (
    (player === "rock" && ai === "scissors") ||
    (player === "paper" && ai === "rock") ||
    (player === "scissors" && ai === "paper")
  ) {
    return "win";
  }
  return "lose";
}

function counterHand(hand: Hand): Hand {
  if (hand === "rock") return "paper";
  if (hand === "paper") return "scissors";
  return "rock";
}

function HandSvg({ hand, side, shaking }: { hand: Hand; side: "player" | "ai"; shaking: boolean }) {
  const fill = side === "player" ? "#2563EB" : "#E11D48";
  const accent = side === "player" ? "#DBEAFE" : "#FFE4E6";
  const flip = side === "ai" ? "scale-x-[-1]" : "";

  return (
    <div
      className={`flex size-24 items-center justify-center rounded-full border-4 shadow-md transition-transform sm:size-28 ${
        side === "player"
          ? "border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/60"
          : "border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/60"
      } ${shaking ? "animate-bounce" : ""}`}
    >
      <svg viewBox="0 0 80 80" className={`size-16 sm:size-20 ${flip}`} aria-hidden="true">
        {hand === "rock" ? (
          <g>
            <rect x="20" y="24" width="40" height="34" rx="14" fill={fill} />
            <rect x="16" y="34" width="16" height="20" rx="8" fill={accent} />
            <line
              x1="33"
              y1="26"
              x2="33"
              y2="42"
              stroke={accent}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1="45"
              y1="26"
              x2="45"
              y2="42"
              stroke={accent}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        ) : hand === "paper" ? (
          <g>
            <rect x="22" y="34" width="36" height="30" rx="12" fill={fill} />
            <rect x="22" y="14" width="7" height="26" rx="3.5" fill={fill} />
            <rect x="31" y="10" width="7" height="30" rx="3.5" fill={fill} />
            <rect x="40" y="12" width="7" height="28" rx="3.5" fill={fill} />
            <rect x="49" y="18" width="7" height="22" rx="3.5" fill={fill} />
            <rect
              x="14"
              y="36"
              width="12"
              height="7"
              rx="3.5"
              transform="rotate(-25 14 36)"
              fill={accent}
            />
          </g>
        ) : (
          <g>
            <circle cx="29" cy="54" r="9" fill="none" stroke={fill} strokeWidth="5.5" />
            <circle cx="51" cy="54" r="9" fill="none" stroke={fill} strokeWidth="5.5" />
            <path
              d="M33 46L52 14M47 46L28 14"
              stroke={fill}
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="40" cy="34" r="3.5" fill={accent} />
          </g>
        )}
      </svg>
    </div>
  );
}

export function RpsArenaGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [aiMode, setAiMode] = useState<AiMode>("smart");
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [playerHand, setPlayerHand] = useState<Hand>("rock");
  const [aiHand, setAiHand] = useState<Hand>("rock");
  const [revealing, setRevealing] = useState(false);
  const [statusText, setStatusText] = useState("Choose your hand to begin Best of 5!");
  const [lastOutcome, setLastOutcome] = useState<Outcome | null>(null);
  const [matchWinner, setMatchWinner] = useState<"player" | "ai" | null>(null);
  const [history, setHistory] = useState<Outcome[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  const countsRef = useRef<Record<Hand, number>>({ rock: 0, paper: 0, scissors: 0 });
  const timerRef = useRef<number | null>(null);
  const soundRef = useRef(soundEnabled);
  const winRef = useRef(onRecordWin);
  const playRef = useRef(onRecordPlay);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    winRef.current = onRecordWin;
    playRef.current = onRecordPlay;
  }, [onRecordWin, onRecordPlay]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const pickAiHand = useCallback((): Hand => {
    const all: Hand[] = ["rock", "paper", "scissors"];
    if (aiMode === "casual" || Math.random() < 0.45) {
      return all[Math.floor(Math.random() * 3)];
    }
    // Slight adaptive counter to player's most frequent throw
    const counts = countsRef.current;
    let favorite: Hand = "rock";
    if (counts.paper > counts[favorite]) favorite = "paper";
    if (counts.scissors > counts[favorite]) favorite = "scissors";
    return counterHand(favorite);
  }, [aiMode]);

  const throwHand = (choice: Hand) => {
    if (revealing || matchWinner) return;

    setRevealing(true);
    setPlayerHand("rock");
    setAiHand("rock");
    setLastOutcome(null);
    setStatusText("3... 2... 1...");
    playGameSound("click", soundRef.current);

    const nextAi = pickAiHand();
    countsRef.current[choice] += 1;

    timerRef.current = window.setTimeout(() => {
      setPlayerHand(choice);
      setAiHand(nextAi);
      setRevealing(false);

      const outcome = getOutcome(choice, nextAi);
      setLastOutcome(outcome);
      setHistory((prev) => [...prev, outcome]);

      if (outcome === "win") {
        const nextP = playerScore + 1;
        setPlayerScore(nextP);
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setStatusText(`${choice.toUpperCase()} beats ${nextAi.toUpperCase()}! Round Won!`);

        if (nextP >= WIN_TARGET) {
          setMatchWinner("player");
          playGameSound("win", soundRef.current);
          playRef.current();
          winRef.current();
        } else {
          playGameSound("merge", soundRef.current);
        }
      } else if (outcome === "lose") {
        const nextA = aiScore + 1;
        setAiScore(nextA);
        setStreak(0);
        setStatusText(`${nextAi.toUpperCase()} beats ${choice.toUpperCase()}! Rival scores.`);

        if (nextA >= WIN_TARGET) {
          setMatchWinner("ai");
          playGameSound("lose", soundRef.current);
          playRef.current();
        } else {
          playGameSound("error", soundRef.current);
        }
      } else {
        setStatusText(`Both threw ${choice.toUpperCase()} — Draw!`);
        playGameSound("draw", soundRef.current);
      }
    }, 420);
  };

  const resetMatch = (nextMode: AiMode = aiMode) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setAiMode(nextMode);
    setPlayerScore(0);
    setAiScore(0);
    setPlayerHand("rock");
    setAiHand("rock");
    setRevealing(false);
    setLastOutcome(null);
    setMatchWinner(null);
    setHistory([]);
    setStatusText("First to 3 wins takes the Best-of-5 match!");
    playGameSound("click", soundRef.current);
  };

  return (
    <div className="flex w-full max-w-[500px] flex-col items-center gap-3.5">
      {/* Mode + Streak */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2 shadow-soft">
        <div className="flex items-center gap-1">
          {(["casual", "smart"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => resetMatch(m)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                aiMode === m
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Bot className="size-3.5" />
              {m} AI
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 px-2 font-mono text-xs font-bold tabular-nums">
          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <Flame className="size-3.5" />
            Streak: {streak}
          </span>
          <span className="text-muted-foreground">Best: {bestStreak}</span>
        </div>
      </div>

      {/* Arena Stage */}
      <div className="relative w-full rounded-3xl border border-border bg-card p-6 shadow-lift">
        {/* Score Header */}
        <div className="mb-5 flex items-center justify-between text-center">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              You
            </div>
            <div className="font-mono text-3xl font-black text-foreground tabular-nums">
              {playerScore}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <span className="rounded-full bg-accent px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-accent-foreground">
              Best of 5
            </span>
            <span className="text-[11px] text-muted-foreground">First to 3</span>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              AI Rival
            </div>
            <div className="font-mono text-3xl font-black text-foreground tabular-nums">
              {aiScore}
            </div>
          </div>
        </div>

        {/* Animated Hands Clash */}
        <div className="flex items-center justify-center gap-6 py-2 sm:gap-10">
          <HandSvg hand={playerHand} side="player" shaking={revealing} />
          <span className="rounded-full bg-muted px-3 py-1 font-mono text-xs font-black text-muted-foreground">
            VS
          </span>
          <HandSvg hand={aiHand} side="ai" shaking={revealing} />
        </div>

        {/* Round Status */}
        <p
          className={`mt-4 text-center text-sm font-bold ${
            lastOutcome === "win"
              ? "text-emerald-600 dark:text-emerald-400"
              : lastOutcome === "lose"
                ? "text-rose-600 dark:text-rose-400"
                : "text-foreground"
          }`}
        >
          {statusText}
        </p>

        {/* Round History Dots */}
        {history.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {history.map((h, i) => (
              <span
                key={i}
                className={`inline-flex size-6 items-center justify-center rounded-full font-mono text-[10px] font-black text-white ${
                  h === "win" ? "bg-emerald-500" : h === "lose" ? "bg-rose-500" : "bg-slate-400"
                }`}
              >
                {h === "win" ? "W" : h === "lose" ? "L" : "D"}
              </span>
            ))}
          </div>
        ) : null}

        {matchWinner ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-background/90 p-6 text-center backdrop-blur-xs">
            <Trophy
              className={`size-10 ${matchWinner === "player" ? "text-amber-500" : "text-rose-500"}`}
            />
            <h3 className="text-2xl font-bold text-foreground">
              {matchWinner === "player" ? "Match Victory!" : "Rival Wins the Match"}
            </h3>
            <p className="font-mono text-lg font-bold text-primary tabular-nums">
              {playerScore} — {aiScore}
            </p>
            <button
              type="button"
              onClick={() => resetMatch()}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              Rematch
            </button>
          </div>
        ) : null}
      </div>

      {/* Hand Picker */}
      <div className="grid w-full grid-cols-3 gap-2.5">
        {HANDS.map((h) => (
          <button
            key={h.id}
            type="button"
            disabled={revealing || Boolean(matchWinner)}
            onClick={() => throwHand(h.id)}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-border bg-card py-3.5 text-sm font-bold text-foreground shadow-soft transition-all hover:border-primary hover:bg-primary-soft hover:text-primary active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <span>{h.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
