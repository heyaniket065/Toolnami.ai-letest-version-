import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Trophy, Bot, User, Star } from "lucide-react";
import { playGameSound } from "@/lib/games-audio";
import type { GamePlayProps } from "@/lib/games-data";

type ColorKey = "red" | "green" | "yellow" | "blue";
const COLORS: ColorKey[] = ["red", "green", "yellow", "blue"];

const COLOR_META: Record<
  ColorKey,
  {
    name: string;
    bg: string;
    token: string;
    light: string;
    ring: string;
    startIdx: number;
    homePath: [number, number][];
    yardCoords: [number, number][];
    goalCoord: [number, number];
  }
> = {
  red: {
    name: "Red",
    bg: "bg-red-500",
    token: "bg-red-600 border-red-200",
    light: "bg-red-100 dark:bg-red-900/40",
    ring: "ring-red-400",
    startIdx: 0,
    homePath: [
      [7, 1],
      [7, 2],
      [7, 3],
      [7, 4],
      [7, 5],
    ],
    yardCoords: [
      [2, 2],
      [2, 3],
      [3, 2],
      [3, 3],
    ],
    goalCoord: [7, 6],
  },
  green: {
    name: "Green",
    bg: "bg-emerald-500",
    token: "bg-emerald-600 border-emerald-200",
    light: "bg-emerald-100 dark:bg-emerald-900/40",
    ring: "ring-emerald-400",
    startIdx: 13,
    homePath: [
      [1, 7],
      [2, 7],
      [3, 7],
      [4, 7],
      [5, 7],
    ],
    yardCoords: [
      [2, 11],
      [2, 12],
      [3, 11],
      [3, 12],
    ],
    goalCoord: [6, 7],
  },
  yellow: {
    name: "Yellow",
    bg: "bg-amber-400",
    token: "bg-amber-500 border-amber-100",
    light: "bg-amber-100 dark:bg-amber-900/40",
    ring: "ring-amber-400",
    startIdx: 26,
    homePath: [
      [7, 13],
      [7, 12],
      [7, 11],
      [7, 10],
      [7, 9],
    ],
    yardCoords: [
      [11, 11],
      [11, 12],
      [12, 11],
      [12, 12],
    ],
    goalCoord: [7, 8],
  },
  blue: {
    name: "Blue",
    bg: "bg-blue-600",
    token: "bg-blue-600 border-blue-200",
    light: "bg-blue-100 dark:bg-blue-900/40",
    ring: "ring-blue-400",
    startIdx: 39,
    homePath: [
      [13, 7],
      [12, 7],
      [11, 7],
      [10, 7],
      [9, 7],
    ],
    yardCoords: [
      [11, 2],
      [11, 3],
      [12, 2],
      [12, 3],
    ],
    goalCoord: [8, 7],
  },
};

// Exact 52-square clockwise Ludo ring starting from Red's start [6,1]
const MAIN_TRACK: [number, number][] = [
  [6, 1],
  [6, 2],
  [6, 3],
  [6, 4],
  [6, 5],
  [5, 6],
  [4, 6],
  [3, 6],
  [2, 6],
  [1, 6],
  [0, 6],
  [0, 7],
  [0, 8],
  [1, 8],
  [2, 8],
  [3, 8],
  [4, 8],
  [5, 8],
  [6, 9],
  [6, 10],
  [6, 11],
  [6, 12],
  [6, 13],
  [6, 14],
  [7, 14],
  [8, 14],
  [8, 13],
  [8, 12],
  [8, 11],
  [8, 10],
  [8, 9],
  [9, 8],
  [10, 8],
  [11, 8],
  [12, 8],
  [13, 8],
  [14, 8],
  [14, 7],
  [14, 6],
  [13, 6],
  [12, 6],
  [11, 6],
  [10, 6],
  [9, 6],
  [8, 5],
  [8, 4],
  [8, 3],
  [8, 2],
  [8, 1],
  [8, 0],
  [7, 0],
  [6, 0],
];

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

