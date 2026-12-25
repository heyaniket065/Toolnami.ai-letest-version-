import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Undo2, Trophy, Bot, Users } from "lucide-react";
import { playGameSound } from "@/lib/games-audio";
import type { GamePlayProps } from "@/lib/games-data";

const ROWS = 6;
const COLS = 7;
type Player = 1 | 2; // 1 = Blue (You), 2 = Yellow (AI / P2)
type Grid = (Player | 0)[][];

function emptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function cloneGrid(g: Grid): Grid {
  return g.map((r) => [...r]);
}

function dropRow(g: Grid, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (g[r][col] === 0) return r;
  }
  return -1;
}

function checkWin(g: Grid, player: Player): [number, number][] | null {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (g[r][c] !== player) continue;
      for (const [dr, dc] of dirs) {
        const line: [number, number][] = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || g[nr][nc] !== player) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) return line;
      }
    }
  }
  return null;
}

function scoreWindow(win: number[], player: Player): number {
  const opp: Player = player === 1 ? 2 : 1;
  let pCount = 0;
  let oCount = 0;
  let eCount = 0;
  for (const cell of win) {
    if (cell === player) pCount++;
    else if (cell === opp) oCount++;
    else eCount++;
  }
  if (pCount === 4) return 10000;
  if (oCount === 3 && eCount === 1) return -120;
  if (pCount === 3 && eCount === 1) return 60;
  if (pCount === 2 && eCount === 2) return 12;
  return 0;
}

function evaluate(g: Grid, player: Player): number {
  let score = 0;
  // Center column bias
  const center = Math.floor(COLS / 2);
  for (let r = 0; r < ROWS; r++) {
    if (g[r][center] === player) score += 8;
  }
  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow([g[r][c], g[r][c + 1], g[r][c + 2], g[r][c + 3]], player);
    }
  }
  // Vertical
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      score += scoreWindow([g[r][c], g[r + 1][c], g[r + 2][c], g[r + 3][c]], player);
    }
  }
  // Diagonal
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow([g[r][c], g[r + 1][c + 1], g[r + 2][c + 2], g[r + 3][c + 3]], player);
      score += scoreWindow([g[r + 3][c], g[r + 2][c + 1], g[r + 1][c + 2], g[r][c + 3]], player);
    }
  }
  return score;
}

