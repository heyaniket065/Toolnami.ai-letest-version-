import { useCallback, useEffect, useRef, useState } from "react";
import { Bomb, Flag, Pickaxe, RotateCcw, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type DiffId = "easy" | "medium" | "hard";
type Phase = "idle" | "playing" | "won" | "lost";

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adj: number;
}

const CONFIG: Record<DiffId, { label: string; size: number; mines: number }> = {
  easy: { label: "Easy 8×8", size: 8, mines: 10 },
  medium: { label: "Med 10×10", size: 10, mines: 18 },
  hard: { label: "Hard 12×12", size: 12, mines: 28 },
};

const NUM_COLORS: Record<number, string> = {
  1: "text-blue-600 dark:text-blue-400",
  2: "text-emerald-600 dark:text-emerald-400",
  3: "text-rose-600 dark:text-rose-400",
  4: "text-indigo-700 dark:text-indigo-300",
  5: "text-amber-700 dark:text-amber-400",
  6: "text-cyan-700 dark:text-cyan-300",
  7: "text-slate-900 dark:text-slate-100",
  8: "text-slate-500",
};

function makeEmptyBoard(size: number): Cell[][] {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 })),
  );
}

function populateMines(size: number, mines: number, safeR: number, safeC: number): Cell[][] {
  const board = makeEmptyBoard(size);
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    if (board[r][c].mine) continue;
    if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
    board[r][c].mine = true;
    placed += 1;
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && board[nr][nc].mine) {
            count += 1;
          }
        }
      }
      board[r][c].adj = count;
    }
  }
  return board;
}

