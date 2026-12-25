import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

const SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];

function isSolvedBoard(tiles: number[]): boolean {
  return tiles.every((val, idx) => val === SOLVED[idx]);
}

// Performs legal random slides from the solved state so every board is mathematically solvable
function createShuffledBoard(steps = 180): number[] {
  const arr = [...SOLVED];
  let blank = 15;
  let lastBlank = -1;

  for (let i = 0; i < steps; i++) {
    const r = Math.floor(blank / 4);
    const c = blank % 4;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push((r - 1) * 4 + c);
    if (r < 3) neighbors.push((r + 1) * 4 + c);
    if (c > 0) neighbors.push(r * 4 + (c - 1));
    if (c < 3) neighbors.push(r * 4 + (c + 1));

    const choices = neighbors.filter((n) => n !== lastBlank);
    const pick = choices[Math.floor(Math.random() * choices.length)];
    arr[blank] = arr[pick];
    arr[pick] = 0;
    lastBlank = blank;
    blank = pick;
  }

  return isSolvedBoard(arr) ? createShuffledBoard(steps) : arr;
}

export function Sliding15Game({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [tiles, setTiles] = useState<number[]>(() => createShuffledBoard());
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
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

  useEffect(() => {
    if (!started || won) return;
    const id = window.setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, won]);

  const shuffle = useCallback(() => {
    setTiles(createShuffledBoard());
    setMoves(0);
    setElapsed(0);
    setStarted(false);
    setWon(false);
    playGameSound("click", soundRef.current);
  }, []);

  const trySlideIndex = useCallback(
    (idx: number) => {
      if (won) return;
      const blankIdx = tiles.indexOf(0);
      const r1 = Math.floor(idx / 4);
      const c1 = idx % 4;
      const r2 = Math.floor(blankIdx / 4);
      const c2 = blankIdx % 4;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

      if (!started) setStarted(true);
      const next = [...tiles];
      next[blankIdx] = next[idx];
      next[idx] = 0;
      setTiles(next);
      setMoves((m) => m + 1);

      if (isSolvedBoard(next)) {
        setWon(true);
        playGameSound("win", soundRef.current);
        playRef.current();
        winRef.current();
      } else {
        playGameSound("slide", soundRef.current);
      }
    },
    [tiles, won, started],
  );

  const slideByDelta = useCallback(
    (dr: number, dc: number) => {
      const blankIdx = tiles.indexOf(0);
      const br = Math.floor(blankIdx / 4);
      const bc = blankIdx % 4;
      // Moving a tile UP means pulling the tile BELOW the blank into the blank
      const tr = br - dr;
      const tc = bc - dc;
      if (tr < 0 || tr > 3 || tc < 0 || tc > 3) return;
      trySlideIndex(tr * 4 + tc);
    },
    [tiles, trySlideIndex],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (won) return;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        slideByDelta(-1, 0);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        slideByDelta(1, 0);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        slideByDelta(0, -1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        slideByDelta(0, 1);
      }
    };
    window.addEventListener("keydown", onKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [won, slideByDelta]);

  const inPlaceCount = tiles.filter((val, idx) => val !== 0 && val === SOLVED[idx]).length;

  return (
    <div className="flex w-full max-w-[400px] flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-4 py-2.5 shadow-soft">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Moves
          </div>
          <div className="font-mono text-lg font-bold leading-tight text-foreground tabular-nums">
            {moves}
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            In Place
          </div>
          <div className="font-mono text-lg font-bold leading-tight text-violet-600 dark:text-violet-400 tabular-nums">
            {inPlaceCount}/15
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Time
          </div>
          <div className="font-mono text-lg font-bold leading-tight text-primary tabular-nums">
            {elapsed}s
          </div>
        </div>
      </div>

      {/* 4x4 Tile Tray */}
      <div
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const start = touchStartRef.current;
          const t = e.changedTouches[0];
          touchStartRef.current = null;
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          if (Math.hypot(dx, dy) < 26) return;
          if (Math.abs(dx) > Math.abs(dy)) slideByDelta(0, dx > 0 ? 1 : -1);
          else slideByDelta(dy > 0 ? 1 : -1, 0);
        }}
        className="relative grid aspect-square w-full grid-cols-4 gap-2.5 rounded-3xl border border-violet-200 bg-violet-100/80 p-3 shadow-lift touch-none select-none dark:border-violet-800/60 dark:bg-violet-950/50"
      >
        {tiles.map((val, idx) => {
          if (val === 0) {
            return (
              <div
                key={`blank-${idx}`}
                className="rounded-2xl bg-violet-200/50 dark:bg-slate-900/40"
              />
            );
          }
          const correct = val === SOLVED[idx];
          return (
            <button
              key={val}
              type="button"
              onClick={() => trySlideIndex(idx)}
              className={`flex items-center justify-center rounded-2xl border-2 font-mono text-2xl font-black shadow-sm transition-transform active:scale-95 cursor-pointer sm:text-3xl ${
                correct
                  ? "border-violet-500 bg-violet-600 text-white"
                  : "border-white bg-card text-foreground hover:border-violet-300"
              }`}
            >
              {val}
            </button>
          );
        })}

        {won ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-background/88 p-6 text-center backdrop-blur-xs">
            <Trophy className="size-10 text-amber-500" />
            <h3 className="text-2xl font-bold text-foreground">Solved 1–15!</h3>
            <p className="font-mono text-sm text-muted-foreground">
              {moves} moves · {elapsed}s
            </p>
            <button
              type="button"
              onClick={shuffle}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              Shuffle Again
            </button>
          </div>
        ) : null}
      </div>

      <button
        type="button"
        onClick={shuffle}
        className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
      >
        <RotateCcw className="size-3.5" />
        Shuffle Board
      </button>
    </div>
  );
}
