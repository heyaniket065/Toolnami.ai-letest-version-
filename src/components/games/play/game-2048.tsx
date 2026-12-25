import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Undo2, Trophy, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { playGameSound } from "@/lib/games-audio";
import type { GamePlayProps } from "@/lib/games-data";

type Grid = number[][];
type Dir = "up" | "down" | "left" | "right";

interface Snapshot {
  grid: Grid;
  score: number;
}

const TILE_STYLES: Record<number, string> = {
  0: "bg-slate-200/70 dark:bg-slate-800/80 text-transparent",
  2: "bg-white dark:bg-slate-700 text-slate-900 dark:text-white border border-slate-200/80 dark:border-slate-600",
  4: "bg-sky-50 dark:bg-sky-900/60 text-sky-900 dark:text-sky-100",
  8: "bg-sky-200 dark:bg-sky-700 text-sky-950 dark:text-white",
  16: "bg-blue-400 text-white",
  32: "bg-blue-500 text-white",
  64: "bg-blue-600 text-white",
  128: "bg-amber-300 text-amber-950",
  256: "bg-amber-400 text-amber-950",
  512: "bg-amber-500 text-white",
  1024: "bg-orange-500 text-white",
  2048: "bg-gradient-to-br from-yellow-300 to-amber-500 text-amber-950 ring-2 ring-yellow-200",
};

function emptyGrid(): Grid {
  return Array.from({ length: 4 }, () => Array(4).fill(0));
}

function addRandomTile(grid: Grid): Grid {
  const next = grid.map((r) => [...r]);
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (next[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return next;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function startGrid(): Grid {
  return addRandomTile(addRandomTile(emptyGrid()));
}

function slideRowLeft(row: number[]): { row: number[]; gained: number; merged: boolean } {
  const compact = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  let merged = false;
  let i = 0;
  while (i < compact.length) {
    if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
      const val = compact[i] * 2;
      out.push(val);
      gained += val;
      merged = true;
      i += 2;
    } else {
      out.push(compact[i]);
      i += 1;
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, gained, merged };
}

function rotateCW(g: Grid): Grid {
  return Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => g[3 - c][r]));
}

function moveGrid(
  grid: Grid,
  dir: Dir,
): { grid: Grid; moved: boolean; gained: number; merged: boolean } {
  let g = grid.map((r) => [...r]);
  const rotCount = dir === "left" ? 0 : dir === "down" ? 1 : dir === "right" ? 2 : 3;
  for (let i = 0; i < rotCount; i++) g = rotateCW(g);

  let gained = 0;
  let merged = false;
  const next = g.map((row) => {
    const res = slideRowLeft(row);
    gained += res.gained;
    if (res.merged) merged = true;
    return res.row;
  });

  const backCount = (4 - rotCount) % 4;
  let final = next;
  for (let i = 0; i < backCount; i++) final = rotateCW(final);

  let moved = false;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (final[r][c] !== grid[r][c]) moved = true;
    }
  }
  return { grid: final, moved, gained, merged };
}

function canMove(grid: Grid): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) return true;
      if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
      if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

