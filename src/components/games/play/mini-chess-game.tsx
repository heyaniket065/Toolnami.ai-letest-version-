import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Undo2, Trophy, Bot, Users } from "lucide-react";
import { playGameSound } from "@/lib/games-audio";
import type { GamePlayProps } from "@/lib/games-data";

type Color = "w" | "b";
type PieceType = "p" | "n" | "b" | "r" | "q" | "k";
type Piece = { color: Color; type: PieceType };
type Board = (Piece | null)[][];
type Castling = { wk: boolean; wq: boolean; bk: boolean; bq: boolean };

interface Pos {
  r: number;
  c: number;
}

interface Move {
  from: Pos;
  to: Pos;
  capture?: Piece | null;
  promotion?: PieceType;
  enPassant?: boolean;
  castling?: "wk" | "wq" | "bk" | "bq";
}

interface GameState {
  board: Board;
  turn: Color;
  castling: Castling;
  enPassant: Pos | null;
  lastMove: { from: Pos; to: Pos } | null;
  capturedW: PieceType[];
  capturedB: PieceType[];
}

type Mode = "ai" | "2p";
type Difficulty = "easy" | "medium" | "smart";

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const UNICODE_WHITE: Record<PieceType, string> = {
  k: "♔",
  q: "♕",
  r: "♖",
  b: "♗",
  n: "♘",
  p: "♙",
};

const UNICODE_BLACK: Record<PieceType, string> = {
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

function createInitialBoard(): Board {
  const back: PieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    board[0][c] = { color: "b", type: back[c] };
    board[1][c] = { color: "b", type: "p" };
    board[6][c] = { color: "w", type: "p" };
    board[7][c] = { color: "w", type: back[c] };
  }
  return board;
}

function initialState(): GameState {
  return {
    board: createInitialBoard(),
    turn: "w",
    castling: { wk: true, wq: true, bk: true, bq: true },
    enPassant: null,
    lastMove: null,
    capturedW: [],
    capturedB: [],
  };
}

function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((p) => (p ? { ...p } : null)));
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function findKing(board: Board, color: Color): Pos | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === "k") return { r, c };
    }
  }
  return null;
}

function isSquareAttacked(board: Board, r: number, c: number, byColor: Color): boolean {
  // Pawn attacks
  const pDir = byColor === "w" ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = r + pDir;
    const pc = c + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === "p") return true;
    }
  }
  // Knight attacks
  const knightD = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  for (const [dr, dc] of knightD) {
    const nr = r + dr;
    const nc = c + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === "n") return true;
    }
  }
  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = r + dr;
      const kc = c + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === "k") return true;
      }
    }
  }
  // Orthogonal (rook/queen)
  const ortho = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of ortho) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === "r" || p.type === "q")) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  // Diagonal (bishop/queen)
  const diag = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [dr, dc] of diag) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === "b" || p.type === "q")) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  return false;
}

function isInCheck(board: Board, color: Color): boolean {
  const k = findKing(board, color);
  if (!k) return false;
  return isSquareAttacked(board, k.r, k.c, color === "w" ? "b" : "w");
}

function applyMove(state: GameState, move: Move, promoOverride?: PieceType): GameState {
  const board = cloneBoard(state.board);
  const piece = board[move.from.r][move.from.c];
  if (!piece) return state;

  const castling = { ...state.castling };
  let enPassant: Pos | null = null;
  const capturedW = [...state.capturedW];
  const capturedB = [...state.capturedB];

  // Clear source
  board[move.from.r][move.from.c] = null;

  // Handle capture
  let capturedPiece: Piece | null = board[move.to.r][move.to.c];
  if (move.enPassant) {
    const capR = move.from.r;
    capturedPiece = board[capR][move.to.c];
    board[capR][move.to.c] = null;
  }
  if (capturedPiece) {
    if (capturedPiece.color === "w") capturedW.push(capturedPiece.type);
    else capturedB.push(capturedPiece.type);
  }

  // Handle promotion
  const nextType = promoOverride ?? move.promotion ?? piece.type;
  board[move.to.r][move.to.c] = { color: piece.color, type: nextType };

  // Castling rook shift
  if (move.castling === "wk") {
    board[7][5] = board[7][7];
    board[7][7] = null;
  } else if (move.castling === "wq") {
    board[7][3] = board[7][0];
    board[7][0] = null;
  } else if (move.castling === "bk") {
    board[0][5] = board[0][7];
    board[0][7] = null;
  } else if (move.castling === "bq") {
    board[0][3] = board[0][0];
    board[0][0] = null;
  }

  // Update castling rights
  if (piece.type === "k") {
    if (piece.color === "w") {
      castling.wk = false;
      castling.wq = false;
    } else {
      castling.bk = false;
      castling.bq = false;
    }
  }
  if (move.from.r === 7 && move.from.c === 7) castling.wk = false;
  if (move.from.r === 7 && move.from.c === 0) castling.wq = false;
  if (move.from.r === 0 && move.from.c === 7) castling.bk = false;
  if (move.from.r === 0 && move.from.c === 0) castling.bq = false;
  if (move.to.r === 7 && move.to.c === 7) castling.wk = false;
  if (move.to.r === 7 && move.to.c === 0) castling.wq = false;
  if (move.to.r === 0 && move.to.c === 7) castling.bk = false;
  if (move.to.r === 0 && move.to.c === 0) castling.bq = false;

  // Set enPassant target
  if (piece.type === "p" && Math.abs(move.to.r - move.from.r) === 2) {
    enPassant = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
  }

  return {
    board,
    turn: state.turn === "w" ? "b" : "w",
    castling,
    enPassant,
    lastMove: { from: move.from, to: move.to },
    capturedW,
    capturedB,
  };
}

