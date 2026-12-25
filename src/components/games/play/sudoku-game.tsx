import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eraser, Lightbulb, Pencil, RotateCcw, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Difficulty = "easy" | "medium" | "hard";

const BLANKS: Record<Difficulty, number> = {
  easy: 34,
  medium: 45,
  hard: 53,
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Generates a valid randomized 9x9 Sudoku solution via algebraic band/stack permutations + digit relabeling
function generateSolution(): number[][] {
  const base = (r: number, c: number) => (r * 3 + Math.floor(r / 3) + c) % 9;
  const rBase = [0, 1, 2];
  const rows = shuffle(rBase).flatMap((g) => shuffle(rBase).map((r) => g * 3 + r));
  const cols = shuffle(rBase).flatMap((g) => shuffle(rBase).map((c) => g * 3 + c));
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  return rows.map((r) => cols.map((c) => nums[base(r, c)]));
}

function createPuzzle(diff: Difficulty): {
  solution: number[][];
  initial: number[][];
  board: number[][];
} {
  const solution = generateSolution();
  const initial = solution.map((row) => [...row]);
  const coords = shuffle(Array.from({ length: 81 }, (_, i) => [Math.floor(i / 9), i % 9] as const));
  const removeCount = BLANKS[diff];
  for (let i = 0; i < removeCount; i++) {
    const [r, c] = coords[i];
    initial[r][c] = 0;
  }
  return { solution, initial, board: initial.map((row) => [...row]) };
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SudokuGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [puzzle, setPuzzle] = useState(() => createPuzzle("easy"));
  const [notes, setNotes] = useState<Set<number>[][]>(() =>
    Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set<number>())),
  );
  const [selected, setSelected] = useState<[number, number] | null>([4, 4]);
  const [noteMode, setNoteMode] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState(false);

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
    if (won) return;
    const id = window.setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [won]);

  const startNewGame = useCallback((diff: Difficulty) => {
    setDifficulty(diff);
    setPuzzle(createPuzzle(diff));
    setNotes(Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set<number>())));
    setSelected(null);
    setNoteMode(false);
    setHintsUsed(0);
    setElapsed(0);
    setWon(false);
    playGameSound("click", soundRef.current);
  }, []);

  const conflicts = useMemo(() => {
    const bad = new Set<string>();
    const b = puzzle.board;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const v = b[r][c];
        if (v === 0) continue;
        // Direct mismatch check against valid solution makes learning clear
        if (v !== puzzle.solution[r][c]) {
          bad.add(`${r},${c}`);
        }
        // Duplicate check in row / col / box
        for (let k = 0; k < 9; k++) {
          if (k !== c && b[r][k] === v) bad.add(`${r},${c}`);
          if (k !== r && b[k][c] === v) bad.add(`${r},${c}`);
        }
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let rr = br; rr < br + 3; rr++) {
          for (let cc = bc; cc < bc + 3; cc++) {
            if ((rr !== r || cc !== c) && b[rr][cc] === v) bad.add(`${r},${c}`);
          }
        }
      }
    }
    return bad;
  }, [puzzle]);

  const inputDigit = useCallback(
    (num: number) => {
      if (won || !selected) return;
      const [r, c] = selected;
      if (puzzle.initial[r][c] !== 0) return;

      if (noteMode && num !== 0) {
        setNotes((prev) =>
          prev.map((row, ri) =>
            row.map((cell, ci) => {
              if (ri !== r || ci !== c) return cell;
              const next = new Set(cell);
              if (next.has(num)) next.delete(num);
              else next.add(num);
              return next;
            }),
          ),
        );
        playGameSound("click", soundRef.current);
        return;
      }

      setPuzzle((prev) => {
        const nextBoard = prev.board.map((row, ri) =>
          row.map((val, ci) => (ri === r && ci === c ? num : val)),
        );
        const isComplete = nextBoard.every((row, ri) =>
          row.every((val, ci) => val === prev.solution[ri][ci]),
        );
        if (isComplete) {
          setWon(true);
          playGameSound("win", soundRef.current);
          playRef.current();
          winRef.current();
        } else if (num === 0) {
          playGameSound("slide", soundRef.current);
        } else if (num !== prev.solution[r][c]) {
          playGameSound("error", soundRef.current);
        } else {
          playGameSound("move", soundRef.current);
        }
        return { ...prev, board: nextBoard };
      });

      if (num !== 0) {
        setNotes((prev) =>
          prev.map((row, ri) =>
            row.map((cell, ci) => {
              if (ri === r && ci === c) return new Set<number>();
              // Auto-clear note from peers if correctly placed
              const sameBox =
                Math.floor(ri / 3) === Math.floor(r / 3) &&
                Math.floor(ci / 3) === Math.floor(c / 3);
              if (
                (ri === r || ci === c || sameBox) &&
                num === puzzle.solution[r][c] &&
                cell.has(num)
              ) {
                const next = new Set(cell);
                next.delete(num);
                return next;
              }
              return cell;
            }),
          ),
        );
      }
    },
    [won, selected, puzzle.initial, puzzle.solution, noteMode],
  );

  const giveHint = useCallback(() => {
    if (won) return;
    let target: [number, number] | null = null;
    if (
      selected &&
      puzzle.board[selected[0]][selected[1]] !== puzzle.solution[selected[0]][selected[1]]
    ) {
      target = selected;
    } else {
      for (let r = 0; r < 9 && !target; r++) {
        for (let c = 0; c < 9; c++) {
          if (puzzle.board[r][c] !== puzzle.solution[r][c]) {
            target = [r, c];
            break;
          }
        }
      }
    }
    if (!target) return;
    const [r, c] = target;
    setSelected([r, c]);
    setHintsUsed((h) => h + 1);
    const val = puzzle.solution[r][c];
    setPuzzle((prev) => {
      const nextBoard = prev.board.map((row, ri) =>
        row.map((cell, ci) => (ri === r && ci === c ? val : cell)),
      );
      if (nextBoard.every((row, ri) => row.every((cell, ci) => cell === prev.solution[ri][ci]))) {
        setWon(true);
        playGameSound("win", soundRef.current);
        playRef.current();
        winRef.current();
      } else {
        playGameSound("merge", soundRef.current);
      }
      return { ...prev, board: nextBoard };
    });
  }, [won, selected, puzzle]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (won) return;
      if (e.key >= "1" && e.key <= "9") {
        inputDigit(Number(e.key));
      } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        inputDigit(0);
      } else if (e.key.toLowerCase() === "n") {
        setNoteMode((m) => !m);
      } else if (selected) {
        const [r, c] = selected;
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setSelected([Math.max(0, r - 1), c]);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setSelected([Math.min(8, r + 1), c]);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setSelected([r, Math.max(0, c - 1)]);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          setSelected([r, Math.min(8, c + 1)]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [won, selected, inputDigit]);

  const selVal = selected ? puzzle.board[selected[0]][selected[1]] : 0;

  return (
    <div className="flex w-full max-w-[460px] flex-col items-center gap-3">
      {/* Top Controls */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2 shadow-soft">
        <div className="flex items-center gap-1">
          {(["easy", "medium", "hard"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => startNewGame(d)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                difficulty === d
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 px-2 font-mono text-xs font-bold text-foreground tabular-nums">
          <span className="text-muted-foreground">Hints: {hintsUsed}</span>
          <span>{formatTime(elapsed)}</span>
        </div>
      </div>

      {/* 9x9 Sudoku Grid */}
      <div className="relative w-full overflow-hidden rounded-2xl border-2 border-indigo-600/80 bg-card shadow-lift dark:border-indigo-400/70">
        <div className="grid grid-cols-9 select-none touch-manipulation">
          {puzzle.board.map((row, r) =>
            row.map((val, c) => {
              const isGiven = puzzle.initial[r][c] !== 0;
              const isSelected = selected?.[0] === r && selected?.[1] === c;
              const isPeer =
                selected &&
                (selected[0] === r ||
                  selected[1] === c ||
                  (Math.floor(selected[0] / 3) === Math.floor(r / 3) &&
                    Math.floor(selected[1] / 3) === Math.floor(c / 3)));
              const isSameVal = selVal !== 0 && val === selVal;
              const isConflict = conflicts.has(`${r},${c}`);
              const cellNotes = notes[r][c];

              const borderR =
                c === 2 || c === 5
                  ? "border-r-2 border-r-indigo-500/80 dark:border-r-indigo-400/70"
                  : c === 8
                    ? ""
                    : "border-r border-r-border";
              const borderB =
                r === 2 || r === 5
                  ? "border-b-2 border-b-indigo-500/80 dark:border-b-indigo-400/70"
                  : r === 8
                    ? ""
                    : "border-b border-b-border";

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => setSelected([r, c])}
                  className={`relative flex aspect-square items-center justify-center text-base font-bold transition-colors sm:text-lg cursor-pointer ${borderR} ${borderB} ${
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : isConflict
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                        : isSameVal
                          ? "bg-indigo-100 text-indigo-900 dark:bg-indigo-950/80 dark:text-indigo-200"
                          : isPeer
                            ? "bg-primary-soft/60"
                            : "bg-card"
                  } ${
                    isSelected
                      ? "text-primary-foreground"
                      : isConflict
                        ? "text-rose-600 dark:text-rose-300"
                        : isGiven
                          ? "text-foreground"
                          : "text-primary"
                  }`}
                >
                  {val !== 0 ? (
                    <span className="font-mono tabular-nums">{val}</span>
                  ) : cellNotes.size > 0 ? (
                    <span className="grid h-full w-full grid-cols-3 grid-rows-3 p-0.5 text-[7px] leading-none font-mono font-semibold text-muted-foreground sm:text-[9px]">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <span key={n} className="flex items-center justify-center">
                          {cellNotes.has(n) ? n : ""}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </button>
              );
            }),
          )}
        </div>

        {won ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/85 p-6 text-center backdrop-blur-xs">
            <Trophy className="size-10 text-amber-500" />
            <h3 className="text-2xl font-bold text-foreground">Puzzle Solved!</h3>
            <p className="text-sm text-muted-foreground">
              Completed <strong className="capitalize">{difficulty}</strong> in{" "}
              <strong className="font-mono text-foreground">{formatTime(elapsed)}</strong>
            </p>
            <button
              type="button"
              onClick={() => startNewGame(difficulty)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              New Puzzle
            </button>
          </div>
        ) : null}
      </div>

      {/* Action Bar */}
      <div className="grid w-full grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setNoteMode((m) => !m)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-colors cursor-pointer ${
            noteMode
              ? "border-primary bg-primary-soft text-primary"
              : "border-border bg-card text-foreground hover:bg-muted"
          }`}
        >
          <Pencil className="size-3.5" />
          Notes: {noteMode ? "ON" : "OFF"}
        </button>

        <button
          type="button"
          onClick={() => inputDigit(0)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card py-2 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
        >
          <Eraser className="size-3.5" />
          Erase
        </button>

        <button
          type="button"
          onClick={giveHint}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/70 bg-accent-soft py-2 text-xs font-semibold text-accent-foreground hover:brightness-95 cursor-pointer"
        >
          <Lightbulb className="size-3.5 text-amber-600 dark:text-amber-400" />
          Hint
        </button>
      </div>

      {/* Number Pad */}
      <div className="grid w-full grid-cols-9 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => inputDigit(n)}
            className="flex h-11 items-center justify-center rounded-xl border border-border bg-card font-mono text-base font-bold text-foreground shadow-soft transition-colors hover:border-primary/50 hover:bg-primary-soft hover:text-primary active:scale-95 cursor-pointer"
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