function minimax(
  g: Grid,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
): { col: number; score: number } {
  const validCols = [3, 2, 4, 1, 5, 0, 6].filter((c) => dropRow(g, c) !== -1);
  if (checkWin(g, 2)) return { col: -1, score: 100000 + depth };
  if (checkWin(g, 1)) return { col: -1, score: -100000 - depth };
  if (depth === 0 || validCols.length === 0) return { col: -1, score: evaluate(g, 2) };

  if (maximizing) {
    let bestScore = -Infinity;
    let bestCol = validCols[0];
    for (const c of validCols) {
      const r = dropRow(g, c);
      const next = cloneGrid(g);
      next[r][c] = 2;
      const val = minimax(next, depth - 1, alpha, beta, false).score;
      if (val > bestScore) {
        bestScore = val;
        bestCol = c;
      }
      alpha = Math.max(alpha, val);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  }
  let bestScore = Infinity;
  let bestCol = validCols[0];
  for (const c of validCols) {
    const r = dropRow(g, c);
    const next = cloneGrid(g);
    next[r][c] = 1;
    const val = minimax(next, depth - 1, alpha, beta, true).score;
    if (val < bestScore) {
      bestScore = val;
      bestCol = c;
    }
    beta = Math.min(beta, val);
    if (alpha >= beta) break;
  }
  return { col: bestCol, score: bestScore };
}

export function Connect4Game({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [mode, setMode] = useState<"ai" | "2p">("ai");
  const [difficulty, setDifficulty] = useState<"easy" | "smart">("smart");
  const [history, setHistory] = useState<
    { grid: Grid; turn: Player; last: [number, number] | null }[]
  >([{ grid: emptyGrid(), turn: 1, last: null }]);
  const [hoverCol, setHoverCol] = useState<number>(3);
  const [thinking, setThinking] = useState(false);
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const recordedRef = useRef(false);

  const cur = history[history.length - 1];
  const win1 = checkWin(cur.grid, 1);
  const win2 = checkWin(cur.grid, 2);
  const winLine = win1 ?? win2;
  const isFull = cur.grid[0].every((c) => c !== 0);
  const gameOver = Boolean(winLine) || isFull;
  const winner: Player | "draw" | null = win1 ? 1 : win2 ? 2 : isFull ? "draw" : null;

  useEffect(() => {
    if (gameOver && !recordedRef.current) {
      recordedRef.current = true;
      onRecordPlay();
      if (winner === 1) {
        setScores((s) => ({ ...s, p1: s.p1 + 1 }));
        onRecordWin();
        playGameSound("win", soundEnabled);
      } else if (winner === 2) {
        setScores((s) => ({ ...s, p2: s.p2 + 1 }));
        if (mode === "2p") onRecordWin();
        playGameSound(mode === "ai" ? "lose" : "win", soundEnabled);
      } else {
        playGameSound("draw", soundEnabled);
      }
    }
  }, [gameOver, winner, mode, onRecordPlay, onRecordWin, soundEnabled]);

  const dropInCol = useCallback(
    (col: number) => {
      const r = dropRow(cur.grid, col);
      if (r === -1) return;
      const nextGrid = cloneGrid(cur.grid);
      nextGrid[r][col] = cur.turn;
      playGameSound("drop", soundEnabled);
      setHistory((prev) => [
        ...prev,
        { grid: nextGrid, turn: cur.turn === 1 ? 2 : 1, last: [r, col] },
      ]);
    },
    [cur, soundEnabled],
  );

  // AI move
  useEffect(() => {
    if (mode !== "ai" || cur.turn !== 2 || gameOver) return;
    setThinking(true);
    const timer = window.setTimeout(() => {
      setThinking(false);
      const valid = Array.from({ length: COLS }, (_, i) => i).filter(
        (c) => dropRow(cur.grid, c) !== -1,
      );
      if (valid.length === 0) return;
      const col =
        difficulty === "easy"
          ? valid[Math.floor(Math.random() * valid.length)]
          : minimax(cur.grid, 4, -Infinity, Infinity, true).col;
      dropInCol(col);
    }, 360);
    return () => window.clearTimeout(timer);
  }, [mode, cur, difficulty, gameOver, dropInCol]);

  const handleColClick = (col: number) => {
    if (gameOver || thinking) return;
    if (mode === "ai" && cur.turn === 2) return;
    if (dropRow(cur.grid, col) === -1) return;
    dropInCol(col);
  };

  const reset = () => {
    playGameSound("click", soundEnabled);
    setHistory([{ grid: emptyGrid(), turn: 1, last: null }]);
    setThinking(false);
    recordedRef.current = false;
  };

  const undo = () => {
    if (history.length <= 1 || thinking) return;
    playGameSound("click", soundEnabled);
    recordedRef.current = false;
    setHistory((prev) => {
      const steps = mode === "ai" && prev.length >= 3 && cur.turn === 1 ? 2 : 1;
      return prev.slice(0, Math.max(1, prev.length - steps));
    });
  };

  const isWinCell = (r: number, c: number) =>
    Boolean(winLine?.some(([wr, wc]) => wr === r && wc === c));

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 select-none">
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode("ai");
              reset();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              mode === "ai" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Bot className="size-3.5" /> vs AI
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("2p");
              reset();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              mode === "2p" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Users className="size-3.5" /> 2 Players
          </button>
        </div>

        {mode === "ai" ? (
          <div className="inline-flex rounded-xl bg-muted p-1">
            {(["easy", "smart"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                  difficulty === d
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={history.length <= 1 || thinking}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="size-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="size-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Status */}
      <div className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-semibold">
          {gameOver ? (
            <Trophy className="size-4 text-amber-500" />
          ) : (
            <span
              className={`size-3 rounded-full ${cur.turn === 1 ? "bg-red-500" : "bg-amber-400"}`}
            />
          )}
          <span>
            {gameOver
              ? winner === "draw"
                ? "It's a Draw!"
                : `${winner === 1 ? "Red" : "Yellow"} connects 4!`
              : thinking
                ? "AI dropping disc..."
                : `${cur.turn === 1 ? "Red" : "Yellow"}'s turn`}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className="font-bold text-red-500">Red: {scores.p1}</span>
          <span className="font-bold text-amber-500">Yel: {scores.p2}</span>
        </div>
      </div>

      {/* Drop Preview Row */}
      <div className="grid w-full grid-cols-7 gap-2 px-3">
        {Array.from({ length: COLS }, (_, c) => (
          <div key={c} className="flex h-6 items-center justify-center">
            {!gameOver &&
            !(mode === "ai" && cur.turn === 2) &&
            hoverCol === c &&
            dropRow(cur.grid, c) !== -1 ? (
              <span
                className={`size-5 rounded-full shadow-sm ${
                  cur.turn === 1 ? "bg-red-500" : "bg-amber-400"
                }`}
              />
            ) : null}
          </div>
        ))}
      </div>

      {/* 7x6 Board */}
      <div className="w-full touch-none rounded-3xl bg-blue-600 p-3 shadow-lift">
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: COLS }, (_, c) => {
              const cell = cur.grid[r][c];
              const isWin = isWinCell(r, c);
              const isLast = cur.last?.[0] === r && cur.last?.[1] === c;

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onMouseEnter={() => setHoverCol(c)}
                  onClick={() => handleColClick(c)}
                  aria-label={`Drop in column ${c + 1}`}
                  className={`relative aspect-square w-full rounded-full transition-transform duration-200 cursor-pointer ${
                    cell === 0
                      ? "bg-blue-950/35 hover:bg-blue-950/20 dark:bg-slate-900/70"
                      : cell === 1
                        ? "bg-gradient-to-br from-red-400 to-red-600 shadow-inner"
                        : "bg-gradient-to-br from-yellow-300 to-amber-500 shadow-inner"
                  } ${isWin ? "scale-105 ring-4 ring-white shadow-lg" : isLast ? "ring-2 ring-white/75" : ""}`}
                />
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
}
