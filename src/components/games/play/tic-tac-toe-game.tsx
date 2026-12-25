import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy, Bot, Users } from "lucide-react";
import { playGameSound } from "@/lib/games-audio";
import type { GamePlayProps } from "@/lib/games-data";

type Cell = "X" | "O" | null;
type Difficulty = "easy" | "smart" | "unbeatable";

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function findWinner(board: Cell[]): { winner: "X" | "O"; line: number[] } | null {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a]!, line };
    }
  }
  return null;
}

function minimax(board: Cell[], depth: number, maximizing: boolean): number {
  const res = findWinner(board);
  if (res?.winner === "O") return 10 - depth;
  if (res?.winner === "X") return depth - 10;
  if (board.every(Boolean)) return 0;

  if (maximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (!board[i]) {
        board[i] = "O";
        best = Math.max(best, minimax(board, depth + 1, false));
        board[i] = null;
      }
    }
    return best;
  }
  let best = Infinity;
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      board[i] = "X";
      best = Math.min(best, minimax(board, depth + 1, true));
      board[i] = null;
    }
  }
  return best;
}

function pickAiIndex(board: Cell[], diff: Difficulty): number {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  if (empty.length === 0) return -1;

  if (diff === "easy" || (diff === "smart" && Math.random() < 0.35)) {
    return empty[Math.floor(Math.random() * empty.length)];
  }
  let bestScore = -Infinity;
  let bestIdx = empty[0];
  for (const i of empty) {
    const copy = [...board];
    copy[i] = "O";
    const s = minimax(copy, 0, false);
    if (s > bestScore) {
      bestScore = s;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function TicTacToeGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [mode, setMode] = useState<"ai" | "2p">("ai");
  const [difficulty, setDifficulty] = useState<Difficulty>("unbeatable");
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [scores, setScores] = useState({ x: 0, o: 0, draw: 0 });
  const recordedRef = useRef(false);

  const winInfo = findWinner(board);
  const isDraw = !winInfo && board.every(Boolean);
  const gameOver = Boolean(winInfo) || isDraw;

  useEffect(() => {
    if (gameOver && !recordedRef.current) {
      recordedRef.current = true;
      onRecordPlay();
      if (winInfo?.winner === "X") {
        setScores((s) => ({ ...s, x: s.x + 1 }));
        onRecordWin();
        playGameSound("win", soundEnabled);
      } else if (winInfo?.winner === "O") {
        setScores((s) => ({ ...s, o: s.o + 1 }));
        if (mode === "2p") onRecordWin();
        playGameSound(mode === "ai" ? "lose" : "win", soundEnabled);
      } else {
        setScores((s) => ({ ...s, draw: s.draw + 1 }));
        playGameSound("draw", soundEnabled);
      }
    }
  }, [gameOver, winInfo, mode, onRecordPlay, onRecordWin, soundEnabled]);

  // AI move
  useEffect(() => {
    if (mode !== "ai" || turn !== "O" || gameOver) return;
    const t = window.setTimeout(() => {
      const idx = pickAiIndex(board, difficulty);
      if (idx !== -1) {
        setBoard((prev) => prev.map((c, i) => (i === idx ? "O" : c)));
        setTurn("X");
        playGameSound("move", soundEnabled);
      }
    }, 340);
    return () => window.clearTimeout(t);
  }, [mode, turn, gameOver, board, difficulty, soundEnabled]);

  const handleCell = useCallback(
    (idx: number) => {
      if (board[idx] || gameOver) return;
      if (mode === "ai" && turn === "O") return;
      setBoard((prev) => prev.map((c, i) => (i === idx ? turn : c)));
      setTurn((t) => (t === "X" ? "O" : "X"));
      playGameSound("move", soundEnabled);
    },
    [board, gameOver, mode, turn, soundEnabled],
  );

  const reset = () => {
    playGameSound("click", soundEnabled);
    setBoard(Array(9).fill(null));
    setTurn("X");
    recordedRef.current = false;
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 select-none">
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

        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold cursor-pointer"
        >
          <RotateCcw className="size-3.5" /> Reset
        </button>
      </div>

      {mode === "ai" ? (
        <div className="inline-flex w-full justify-center rounded-xl bg-muted p-1">
          {(["easy", "smart", "unbeatable"] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDifficulty(d);
                reset();
              }}
              className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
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

      {/* Score Strip */}
      <div className="grid w-full grid-cols-3 gap-2 text-center font-mono tabular-nums">
        <div className="rounded-xl border border-border bg-card py-2">
          <div className="text-[11px] font-sans font-semibold text-blue-600">X (You)</div>
          <div className="text-xl font-bold">{scores.x}</div>
        </div>
        <div className="rounded-xl border border-border bg-card py-2">
          <div className="text-[11px] font-sans font-semibold text-muted-foreground">Draws</div>
          <div className="text-xl font-bold">{scores.draw}</div>
        </div>
        <div className="rounded-xl border border-border bg-card py-2">
          <div className="text-[11px] font-sans font-semibold text-amber-500">
            O ({mode === "ai" ? "AI" : "P2"})
          </div>
          <div className="text-xl font-bold">{scores.o}</div>
        </div>
      </div>

      {/* Status */}
      <div className="flex items-center gap-2 text-sm font-bold text-foreground">
        {gameOver ? <Trophy className="size-4 text-amber-500" /> : null}
        <span>
          {winInfo ? `${winInfo.winner} wins!` : isDraw ? "Draw — well played!" : `${turn}'s turn`}
        </span>
      </div>

      {/* 3x3 Grid */}
      <div className="grid aspect-square w-full touch-none grid-cols-3 grid-rows-3 gap-3 rounded-3xl bg-muted/70 p-3 shadow-soft">
        {board.map((cell, i) => {
          const isWin = winInfo?.line.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleCell(i)}
              aria-label={`Cell ${i + 1}`}
              className={`flex items-center justify-center rounded-2xl border text-5xl font-extrabold transition-all duration-150 cursor-pointer ${
                isWin
                  ? "border-amber-400 bg-amber-100 dark:bg-amber-900/40 scale-105 shadow-md"
                  : "border-border bg-card hover:border-primary/40 hover:bg-primary-soft/30"
              }`}
            >
              {cell === "X" ? (
                <span className="text-primary">X</span>
              ) : cell === "O" ? (
                <span className="text-amber-500">O</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