export function MinesweeperGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [diff, setDiff] = useState<DiffId>("easy");
  const [board, setBoard] = useState<Cell[][]>(() => makeEmptyBoard(CONFIG.easy.size));
  const [phase, setPhase] = useState<Phase>("idle");
  const [flagMode, setFlagMode] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const pressTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);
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
    if (phase !== "playing") return;
    const id = window.setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const { size, mines } = CONFIG[diff];

  const resetBoard = useCallback((nextDiff: DiffId) => {
    setDiff(nextDiff);
    setBoard(makeEmptyBoard(CONFIG[nextDiff].size));
    setPhase("idle");
    setFlagMode(false);
    setElapsed(0);
    playGameSound("click", soundRef.current);
  }, []);

  const toggleFlag = useCallback(
    (r: number, c: number) => {
      if (phase === "won" || phase === "lost") return;
      setBoard((prev) => {
        const cell = prev[r][c];
        if (cell.revealed) return prev;
        playGameSound("click", soundRef.current);
        return prev.map((row, ri) =>
          row.map((item, ci) =>
            ri === r && ci === c ? { ...item, flagged: !item.flagged } : item,
          ),
        );
      });
    },
    [phase],
  );

  const revealCell = useCallback(
    (r: number, c: number) => {
      if (phase === "won" || phase === "lost") return;

      const working: Cell[][] =
        phase === "idle"
          ? populateMines(size, mines, r, c)
          : board.map((row) => row.map((item) => ({ ...item })));

      const cell = working[r][c];
      if (cell.revealed || cell.flagged) return;

      if (phase === "idle") {
        setPhase("playing");
      }

      if (cell.mine) {
        // Reveal all mines on detonation
        for (let rr = 0; rr < size; rr++) {
          for (let cc = 0; cc < size; cc++) {
            if (working[rr][cc].mine) working[rr][cc].revealed = true;
          }
        }
        setBoard(working);
        setPhase("lost");
        playGameSound("lose", soundRef.current);
        playRef.current();
        return;
      }

      // BFS flood-fill
      const queue: [number, number][] = [[r, c]];
      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        const cur = working[cr][cc];
        if (cur.revealed || cur.flagged) continue;
        cur.revealed = true;
        if (cur.adj === 0) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = cr + dr;
              const nc = cc + dc;
              if (nr >= 0 && nr < size && nc >= 0 && nc < size && !working[nr][nc].revealed) {
                queue.push([nr, nc]);
              }
            }
          }
        }
      }

      const safeLeft = working.flat().filter((item) => !item.mine && !item.revealed).length;
      setBoard(working);
      if (safeLeft === 0) {
        setPhase("won");
        playGameSound("win", soundRef.current);
        playRef.current();
        winRef.current();
      } else {
        playGameSound("drop", soundRef.current);
      }
    },
    [phase, size, mines, board],
  );

  const handleTileTap = (r: number, c: number) => {
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }
    if (flagMode) toggleFlag(r, c);
    else revealCell(r, c);
  };

  const clearLongPress = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const flagsUsed = board.flat().filter((c) => c.flagged).length;

  return (
    <div className="flex w-full max-w-[460px] flex-col items-center gap-3">
      {/* Difficulty & Counters */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2 shadow-soft">
        <div className="flex items-center gap-1">
          {(["easy", "medium", "hard"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => resetBoard(id)}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                diff === id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {CONFIG[id].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 px-2 font-mono text-xs font-bold tabular-nums">
          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
            <Bomb className="size-3.5" />
            {mines - flagsUsed}
          </span>
          <span className="text-foreground">{elapsed}s</span>
        </div>
      </div>

      {/* Mode Switch for Mobile */}
      <div className="grid w-full grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setFlagMode(false)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-colors cursor-pointer ${
            !flagMode
              ? "border-primary bg-primary-soft text-primary"
              : "border-border bg-card text-muted-foreground"
          }`}
        >
          <Pickaxe className="size-3.5" />
          Reveal Tile
        </button>
        <button
          type="button"
          onClick={() => setFlagMode(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-colors cursor-pointer ${
            flagMode
              ? "border-rose-400 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
              : "border-border bg-card text-muted-foreground"
          }`}
        >
          <Flag className="size-3.5" />
          Flag Mode
        </button>
      </div>

      {/* Board */}
      <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-slate-200 p-2 shadow-lift dark:bg-slate-800">
        <div
          className="grid gap-1 select-none touch-manipulation"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleTileTap(r, c)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  toggleFlag(r, c);
                }}
                onPointerDown={() => {
                  didLongPressRef.current = false;
                  clearLongPress();
                  pressTimerRef.current = window.setTimeout(() => {
                    didLongPressRef.current = true;
                    toggleFlag(r, c);
                  }, 420);
                }}
                onPointerUp={clearLongPress}
                onPointerCancel={clearLongPress}
                onPointerLeave={clearLongPress}
                className={`flex aspect-square items-center justify-center rounded-lg font-mono text-xs font-extrabold transition-colors sm:text-sm cursor-pointer ${
                  cell.revealed
                    ? cell.mine
                      ? "bg-rose-500 text-white"
                      : "bg-card text-foreground shadow-inner"
                    : cell.flagged
                      ? "bg-amber-100 text-rose-600 shadow-sm dark:bg-amber-950/70"
                      : "bg-slate-50 shadow-sm hover:bg-white active:scale-95 dark:bg-slate-700 dark:hover:bg-slate-600"
                }`}
              >
                {cell.revealed ? (
                  cell.mine ? (
                    <Bomb className="size-3.5 sm:size-4" />
                  ) : cell.adj > 0 ? (
                    <span className={NUM_COLORS[cell.adj]}>{cell.adj}</span>
                  ) : null
                ) : cell.flagged ? (
                  <Flag className="size-3.5 fill-current text-rose-600 sm:size-4" />
                ) : null}
              </button>
            )),
          )}
        </div>

        {phase === "won" || phase === "lost" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/60 p-6 text-center backdrop-blur-[2px]">
            <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-border bg-card px-7 py-5 shadow-lift">
              {phase === "won" ? (
                <Trophy className="size-8 text-amber-500" />
              ) : (
                <Bomb className="size-8 text-rose-500" />
              )}
              <h3 className="text-xl font-bold text-foreground">
                {phase === "won" ? "Field Cleared!" : "Boom! Mine Hit"}
              </h3>
              <p className="font-mono text-xs text-muted-foreground">Time: {elapsed}s</p>
              <button
                type="button"
                onClick={() => resetBoard(diff)}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
              >
                <RotateCcw className="size-4" />
                Play Again
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
