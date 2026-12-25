import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Undo2, Trophy, Bot, Users } from "lucide-react";
import { playGameSound } from "@/lib/games-audio";
import type { GamePlayProps } from "@/lib/games-data";

type Side = "b" | "r"; // Blue (human/P1) vs Red (AI/P2)
interface Piece {
  side: Side;
  king: boolean;
}
type Board = (Piece | null)[][];
interface Pos {
  r: number;
  c: number;
}
interface Move {
  from: Pos;
  to: Pos;
  capture?: Pos;
}
interface State {
  board: Board;
  turn: Side;
  mustJumpFrom: Pos | null;
  lastMove: { from: Pos; to: Pos } | null;
  scoreB: number;
  scoreR: number;
}

function createBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r][c] = { side: "r", king: false };
        else if (r > 4) board[r][c] = { side: "b", king: false };
      }
    }
  }
  return board;
}

function initialState(): State {
  return {
    board: createBoard(),
    turn: "b",
    mustJumpFrom: null,
    lastMove: null,
    scoreB: 0,
    scoreR: 0,
  };
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function cloneBoard(b: Board): Board {
  return b.map((row) => row.map((p) => (p ? { ...p } : null)));
}

function getPieceJumps(board: Board, r: number, c: number): Move[] {
  const p = board[r][c];
  if (!p) return [];
  const dirs = p.king
    ? [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]
    : p.side === "b"
      ? [
          [-1, -1],
          [-1, 1],
        ]
      : [
          [1, -1],
          [1, 1],
        ];
  const jumps: Move[] = [];
  for (const [dr, dc] of dirs) {
    const mr = r + dr;
    const mc = c + dc;
    const tr = r + dr * 2;
    const tc = c + dc * 2;
    if (inBounds(tr, tc) && board[mr][mc] && board[mr][mc]!.side !== p.side && !board[tr][tc]) {
      jumps.push({ from: { r, c }, to: { r: tr, c: tc }, capture: { r: mr, c: mc } });
    }
  }
  return jumps;
}

function getLegalMoves(state: State): Move[] {
  const { board, turn, mustJumpFrom } = state;
  if (mustJumpFrom) {
    return getPieceJumps(board, mustJumpFrom.r, mustJumpFrom.c);
  }
  const jumps: Move[] = [];
  const steps: Move[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.side !== turn) continue;
      jumps.push(...getPieceJumps(board, r, c));
      const dirs = p.king
        ? [
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ]
        : p.side === "b"
          ? [
              [-1, -1],
              [-1, 1],
            ]
          : [
              [1, -1],
              [1, 1],
            ];
      for (const [dr, dc] of dirs) {
        const tr = r + dr;
        const tc = c + dc;
        if (inBounds(tr, tc) && !board[tr][tc]) {
          steps.push({ from: { r, c }, to: { r: tr, c: tc } });
        }
      }
    }
  }
  return jumps.length > 0 ? jumps : steps;
}

function applyMove(state: State, move: Move): { next: State; promoted: boolean; chain: boolean } {
  const board = cloneBoard(state.board);
  const p = board[move.from.r][move.from.c]!;
  board[move.from.r][move.from.c] = null;
  let scoreB = state.scoreB;
  let scoreR = state.scoreR;

  if (move.capture) {
    board[move.capture.r][move.capture.c] = null;
    if (p.side === "b") scoreB += 1;
    else scoreR += 1;
  }

  let promoted = false;
  const king = p.king || (p.side === "b" && move.to.r === 0) || (p.side === "r" && move.to.r === 7);
  if (!p.king && king) promoted = true;
  board[move.to.r][move.to.c] = { side: p.side, king };

  // Check multi-jump continuation (only if not newly promoted or keep classic chain rule)
  const furtherJumps = move.capture && !promoted ? getPieceJumps(board, move.to.r, move.to.c) : [];
  const chain = furtherJumps.length > 0;

  return {
    promoted,
    chain,
    next: {
      board,
      turn: chain ? p.side : p.side === "b" ? "r" : "b",
      mustJumpFrom: chain ? move.to : null,
      lastMove: { from: move.from, to: move.to },
      scoreB,
      scoreR,
    },
  };
}