// Token progress: -1 = in yard, 0..50 = outer ring offset from startIdx, 51..55 = home stretch, 56 = finished
type TokensMap = Record<ColorKey, [number, number, number, number]>;
type PlayerTypes = Record<ColorKey, "human" | "bot">;

function initialTokens(): TokensMap {
  return {
    red: [-1, -1, -1, -1],
    green: [-1, -1, -1, -1],
    yellow: [-1, -1, -1, -1],
    blue: [-1, -1, -1, -1],
  };
}

function getCoord(color: ColorKey, tokenIdx: number, prog: number): [number, number] {
  const meta = COLOR_META[color];
  if (prog === -1) return meta.yardCoords[tokenIdx];
  if (prog >= 0 && prog <= 50) return MAIN_TRACK[(meta.startIdx + prog) % 52];
  if (prog >= 51 && prog <= 55) return meta.homePath[prog - 51];
  return meta.goalCoord;
}

function getGlobalTrackIdx(color: ColorKey, prog: number): number | null {
  if (prog < 0 || prog > 50) return null;
  return (COLOR_META[color].startIdx + prog) % 52;
}

function getMovableTokens(tokens: number[], dice: number): number[] {
  const movable: number[] = [];
  tokens.forEach((prog, idx) => {
    if (prog === -1) {
      if (dice === 6) movable.push(idx);
    } else if (prog < 56 && prog + dice <= 56) {
      movable.push(idx);
    }
  });
  return movable;
}

function DiceFace({ value, rolling }: { value: number; rolling: boolean }) {
  const pips: Record<number, [number, number][]> = {
    1: [[50, 50]],
    2: [
      [28, 28],
      [72, 72],
    ],
    3: [
      [28, 28],
      [50, 50],
      [72, 72],
    ],
    4: [
      [28, 28],
      [72, 28],
      [28, 72],
      [72, 72],
    ],
    5: [
      [28, 28],
      [72, 28],
      [50, 50],
      [28, 72],
      [72, 72],
    ],
    6: [
      [28, 24],
      [72, 24],
      [28, 50],
      [72, 50],
      [28, 76],
      [72, 76],
    ],
  };

  return (
    <svg
      viewBox="0 0 100 100"
      className={`size-11 rounded-xl border-2 border-slate-200 bg-white shadow-sm transition-transform ${
        rolling ? "animate-spin" : ""
      }`}
    >
      {(pips[value] ?? pips[6]).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="9" fill="#0F172A" />
      ))}
    </svg>
  );
}