function getPseudoMoves(state: GameState, color: Color): Move[] {
  const { board, castling, enPassant } = state;
  const moves: Move[] = [];
  const opp: Color = color === "w" ? "b" : "w";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== color) continue;

      if (p.type === "p") {
        const dir = color === "w" ? -1 : 1;
        const startR = color === "w" ? 6 : 1;
        const promoR = color === "w" ? 0 : 7;

        const r1 = r + dir;
        if (inBounds(r1, c) && !board[r1][c]) {
          moves.push({
            from: { r, c },
            to: { r: r1, c },
            promotion: r1 === promoR ? "q" : undefined,
          });
          const r2 = r + dir * 2;
          if (r === startR && inBounds(r2, c) && !board[r2][c]) {
            moves.push({ from: { r, c }, to: { r: r2, c } });
          }
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(r1, nc)) continue;
          const target = board[r1][nc];
          if (target && target.color === opp) {
            moves.push({
              from: { r, c },
              to: { r: r1, c: nc },
              capture: target,
              promotion: r1 === promoR ? "q" : undefined,
            });
          } else if (enPassant && enPassant.r === r1 && enPassant.c === nc) {
            moves.push({
              from: { r, c },
              to: { r: r1, c: nc },
              enPassant: true,
              capture: board[r][nc],
            });
          }
        }
      } else if (p.type === "n") {
        const deltas = [
          [-2, -1],
          [-2, 1],
          [-1, -2],
          [-1, 2],
          [1, -2],
          [1, 2],
          [2, -1],
          [2, 1],
        ];
        for (const [dr, dc] of deltas) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const t = board[nr][nc];
          if (!t || t.color === opp)
            moves.push({ from: { r, c }, to: { r: nr, c: nc }, capture: t });
        }
      } else if (p.type === "b" || p.type === "r" || p.type === "q") {
        const dirs: [number, number][] = [];
        if (p.type === "b" || p.type === "q") {
          dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
        }
        if (p.type === "r" || p.type === "q") {
          dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
        }
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
            const t = board[nr][nc];
            if (!t) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc } });
            } else {
              if (t.color === opp) moves.push({ from: { r, c }, to: { r: nr, c: nc }, capture: t });
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      } else if (p.type === "k") {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const t = board[nr][nc];
            if (!t || t.color === opp)
              moves.push({ from: { r, c }, to: { r: nr, c: nc }, capture: t });
          }
        }
        // Castling
        if (!isInCheck(board, color)) {
          if (color === "w" && r === 7 && c === 4) {
            if (
              castling.wk &&
              !board[7][5] &&
              !board[7][6] &&
              !isSquareAttacked(board, 7, 5, "b") &&
              !isSquareAttacked(board, 7, 6, "b")
            ) {
              moves.push({ from: { r: 7, c: 4 }, to: { r: 7, c: 6 }, castling: "wk" });
            }
            if (
              castling.wq &&
              !board[7][1] &&
              !board[7][2] &&
              !board[7][3] &&
              !isSquareAttacked(board, 7, 3, "b") &&
              !isSquareAttacked(board, 7, 2, "b")
            ) {
              moves.push({ from: { r: 7, c: 4 }, to: { r: 7, c: 2 }, castling: "wq" });
            }
          } else if (color === "b" && r === 0 && c === 4) {
            if (
              castling.bk &&
              !board[0][5] &&
              !board[0][6] &&
              !isSquareAttacked(board, 0, 5, "w") &&
              !isSquareAttacked(board, 0, 6, "w")
            ) {
              moves.push({ from: { r: 0, c: 4 }, to: { r: 0, c: 6 }, castling: "bk" });
            }
            if (
              castling.bq &&
              !board[0][1] &&
              !board[0][2] &&
              !board[0][3] &&
              !isSquareAttacked(board, 0, 3, "w") &&
              !isSquareAttacked(board, 0, 2, "w")
            ) {
              moves.push({ from: { r: 0, c: 4 }, to: { r: 0, c: 2 }, castling: "bq" });
            }
          }
        }
      }
    }
  }

  return moves;
}