export function CheckersGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [mode, setMode] = useState<"ai" | "2p">("ai");
  const [history, setHistory] = useState<State[]>([initialState()]);
  const [selected, setSelected] = useState<Pos | null>(null);
  const [thinking, setThinking] = useState(false);
  const recordedRef = useRef(false);

  const state = history[history.length - 1];
  const legalMoves = useMemo(() => getLegalMoves(state), [state]);
  const counts = useMemo(() => {
    let b = 0;
    let r = 0;
    for (const row of state.board) {
      for (const p of row) {
        if (p?.side === "b") b++;
        else if (p?.side === "r") r++;
      }
    }
    return { b, r };
  }, [state.board]);

  const gameOver = counts.b === 0 || counts.r === 0 || legalMoves.length === 0;
  const winner: Side | null = gameOver
    ? counts.r === 0
      ? "b"
      : counts.b === 0
        ? "r"
        : state.turn === "b"
          ? "r"
          : "b"
    : null;

  useEffect(() => {
    if (gameOver && !recordedRef.current) {
      recordedRef.current = true;
      onRecordPlay();
      if (winner === "b" || mode === "2p") {
        onRecordWin();
        playGameSound("win", soundEnabled);
      } else {
        playGameSound("lose", soundEnabled);
      }
    }
  }, [gameOver, winner, mode, onRecordPlay, onRecordWin, soundEnabled]);

  const doMove = useCallback(
    (m: Move) => {
      const { next, promoted, chain } = applyMove(state, m);
      setHistory((prev) => [...prev, next]);
      setSelected(chain ? m.to : null);
      if (promoted) playGameSound("king", soundEnabled);
      else if (m.capture) playGameSound("capture", soundEnabled);
      else playGameSound("move", soundEnabled);
    },
    [state, soundEnabled],
  );

  // Smart AI for Red
  useEffect(() => {
    if (mode !== "ai" || state.turn !== "r" || gameOver) return;
    setThinking(true);
    const timer = window.setTimeout(() => {
      setThinking(false);
      if (legalMoves.length === 0) return;
      // Score each move heuristically
      const scored = legalMoves.map((m) => {
        const { next, promoted, chain } = applyMove(state, m);
        let s = (m.capture ? 25 : 0) + (promoted ? 18 : 0) + (chain ? 15 : 0);
        // Prefer advancing down & center control
        s += (m.to.r - m.from.r) * 2 + (3.5 - Math.abs(3.5 - m.to.c)) * 0.6;
        // Avoid walking into immediate capture
        const oppMoves = getLegalMoves(next);
        if (oppMoves.some((om) => om.capture)) s -= 18;
        s += Math.random() * 1.5;
        return { m, s };
      });
      scored.sort((a, b) => b.s - a.s);
      doMove(scored[0].m);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [mode, state, legalMoves, gameOver, doMove]);

  const activeSelected = state.mustJumpFrom ?? selected;
  const targetMoves = useMemo(
    () =>
      activeSelected
        ? legalMoves.filter((m) => m.from.r === activeSelected.r && m.from.c === activeSelected.c)
        : [],
    [legalMoves, activeSelected],
  );

  const forcedOrigins = useMemo(() => {
    if (!legalMoves.some((m) => m.capture)) return new Set<string>();
    return new Set(legalMoves.map((m) => `${m.from.r}-${m.from.c}`));
  }, [legalMoves]);

  const handleTap = (r: number, c: number) => {
    if (gameOver || thinking) return;
    if (mode === "ai" && state.turn === "r") return;

    const mv = targetMoves.find((m) => m.to.r === r && m.to.c === c);
    if (mv) {
      doMove(mv);
      return;
    }
    if (state.mustJumpFrom) return;
    const p = state.board[r][c];
    if (p && p.side === state.turn && legalMoves.some((m) => m.from.r === r && m.from.c === c)) {
      setSelected({ r, c });
      playGameSound("click", soundEnabled);
    } else {
      setSelected(null);
    }
  };

  const reset = () => {
    playGameSound("click", soundEnabled);
    setHistory([initialState()]);
    setSelected(null);
    setThinking(false);
    recordedRef.current = false;
  };

  const undo = () => {
    if (history.length <= 1 || thinking) return;
    playGameSound("click", soundEnabled);
    setSelected(null);
    recordedRef.current = false;
    setHistory((prev) => {
      const steps = mode === "ai" && prev.length >= 3 && state.turn === "b" ? 2 : 1;
      return prev.slice(0, Math.max(1, prev.length - steps));
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 select-none">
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
        <div className="flex items-center gap-1.5">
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

      {/* Status & Scores */}
      <div className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-semibold">
          {gameOver ? (
            <Trophy className="size-4 text-amber-500" />
          ) : (
            <span
              className={`size-3 rounded-full ${state.turn === "b" ? "bg-blue-600" : "bg-red-500"}`}
            />
          )}
          <span>
            {gameOver
              ? `${winner === "b" ? "Blue" : "Red"} wins!`
              : state.mustJumpFrom
                ? "Multi-jump! Keep capturing"
                : thinking
                  ? "Red AI moving..."
                  : `${state.turn === "b" ? "Blue" : "Red"}'s turn${forcedOrigins.size > 0 ? " · Jump required" : ""}`}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className="font-bold text-blue-600">Blue: {counts.b}</span>
          <span className="font-bold text-red-500">Red: {counts.r}</span>
        </div>
      </div>

      {/* 8x8 Board */}
      <div className="aspect-square w-full max-w-[460px] touch-none overflow-hidden rounded-2xl border-4 border-slate-200 dark:border-slate-700 shadow-lift">
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">
          {state.board.map((row, r) =>
            row.map((piece, c) => {
              const dark = (r + c) % 2 === 1;
              const isSelected = activeSelected?.r === r && activeSelected?.c === c;
              const isTarget = targetMoves.some((m) => m.to.r === r && m.to.c === c);
              const isForced = forcedOrigins.has(`${r}-${c}`) && !isSelected;

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleTap(r, c)}
                  aria-label={`Row ${r + 1} Column ${c + 1}`}
                  className={`relative flex items-center justify-center transition-colors cursor-pointer ${
                    dark
                      ? isSelected
                        ? "bg-amber-600"
                        : "bg-slate-800 dark:bg-slate-900"
                      : "bg-slate-100 dark:bg-slate-700"
                  }`}
                >
                  {isTarget ? (
                    <span className="absolute size-4 rounded-full bg-amber-400 shadow-md ring-4 ring-amber-400/30" />
                  ) : null}

                  {piece ? (
                    <span
                      className={`relative flex size-[76%] items-center justify-center rounded-full border-4 shadow-md transition-transform duration-150 ${
                        piece.side === "b"
                          ? "border-blue-300 bg-gradient-to-br from-blue-500 to-blue-700"
                          : "border-red-300 bg-gradient-to-br from-red-400 to-red-600"
                      } ${isSelected ? "scale-110 ring-2 ring-amber-300" : ""} ${
                        isForced ? "ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-800" : ""
                      }`}
                    >
                      {piece.king ? (
                        <span className="text-sm leading-none text-amber-300 sm:text-base">♛</span>
                      ) : (
                        <span className="size-1/2 rounded-full border border-white/30" />
                      )}
                    </span>
                  ) : null}
                </button>
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
}