export function LudoGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [playerTypes, setPlayerTypes] = useState<PlayerTypes>({
    red: "human",
    green: "bot",
    yellow: "bot",
    blue: "bot",
  });
  const [tokens, setTokens] = useState<TokensMap>(initialTokens);
  const [turnIdx, setTurnIdx] = useState(0);
  const [dice, setDice] = useState<number>(6);
  const [rolled, setRolled] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [consecutiveSixes, setConsecutiveSixes] = useState(0);
  const [status, setStatus] = useState("Tap Roll Dice to start!");
  const [winner, setWinner] = useState<ColorKey | null>(null);
  const recordedRef = useRef(false);

  const curColor = COLORS[turnIdx];
  const isHumanTurn = playerTypes[curColor] === "human";
  const movable = useMemo(
    () => (rolled && !rolling && !winner ? getMovableTokens(tokens[curColor], dice) : []),
    [rolled, rolling, winner, tokens, curColor, dice],
  );

  const advanceTurn = useCallback((sixCount = 0) => {
    setRolled(false);
    setConsecutiveSixes(sixCount);
    setTurnIdx((prev) => (prev + 1) % 4);
  }, []);

  const rollDice = useCallback(() => {
    if (rolling || rolled || winner) return;
    playGameSound("dice", soundEnabled);
    setRolling(true);

    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks++;
      setDice(1 + Math.floor(Math.random() * 6));
      if (ticks >= 6) {
        window.clearInterval(interval);
        const final = 1 + Math.floor(Math.random() * 6);
        setDice(final);
        setRolling(false);

        const nextSixes = final === 6 ? consecutiveSixes + 1 : 0;
        if (nextSixes >= 3) {
          setStatus(`${COLOR_META[curColor].name} rolled three 6s — turn skipped!`);
          window.setTimeout(() => advanceTurn(0), 650);
          return;
        }

        const moves = getMovableTokens(tokens[curColor], final);
        if (moves.length === 0) {
          setStatus(`${COLOR_META[curColor].name} rolled ${final} — no valid moves.`);
          setRolled(true);
          window.setTimeout(() => advanceTurn(0), 650);
        } else {
          setRolled(true);
          setConsecutiveSixes(nextSixes);
          setStatus(`${COLOR_META[curColor].name} rolled ${final}! Pick a glowing token.`);
        }
      }
    }, 55);
  }, [rolling, rolled, winner, soundEnabled, consecutiveSixes, curColor, tokens, advanceTurn]);

  const moveToken = useCallback(
    (tokenIdx: number) => {
      if (!rolled || rolling || winner) return;
      if (!movable.includes(tokenIdx)) return;

      const curProg = tokens[curColor][tokenIdx];
      const nextProg = curProg === -1 ? 0 : curProg + dice;
      const nextMap: TokensMap = {
        red: [...tokens.red] as [number, number, number, number],
        green: [...tokens.green] as [number, number, number, number],
        yellow: [...tokens.yellow] as [number, number, number, number],
        blue: [...tokens.blue] as [number, number, number, number],
      };
      nextMap[curColor][tokenIdx] = nextProg;

      let captured = false;
      const globalIdx = getGlobalTrackIdx(curColor, nextProg);
      if (globalIdx !== null && !SAFE_INDICES.has(globalIdx)) {
        for (const other of COLORS) {
          if (other === curColor) continue;
          nextMap[other] = nextMap[other].map((p) => {
            if (getGlobalTrackIdx(other, p) === globalIdx) {
              captured = true;
              return -1;
            }
            return p;
          }) as [number, number, number, number];
        }
      }

      setTokens(nextMap);
      const reachedGoal = nextProg === 56;
      if (captured) playGameSound("capture", soundEnabled);
      else if (reachedGoal) playGameSound("king", soundEnabled);
      else playGameSound("move", soundEnabled);

      // Check victory
      if (nextMap[curColor].every((p) => p === 56)) {
        setWinner(curColor);
        setRolled(false);
        setStatus(`${COLOR_META[curColor].name} wins the match!`);
        if (!recordedRef.current) {
          recordedRef.current = true;
          onRecordPlay();
          if (playerTypes[curColor] === "human") {
            onRecordWin();
            playGameSound("win", soundEnabled);
          } else {
            playGameSound("lose", soundEnabled);
          }
        }
        return;
      }

      // Bonus roll on 6, capture, or reaching goal
      if (dice === 6 || captured || reachedGoal) {
        setRolled(false);
        setStatus(
          `${COLOR_META[curColor].name} gets a bonus roll${captured ? " (Capture!)" : reachedGoal ? " (Home!)" : " (Rolled 6)"}!`,
        );
      } else {
        setStatus(`${COLOR_META[COLORS[(turnIdx + 1) % 4]].name}'s turn — roll the die.`);
        advanceTurn(0);
      }
    },
    [
      rolled,
      rolling,
      winner,
      movable,
      tokens,
      curColor,
      dice,
      soundEnabled,
      onRecordPlay,
      onRecordWin,
      playerTypes,
      turnIdx,
      advanceTurn,
    ],
  );

  // Bot automation
  useEffect(() => {
    if (winner || isHumanTurn || rolling) return;
    if (!rolled) {
      const t = window.setTimeout(() => rollDice(), 550);
      return () => window.clearTimeout(t);
    }
    if (movable.length > 0) {
      const t = window.setTimeout(() => {
        // Smart bot preference: capture > leave yard > reach home > advance furthest
        let bestIdx = movable[0];
        let bestScore = -1;
        for (const idx of movable) {
          const p = tokens[curColor][idx];
          const nextP = p === -1 ? 0 : p + dice;
          let sc = nextP;
          if (p === -1) sc += 30;
          if (nextP === 56) sc += 60;
          const gIdx = getGlobalTrackIdx(curColor, nextP);
          if (gIdx !== null && !SAFE_INDICES.has(gIdx)) {
            for (const o of COLORS) {
              if (o === curColor) continue;
              if (tokens[o].some((op) => getGlobalTrackIdx(o, op) === gIdx)) sc += 80;
            }
          }
          if (sc > bestScore) {
            bestScore = sc;
            bestIdx = idx;
          }
        }
        moveToken(bestIdx);
      }, 500);
      return () => window.clearTimeout(t);
    }
  }, [winner, isHumanTurn, rolling, rolled, movable, rollDice, moveToken, tokens, curColor, dice]);

  const reset = () => {
    playGameSound("click", soundEnabled);
    setTokens(initialTokens());
    setTurnIdx(0);
    setDice(6);
    setRolled(false);
    setRolling(false);
    setConsecutiveSixes(0);
    setWinner(null);
    setStatus("Tap Roll Dice to start!");
    recordedRef.current = false;
  };

  // Group all tokens currently sitting on each cell [r,c]
  const cellTokens = useMemo(() => {
    const map = new Map<string, { color: ColorKey; idx: number; prog: number }[]>();
    for (const color of COLORS) {
      tokens[color].forEach((prog, idx) => {
        const [r, c] = getCoord(color, idx, prog);
        const key = `${r}-${c}`;
        const arr = map.get(key) ?? [];
        arr.push({ color, idx, prog });
        map.set(key, arr);
      });
    }
    return map;
  }, [tokens]);

  const trackIndexByCoord = useMemo(() => {
    const m = new Map<string, number>();
    MAIN_TRACK.forEach(([r, c], i) => m.set(`${r}-${c}`, i));
    return m;
  }, []);

  const toggleSeatType = (color: ColorKey) => {
    setPlayerTypes((prev) => ({ ...prev, [color]: prev[color] === "human" ? "bot" : "human" }));
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 select-none">
      {/* Player Seat Toggles */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((color) => {
            const m = COLOR_META[color];
            const isHum = playerTypes[color] === "human";
            return (
              <button
                key={color}
                type="button"
                onClick={() => toggleSeatType(color)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  curColor === color && !winner
                    ? "border-primary bg-primary-soft text-primary shadow-sm"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                <span className={`size-2.5 rounded-full ${m.bg}`} />
                <span>{m.name}</span>
                {isHum ? <User className="size-3" /> : <Bot className="size-3" />}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold cursor-pointer"
        >
          <RotateCcw className="size-3.5" /> Reset
        </button>
      </div>

      {/* 15x15 Ludo Board */}
      <div className="relative aspect-square w-full max-w-[460px] touch-none overflow-hidden rounded-2xl border-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lift">
        <div className="grid h-full w-full grid-cols-15 grid-rows-15">
          {Array.from({ length: 15 }, (_, r) =>
            Array.from({ length: 15 }, (_, c) => {
              const key = `${r}-${c}`;
              const tIdx = trackIndexByCoord.get(key);
              const isSafe = tIdx !== undefined && SAFE_INDICES.has(tIdx);

              // Yard backgrounds
              let bgClass =
                "bg-white dark:bg-slate-800 border-[0.5px] border-slate-200 dark:border-slate-700";
              if (r < 6 && c < 6) bgClass = "bg-red-500 border-0";
              else if (r < 6 && c > 8) bgClass = "bg-emerald-500 border-0";
              else if (r > 8 && c > 8) bgClass = "bg-amber-400 border-0";
              else if (r > 8 && c < 6) bgClass = "bg-blue-600 border-0";
              // Inner white yards
              if (
                (r >= 1 && r <= 4 && c >= 1 && c <= 4) ||
                (r >= 1 && r <= 4 && c >= 10 && c <= 13) ||
                (r >= 10 && r <= 13 && c >= 10 && c <= 13) ||
                (r >= 10 && r <= 13 && c >= 1 && c <= 4)
              ) {
                bgClass = "bg-white border-0";
              }
              // Home columns & starting cells
              if (r === 7 && c >= 1 && c <= 5)
                bgClass = "bg-red-400/80 border-[0.5px] border-red-200";
              if (c === 7 && r >= 1 && r <= 5)
                bgClass = "bg-emerald-400/80 border-[0.5px] border-emerald-200";
              if (r === 7 && c >= 9 && c <= 13)
                bgClass = "bg-amber-300/90 border-[0.5px] border-amber-200";
              if (c === 7 && r >= 9 && r <= 13)
                bgClass = "bg-blue-500/80 border-[0.5px] border-blue-200";

              if (tIdx === 0) bgClass = "bg-red-500 border-[0.5px] border-red-300";
              if (tIdx === 13) bgClass = "bg-emerald-500 border-[0.5px] border-emerald-300";
              if (tIdx === 26) bgClass = "bg-amber-400 border-[0.5px] border-amber-200";
              if (tIdx === 39) bgClass = "bg-blue-600 border-[0.5px] border-blue-400";

              // Center 3x3 home triangle zone
              if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
                bgClass = "bg-slate-100 dark:bg-slate-800 border-0";
              }

              const occupants = cellTokens.get(key) ?? [];

              return (
                <div key={key} className={`relative flex items-center justify-center ${bgClass}`}>
                  {isSafe && tIdx !== 0 && tIdx !== 13 && tIdx !== 26 && tIdx !== 39 ? (
                    <Star className="pointer-events-none size-[65%] text-slate-400/80 fill-slate-200/80" />
                  ) : null}

                  {/* Goal center badge */}
                  {r === 7 && c === 7 ? <Trophy className="size-5 text-amber-500" /> : null}

                  {/* Tokens */}
                  {occupants.length > 0 ? (
                    <div className="absolute inset-0 flex flex-wrap items-center justify-center">
                      {occupants.map((occ) => {
                        const isMovable =
                          isHumanTurn && occ.color === curColor && movable.includes(occ.idx);
                        return (
                          <button
                            key={`${occ.color}-${occ.idx}`}
                            type="button"
                            disabled={!isMovable}
                            onClick={() => moveToken(occ.idx)}
                            aria-label={`${occ.color} token ${occ.idx + 1}`}
                            className={`rounded-full border-2 shadow-md transition-transform ${
                              occupants.length > 1 ? "size-[48%]" : "size-[78%]"
                            } ${COLOR_META[occ.color].token} ${
                              isMovable
                                ? "z-20 scale-110 animate-bounce ring-2 ring-white cursor-pointer"
                                : "cursor-default"
                            }`}
                          />
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            }),
          )}
        </div>
      </div>

      {/* Dice & Status Footer */}
      <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-soft">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <span className={`size-2.5 rounded-full ${COLOR_META[curColor].bg}`} />
            <span>{winner ? "Game Over" : `${COLOR_META[curColor].name}'s Turn`}</span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{status}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <DiceFace value={dice} rolling={rolling} />
          <button
            type="button"
            disabled={!isHumanTurn || rolling || rolled || Boolean(winner)}
            onClick={rollDice}
            className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm transition-all hover:brightness-110 active:scale-95 disabled:opacity-45 cursor-pointer"
          >
            {rolling ? "Rolling..." : "Roll Dice"}
          </button>
        </div>
      </div>
    </div>
  );
}