function getLegalMoves(state: GameState, color: Color): Move[] {
  return getPseudoMoves(state, color).filter((m) => {
    const next = applyMove(state, m);
    return !isInCheck(next.board, color);
  });
}

function evaluateBoard(board: Board): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      let val = PIECE_VALUES[p.type];
      if (p.type === "p") {
        val += p.color === "w" ? PAWN_PST[r][c] : PAWN_PST[7 - r][c];
      } else if (p.type === "n") {
        val += p.color === "w" ? KNIGHT_PST[r][c] : KNIGHT_PST[7 - r][c];
      }
      score += p.color === "w" ? val : -val;
    }
  }
  return score;
}

function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
): number {
  const color: Color = maximizing ? "w" : "b";
  const moves = getLegalMoves(state, color);
  if (moves.length === 0) {
    if (isInCheck(state.board, color)) return maximizing ? -99999 - depth : 99999 + depth;
    return 0;
  }
  if (depth === 0) return evaluateBoard(state.board);

  // Order captures first for better alpha-beta pruning
  moves.sort(
    (a, b) =>
      (b.capture ? PIECE_VALUES[b.capture.type] : 0) -
      (a.capture ? PIECE_VALUES[a.capture.type] : 0),
  );

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const val = minimax(applyMove(state, m), depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    const val = minimax(applyMove(state, m), depth - 1, alpha, beta, true);
    if (val < best) best = val;
    if (val < beta) beta = val;
    if (beta <= alpha) break;
  }
  return best;
}