export function Game2048({
  soundEnabled,
  onRecordScore,
  onRecordWin,
  onRecordPlay,
}: GamePlayProps) {
  const [grid, setGrid] = useState<Grid>(() => startGrid());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [won2048, setWon2048] = useState(false);
  const [keepGoing, setKeepGoing] = useState(false);
  const [over, setOver] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const recordedPlayRef = useRef(false);

  const performMove = useCallback(
    (dir: Dir) => {
      if (over || (won2048 && !keepGoing)) return;
      const res = moveGrid(grid, dir);
      if (!res.moved) return;

      if (!recordedPlayRef.current) {
        recordedPlayRef.current = true;
        onRecordPlay();
      }

      setHistory((prev) => [...prev.slice(-19), { grid, score }]);
      const nextGrid = addRandomTile(res.grid);
      const nextScore = score + res.gained;
      setGrid(nextGrid);
      setScore(nextScore);
      if (nextScore > best) setBest(nextScore);
      onRecordScore(nextScore);

      playGameSound(res.merged ? "merge" : "slide", soundEnabled);

      if (!won2048 && nextGrid.some((row) => row.includes(2048))) {
        setWon2048(true);
        onRecordWin();
        playGameSound("win", soundEnabled);
      } else if (!canMove(nextGrid)) {
        setOver(true);
        playGameSound("lose", soundEnabled);
      }
    },
    [
      grid,
      score,
      best,
      over,
      won2048,
      keepGoing,
      soundEnabled,
      onRecordPlay,
      onRecordScore,
      onRecordWin,
    ],
  );

  // Keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "up",
        W: "up",
        s: "down",
        S: "down",
        a: "left",
        A: "left",
        d: "right",
        D: "right",
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        performMove(dir);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [performMove]);

  const handleUndo = () => {
    if (history.length === 0) return;
    playGameSound("click", soundEnabled);
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setGrid(last.grid);
    setScore(last.score);
    setOver(false);
  };

  const reset = () => {
    playGameSound("click", soundEnabled);
    setGrid(startGrid());
    setScore(0);
    setHistory([]);
    setWon2048(false);
    setKeepGoing(false);
    setOver(false);
    recordedPlayRef.current = false;
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.hypot(dx, dy) < 28) return;
    if (Math.abs(dx) > Math.abs(dy)) performMove(dx > 0 ? "right" : "left");
    else performMove(dy > 0 ? "down" : "up");
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 select-none">
      {/* Score & Actions */}
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex gap-2 font-mono tabular-nums">
          <div className="rounded-xl border border-border bg-card px-3.5 py-1.5 text-center">
            <div className="text-[10px] font-sans font-bold uppercase text-muted-foreground">
              Score
            </div>
            <div className="text-lg font-extrabold text-foreground">{score}</div>
          </div>
          <div className="rounded-xl border border-amber-300/60 bg-amber-50/70 dark:bg-amber-950/40 px-3.5 py-1.5 text-center">
            <div className="text-[10px] font-sans font-bold uppercase text-amber-700 dark:text-amber-300">
              Best
            </div>
            <div className="text-lg font-extrabold text-amber-600 dark:text-amber-300">{best}</div>
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="size-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground cursor-pointer"
          >
            <RotateCcw className="size-3.5" /> New
          </button>
        </div>
      </div>

      {/* 4x4 Grid */}
      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="relative aspect-square w-full touch-none rounded-3xl bg-slate-300/80 dark:bg-slate-900 p-3 shadow-lift"
      >
        <div className="grid h-full w-full grid-cols-4 grid-rows-4 gap-2.5">
          {grid.flatMap((row, r) =>
            row.map((val, c) => {
              const cls =
                TILE_STYLES[val] ?? "bg-slate-900 text-amber-300 ring-2 ring-amber-400/60";
              return (
                <div
                  key={`${r}-${c}`}
                  className={`flex items-center justify-center rounded-2xl font-display font-extrabold shadow-xs transition-all duration-150 ${cls} ${
                    val >= 1024
                      ? "text-xl sm:text-2xl"
                      : val >= 128
                        ? "text-2xl sm:text-3xl"
                        : "text-3xl"
                  }`}
                >
                  {val > 0 ? val : ""}
                </div>
              );
            }),
          )}
        </div>

        {/* Win / Game Over Overlay */}
        {(won2048 && !keepGoing) || over ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-slate-900/70 backdrop-blur-xs text-center text-white p-6">
            <Trophy className="size-10 text-amber-400" />
            <h3 className="text-2xl font-extrabold">
              {won2048 && !keepGoing ? "You reached 2048!" : "Game Over"}
            </h3>
            <p className="text-sm text-white/80 font-mono tabular-nums">Final score: {score}</p>
            <div className="flex gap-2">
              {won2048 && !keepGoing ? (
                <button
                  type="button"
                  onClick={() => setKeepGoing(true)}
                  className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 cursor-pointer"
                >
                  Keep Playing
                </button>
              ) : null}
              <button
                type="button"
                onClick={reset}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground cursor-pointer"
              >
                Play Again
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* On-screen Touch D-Pad (great for mobile & mouse) */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        <div />
        <button
          type="button"
          aria-label="Slide Up"
          onClick={() => performMove("up")}
          className="flex size-12 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-soft active:scale-95 cursor-pointer"
        >
          <ArrowUp className="size-5" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Slide Left"
          onClick={() => performMove("left")}
          className="flex size-12 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-soft active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Slide Down"
          onClick={() => performMove("down")}
          className="flex size-12 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-soft active:scale-95 cursor-pointer"
        >
          <ArrowDown className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Slide Right"
          onClick={() => performMove("right")}
          className="flex size-12 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-soft active:scale-95 cursor-pointer"
        >
          <ArrowRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
