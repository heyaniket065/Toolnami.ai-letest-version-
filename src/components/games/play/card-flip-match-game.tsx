import { useCallback, useEffect, useRef, useState } from "react";
import {
  Anchor,
  Bike,
  Camera,
  Cloud,
  Coffee,
  Compass,
  Crown,
  Diamond,
  Flame,
  Gift,
  Heart,
  Leaf,
  Moon,
  Music,
  Rocket,
  RotateCcw,
  Star,
  Sun,
  Trophy,
  Umbrella,
  type LucideIcon,
} from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type GridMode = 4 | 6;

interface IconPairDef {
  id: string;
  Icon: LucideIcon;
  color: string;
}

const ICON_POOL: IconPairDef[] = [
  { id: "star", Icon: Star, color: "text-amber-500" },
  { id: "heart", Icon: Heart, color: "text-rose-500" },
  { id: "rocket", Icon: Rocket, color: "text-blue-600" },
  { id: "flame", Icon: Flame, color: "text-orange-500" },
  { id: "crown", Icon: Crown, color: "text-yellow-600" },
  { id: "diamond", Icon: Diamond, color: "text-cyan-500" },
  { id: "leaf", Icon: Leaf, color: "text-emerald-600" },
  { id: "moon", Icon: Moon, color: "text-indigo-500" },
  { id: "sun", Icon: Sun, color: "text-amber-500" },
  { id: "music", Icon: Music, color: "text-fuchsia-500" },
  { id: "camera", Icon: Camera, color: "text-slate-700 dark:text-slate-200" },
  { id: "coffee", Icon: Coffee, color: "text-amber-800 dark:text-amber-400" },
  { id: "compass", Icon: Compass, color: "text-sky-600" },
  { id: "anchor", Icon: Anchor, color: "text-blue-800 dark:text-blue-300" },
  { id: "bike", Icon: Bike, color: "text-teal-600" },
  { id: "cloud", Icon: Cloud, color: "text-sky-500" },
  { id: "gift", Icon: Gift, color: "text-pink-500" },
  { id: "umbrella", Icon: Umbrella, color: "text-violet-600" },
];

interface CardItem {
  uid: number;
  pairId: string;
  Icon: LucideIcon;
  color: string;
  matched: boolean;
}

function buildDeck(grid: GridMode): CardItem[] {
  const pairCount = (grid * grid) / 2;
  const chosen = ICON_POOL.slice(0, pairCount);
  const deck: CardItem[] = [];
  chosen.forEach((item, idx) => {
    deck.push({
      uid: idx * 2,
      pairId: item.id,
      Icon: item.Icon,
      color: item.color,
      matched: false,
    });
    deck.push({
      uid: idx * 2 + 1,
      pairId: item.id,
      Icon: item.Icon,
      color: item.color,
      matched: false,
    });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function CardFlipMatchGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const [grid, setGrid] = useState<GridMode>(4);
  const [deck, setDeck] = useState<CardItem[]>(() => buildDeck(4));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [lastScore, setLastScore] = useState(0);

  const lockRef = useRef(false);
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

  useEffect(() => {
    if (!started || won) return;
    const id = window.setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, won]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const restart = useCallback((nextGrid: GridMode) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    lockRef.current = false;
    setGrid(nextGrid);
    setDeck(buildDeck(nextGrid));
    setFlipped([]);
    setMoves(0);
    setElapsed(0);
    setStarted(false);
    setWon(false);
    setLastScore(0);
    playGameSound("click", soundRef.current);
  }, []);

  const handleCardClick = (index: number) => {
    if (lockRef.current || won) return;
    const card = deck[index];
    if (!card || card.matched || flipped.includes(index)) return;

    if (!started) setStarted(true);
    playGameSound("slide", soundRef.current);

    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length < 2) return;

    const [a, b] = nextFlipped;
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    lockRef.current = true;

    if (deck[a].pairId === deck[b].pairId) {
      const updated = deck.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
      setDeck(updated);
      setFlipped([]);
      lockRef.current = false;
      playGameSound("merge", soundRef.current);

      if (updated.every((c) => c.matched)) {
        const base = grid === 6 ? 1200 : 600;
        const computed = Math.max(100, base - nextMoves * 8 - elapsed * 2);
        setLastScore(computed);
        setWon(true);
        playGameSound("win", soundRef.current);
        playRef.current();
        scoreRef.current(computed, "desc");
      }
    } else {
      timerRef.current = window.setTimeout(() => {
        setFlipped([]);
        lockRef.current = false;
      }, 650);
    }
  };

  const matchedPairs = deck.filter((c) => c.matched).length / 2;
  const totalPairs = (grid * grid) / 2;

  return (
    <div className="flex w-full max-w-[480px] flex-col items-center gap-3">
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2 shadow-soft">
        <div className="flex items-center gap-1">
          {([4, 6] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => restart(mode)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                grid === mode
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {mode}×{mode} ({(mode * mode) / 2} pairs)
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 px-2 font-mono text-xs font-bold text-foreground tabular-nums">
          <span>{moves} moves</span>
          <span className="text-primary">{elapsed}s</span>
        </div>
      </div>

      {/* Progress */}
      <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
        <span>
          Matched: <strong className="text-foreground">{matchedPairs}</strong> / {totalPairs}
        </span>
        <button
          type="button"
          onClick={() => restart(grid)}
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline cursor-pointer"
        >
          <RotateCcw className="size-3.5" />
          Shuffle
        </button>
      </div>

      {/* Card Grid */}
      <div className="relative w-full rounded-2xl border border-border bg-card/70 p-3 shadow-lift">
        <div
          className={`grid ${grid === 6 ? "grid-cols-6 gap-1.5 sm:gap-2" : "grid-cols-4 gap-2.5"}`}
        >
          {deck.map((card, idx) => {
            const isOpen = card.matched || flipped.includes(idx);
            const Icon = card.Icon;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleCardClick(idx)}
                aria-label={isOpen ? card.pairId : "Hidden card"}
                className={`flex aspect-square items-center justify-center rounded-xl border transition-all duration-200 cursor-pointer ${
                  card.matched
                    ? "border-emerald-300 bg-emerald-50 dark:border-emerald-700/70 dark:bg-emerald-950/50 scale-[0.98]"
                    : isOpen
                      ? "border-primary/50 bg-card shadow-sm"
                      : "border-cyan-500/20 bg-cyan-600 text-white hover:bg-cyan-500 active:scale-95"
                }`}
              >
                {isOpen ? (
                  <Icon
                    className={`${grid === 6 ? "size-5 sm:size-6" : "size-7 sm:size-8"} ${card.color}`}
                  />
                ) : (
                  <span className={`${grid === 6 ? "text-sm" : "text-lg"} font-black opacity-75`}>
                    ?
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {won ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-background/85 p-6 text-center backdrop-blur-xs">
            <Trophy className="size-9 text-amber-500" />
            <h3 className="text-2xl font-bold text-foreground">All Pairs Matched!</h3>
            <div className="font-mono text-3xl font-extrabold text-primary tabular-nums">
              {lastScore} pts
            </div>
            <p className="text-xs text-muted-foreground">
              {moves} moves in {elapsed}s ({grid}×{grid})
            </p>
            <button
              type="button"
              onClick={() => restart(grid)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              Play Again
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