function pickAiMove(state: GameState, difficulty: Difficulty): Move | null {
  const moves = getLegalMoves(state, "b");
  if (moves.length === 0) return null;

  if (difficulty === "easy") {
    return moves[Math.floor(Math.random() * moves.length)];
  }
  if (difficulty === "medium") {
    const captures = moves.filter((m) => m.capture);
    if (captures.length > 0) {
      captures.sort((a, b) => PIECE_VALUES[b.capture!.type] - PIECE_VALUES[a.capture!.type]);
      return captures[0];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // Smart: minimax depth 2 with capture ordering
  let bestScore = Infinity;
  let bestMoves: Move[] = [];
  for (const m of moves) {
    const score = minimax(applyMove(state, m), 1, -Infinity, Infinity, true);
    if (score < bestScore - 2) {
      bestScore = score;
      bestMoves = [m];
    } else if (Math.abs(score - bestScore) <= 2) {
      bestMoves.push(m);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
}

export function MiniChessGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [mode, setMode] = useState<Mode>("ai");
  const [difficulty, setDifficulty] = useState<Difficulty>("smart");
  const [history, setHistory] = useState<GameState[]>([initialState()]);
  const [selected, setSelected] = useState<Pos | null>(null);
  const [pendingPromo, setPendingPromo] = useState<Move | null>(null);
  const [thinking, setThinking] = useState(false);
  const recordedRef = useRef(false);

  const state = history[history.length - 1];
  const legalMoves = useMemo(() => getLegalMoves(state, state.turn), [state]);
  const inCheck = useMemo(() => isInCheck(state.board, state.turn), [state]);
  const kingPos = useMemo(() => findKing(state.board, state.turn), [state]);

  const gameOver = legalMoves.length === 0;
  const winner: Color | "draw" | null = gameOver
    ? inCheck
      ? state.turn === "w"
        ? "b"
        : "w"
      : "draw"
    : null;

  const selectedMoves = useMemo(
    () =>
      selected ? legalMoves.filter((m) => m.from.r === selected.r && m.from.c === selected.c) : [],
    [legalMoves, selected],
  );

  // Record game win/play once
  useEffect(() => {
    if (gameOver && !recordedRef.current) {
      recordedRef.current = true;
      onRecordPlay();
      if (winner === "w") {
        onRecordWin();
        playGameSound("win", soundEnabled);
      } else if (winner === "b") {
        playGameSound(mode === "ai" ? "lose" : "win", soundEnabled);
        if (mode === "2p") onRecordWin();
      } else {
        playGameSound("draw", soundEnabled);
      }
    }
  }, [gameOver, winner, mode, onRecordPlay, onRecordWin, soundEnabled]);

  const executeMove = useCallback(
    (move: Move, promoType?: PieceType) => {
      const next = applyMove(state, move, promoType);
      setHistory((prev) => [...prev, next]);
      setSelected(null);
      setPendingPromo(null);
      if (isInCheck(next.board, next.turn)) {
        playGameSound("check", soundEnabled);
      } else if (move.capture) {
        playGameSound("capture", soundEnabled);
      } else {
        playGameSound("move", soundEnabled);
      }
    },
    [state, soundEnabled],
  );

  // AI turn trigger
  useEffect(() => {
    if (mode !== "ai" || state.turn !== "b" || gameOver || pendingPromo) return;
    setThinking(true);
    const timer = window.setTimeout(() => {
      const aiMove = pickAiMove(state, difficulty);
      setThinking(false);
      if (aiMove) {
        const next = applyMove(state, aiMove, aiMove.promotion ? "q" : undefined);
        setHistory((prev) => [...prev, next]);
        if (isInCheck(next.board, next.turn)) {
          playGameSound("check", soundEnabled);
        } else if (aiMove.capture) {
          playGameSound("capture", soundEnabled);
        } else {
          playGameSound("move", soundEnabled);
        }
      }
    }, 420);
    return () => window.clearTimeout(timer);
  }, [mode, state, gameOver, pendingPromo, difficulty, soundEnabled]);

  const handleSquareClick = (r: number, c: number) => {
    if (gameOver || thinking || pendingPromo) return;
    if (mode === "ai" && state.turn === "b") return;

    const matchingMove = selectedMoves.find((m) => m.to.r === r && m.to.c === c);
    if (matchingMove) {
      if (matchingMove.promotion) {
        setPendingPromo(matchingMove);
        playGameSound("click", soundEnabled);
      } else {
        executeMove(matchingMove);
      }
      return;
    }

    const piece = state.board[r][c];
    if (piece && piece.color === state.turn) {
      setSelected({ r, c });
      playGameSound("click", soundEnabled);
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (history.length <= 1 || thinking) return;
    playGameSound("click", soundEnabled);
    setSelected(null);
    setPendingPromo(null);
    recordedRef.current = false;
    setHistory((prev) => {
      const steps = mode === "ai" && prev.length >= 3 && state.turn === "w" ? 2 : 1;
      return prev.slice(0, Math.max(1, prev.length - steps));
    });
  };

  const handleReset = () => {
    playGameSound("click", soundEnabled);
    setHistory([initialState()]);
    setSelected(null);
    setPendingPromo(null);
    setThinking(false);
    recordedRef.current = false;
  };

  const materialW = state.capturedB.reduce((s, t) => s + Math.floor(PIECE_VALUES[t] / 100), 0);
  const materialB = state.capturedW.reduce((s, t) => s + Math.floor(PIECE_VALUES[t] / 100), 0);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 select-none">
      {/* Mode & Controls Row */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode("ai");
              handleReset();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === "ai"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bot className="size-3.5" /> vs AI
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("2p");
              handleReset();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === "2p"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="size-3.5" /> 2 Players
          </button>
        </div>

        {mode === "ai" ? (
          <div className="inline-flex rounded-xl bg-muted p-1">
            {(["easy", "medium", "smart"] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  difficulty === d
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length <= 1 || thinking}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="size-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted cursor-pointer"
          >
            <RotateCcw className="size-3.5" /> New
          </button>
        </div>
      </div>

      {/* Turn & Status Bar */}
      <div className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          {gameOver ? (
            <Trophy className="size-4 text-amber-500" />
          ) : (
            <span
              className={`size-3 rounded-full border ${
                state.turn === "w" ? "border-slate-400 bg-white" : "border-slate-600 bg-slate-900"
              }`}
            />
          )}
          <span>
            {gameOver
              ? winner === "draw"
                ? "Stalemate — Draw!"
                : `Checkmate! ${winner === "w" ? "White" : "Black"} wins`
              : thinking
                ? "AI is thinking..."
                : `${state.turn === "w" ? "White" : "Black"}'s turn${inCheck ? " · Check!" : ""}`}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground tabular-nums">
          <span>Moves: {history.length - 1}</span>
          {materialW !== materialB ? (
            <span className="font-bold text-primary">
              {materialW > materialB
                ? `W +${materialW - materialB}`
                : `B +${materialB - materialW}`}
            </span>
          ) : null}
        </div>
      </div>

      {/* Captured by Black (white pieces lost) */}
      <div className="flex min-h-6 w-full items-center justify-between px-1 text-base leading-none text-muted-foreground">
        <div className="flex flex-wrap gap-0.5">
          {state.capturedW.map((t, i) => (
            <span key={i}>{UNICODE_WHITE[t]}</span>
          ))}
        </div>
        <span className="text-[11px] font-medium text-muted-foreground">
          {mode === "ai" ? "Black (AI)" : "Black"}
        </span>
      </div>

      {/* 8x8 Chess Board */}
      <div className="relative aspect-square w-full max-w-[460px] touch-none overflow-hidden rounded-2xl border-4 border-slate-200 dark:border-slate-700 shadow-lift">
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">
          {state.board.map((row, r) =>
            row.map((piece, c) => {
              const isLight = (r + c) % 2 === 0;
              const isSelected = selected?.r === r && selected?.c === c;
              const moveTarget = selectedMoves.find((m) => m.to.r === r && m.to.c === c);
              const isLast =
                state.lastMove &&
                ((state.lastMove.from.r === r && state.lastMove.from.c === c) ||
                  (state.lastMove.to.r === r && state.lastMove.to.c === c));
              const isCheckedKing = inCheck && kingPos?.r === r && kingPos?.c === c;

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleSquareClick(r, c)}
                  aria-label={`Square ${String.fromCharCode(97 + c)}${8 - r}`}
                  className={`relative flex items-center justify-center transition-colors focus:outline-none cursor-pointer ${
                    isCheckedKing
                      ? "bg-rose-500/80"
                      : isSelected
                        ? "bg-amber-300 dark:bg-amber-500/70"
                        : isLast
                          ? isLight
                            ? "bg-amber-100 dark:bg-amber-900/45"
                            : "bg-sky-300 dark:bg-sky-700/70"
                          : isLight
                            ? "bg-slate-100 dark:bg-slate-700/80"
                            : "bg-blue-600/80 dark:bg-slate-900"
                  }`}
                >
                  {/* Rank/file hints */}
                  {c === 0 ? (
                    <span
                      className={`pointer-events-none absolute top-0.5 left-1 text-[9px] font-bold ${
                        isLight ? "text-slate-500 dark:text-slate-300" : "text-white/70"
                      }`}
                    >
                      {8 - r}
                    </span>
                  ) : null}
                  {r === 7 ? (
                    <span
                      className={`pointer-events-none absolute right-1 bottom-0.5 text-[9px] font-bold ${
                        isLight ? "text-slate-500 dark:text-slate-300" : "text-white/70"
                      }`}
                    >
                      {String.fromCharCode(97 + c)}
                    </span>
                  ) : null}

                  {/* Legal move indicator */}
                  {moveTarget ? (
                    moveTarget.capture ? (
                      <span className="pointer-events-none absolute inset-1 rounded-full border-4 border-amber-400/90" />
                    ) : (
                      <span className="pointer-events-none size-3.5 rounded-full bg-amber-400/90 shadow-sm sm:size-4" />
                    )
                  ) : null}

                  {/* Piece glyph */}
                  {piece ? (
                    <span
                      className={`relative z-10 text-[clamp(1.65rem,7vw,2.7rem)] leading-none transition-transform duration-150 ${
                        piece.color === "w"
                          ? "text-white drop-shadow-[0_2px_2px_rgba(15,23,42,0.85)]"
                          : "text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]"
                      } ${isSelected ? "scale-110" : ""}`}
                    >
                      {UNICODE_BLACK[piece.type]}
                    </span>
                  ) : null}
                </button>
              );
            }),
          )}
        </div>

        {/* Pawn Promotion Picker */}
        {pendingPromo ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs">
            <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-2xl">
              <p className="mb-3 text-sm font-bold text-foreground">Promote pawn to:</p>
              <div className="flex gap-2">
                {(["q", "r", "b", "n"] as PieceType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => executeMove(pendingPromo, t)}
                    className="flex size-13 items-center justify-center rounded-xl border border-border bg-muted text-3xl transition-colors hover:border-primary hover:bg-primary-soft cursor-pointer"
                  >
                    {state.turn === "w" ? UNICODE_WHITE[t] : UNICODE_BLACK[t]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Captured by White (black pieces lost) */}
      <div className="flex min-h-6 w-full items-center justify-between px-1 text-base leading-none text-slate-700 dark:text-slate-200">
        <div className="flex flex-wrap gap-0.5">
          {state.capturedB.map((t, i) => (
            <span key={i}>{UNICODE_BLACK[t]}</span>
          ))}
        </div>
        <span className="text-[11px] font-medium text-muted-foreground">White (You)</span>
      </div>
    </div>
  );
}
