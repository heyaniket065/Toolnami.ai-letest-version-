import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy, Bot, User } from "lucide-react";
import { playGameSound } from "@/lib/games-audio";
import type { GamePlayProps } from "@/lib/games-data";

interface Player {
  id: number;
  name: string;
  color: string;
  pos: number; // 1..100
  isBot: boolean;
}

const LADDERS: Record<number, number> = {
  4: 25,
  13: 46,
  33: 49,
  42: 63,
  50: 69,
  62: 81,
  74: 92,
};

const SNAKES: Record<number, number> = {
  27: 5,
  40: 3,
  43: 18,
  54: 31,
  66: 45,
  76: 58,
  89: 53,
  99: 41,
};

const SEAT_COLORS = ["#2563EB", "#EF4444", "#10B981", "#F59E0B"];
const SEAT_NAMES = ["Blue", "Red", "Green", "Amber"];

function squareToGrid(sq: number): { r: number; c: number } {
  const idx = sq - 1;
  const rowFromBottom = Math.floor(idx / 10);
  const colInRow = idx % 10;
  const c = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const r = 9 - rowFromBottom;
  return { r, c };
}

function squareCenterPct(sq: number): { x: number; y: number } {
  const { r, c } = squareToGrid(sq);
  return { x: c * 10 + 5, y: r * 10 + 5 };
}

function DiceIcon({ value, rolling }: { value: number; rolling: boolean }) {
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
      className={`size-11 rounded-xl border-2 border-slate-200 bg-white shadow-sm ${
        rolling ? "animate-spin" : ""
      }`}
    >
      {(pips[value] ?? pips[6]).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="9" fill="#0F172A" />
      ))}
    </svg>
  );
}

function makePlayers(count: number, botsEnabled: boolean): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    name: SEAT_NAMES[i],
    color: SEAT_COLORS[i],
    pos: 1,
    isBot: botsEnabled && i > 0,
  }));
}

export function SnakesLaddersGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const [playerCount, setPlayerCount] = useState(2);
  const [vsBot, setVsBot] = useState(true);
  const [players, setPlayers] = useState<Player[]>(() => makePlayers(2, true));
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState(6);
  const [rolling, setRolling] = useState(false);
  const [moving, setMoving] = useState(false);
  const [status, setStatus] = useState("Tap Roll Dice to begin the race to 100!");
  const [winner, setWinner] = useState<Player | null>(null);
  const recordedRef = useRef(false);

  const curPlayer = players[turn % players.length];

  const reset = useCallback(
    (count = playerCount, bots = vsBot) => {
      playGameSound("click", soundEnabled);
      setPlayers(makePlayers(count, bots));
      setTurn(0);
      setDice(6);
      setRolling(false);
      setMoving(false);
      setWinner(null);
      setStatus("Tap Roll Dice to begin the race to 100!");
      recordedRef.current = false;
    },
    [playerCount, vsBot, soundEnabled],
  );

  const rollDice = useCallback(() => {
    if (rolling || moving || winner) return;
    playGameSound("dice", soundEnabled);
    setRolling(true);

    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks++;
      setDice(1 + Math.floor(Math.random() * 6));
      if (ticks >= 6) {
        window.clearInterval(interval);
        const val = 1 + Math.floor(Math.random() * 6);
        setDice(val);
        setRolling(false);
        setMoving(true);

        const active = players[turn];
        let target = active.pos + val;
        if (target > 100) {
          target = 100 - (target - 100); // Bounce back from 100
          setStatus(`${active.name} rolled ${val} — bounced back to ${target}.`);
        } else {
          setStatus(`${active.name} rolled ${val} and moved to ${target}.`);
        }

        // Update position first
        setPlayers((prev) => prev.map((p, i) => (i === turn ? { ...p, pos: target } : p)));
        playGameSound("move", soundEnabled);

        window.setTimeout(() => {
          let finalPos = target;
          const extraTurn = val === 6;

          if (LADDERS[target]) {
            finalPos = LADDERS[target];
            playGameSound("ladder", soundEnabled);
            setStatus(`Ladder! ${active.name} climbed ${target} → ${finalPos}!`);
            setPlayers((prev) => prev.map((p, i) => (i === turn ? { ...p, pos: finalPos } : p)));
          } else if (SNAKES[target]) {
            finalPos = SNAKES[target];
            playGameSound("snake", soundEnabled);
            setStatus(`Snake! ${active.name} slid ${target} → ${finalPos}.`);
            setPlayers((prev) => prev.map((p, i) => (i === turn ? { ...p, pos: finalPos } : p)));
          }

          if (finalPos === 100) {
            setWinner({ ...active, pos: 100 });
            setMoving(false);
            setStatus(`${active.name} reached 100 and wins!`);
            if (!recordedRef.current) {
              recordedRef.current = true;
              onRecordPlay();
              if (!active.isBot) {
                onRecordWin();
                playGameSound("win", soundEnabled);
              } else {
                playGameSound("lose", soundEnabled);
              }
            }
            return;
          }

          setMoving(false);
          if (extraTurn) {
            setStatus(`${active.name} rolled a 6 — bonus turn!`);
          } else {
            setTurn((prev) => (prev + 1) % players.length);
          }
        }, 420);
      }
    }, 55);
  }, [rolling, moving, winner, soundEnabled, players, turn, onRecordPlay, onRecordWin]);

  // Bot auto-turn
  useEffect(() => {
    if (winner || rolling || moving || !curPlayer?.isBot) return;
    const t = window.setTimeout(() => rollDice(), 650);
    return () => window.clearTimeout(t);
  }, [winner, rolling, moving, curPlayer, rollDice]);

  // Generate 100 squares in top-left to bottom-right visual order
  const cells = Array.from({ length: 100 }, (_, i) => {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const rowFromBottom = 9 - r;
    const num =
      rowFromBottom % 2 === 0 ? rowFromBottom * 10 + c + 1 : rowFromBottom * 10 + (10 - c);
    return num;
  });

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 select-none">
      {/* Config Toolbar */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-muted p-1">
          {[2, 3, 4].map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => {
                setPlayerCount(cnt);
                reset(cnt, vsBot);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                playerCount === cnt ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              {cnt}P
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !vsBot;
            setVsBot(next);
            reset(playerCount, next);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold cursor-pointer"
        >
          {vsBot ? (
            <Bot className="size-3.5 text-primary" />
          ) : (
            <User className="size-3.5 text-primary" />
          )}
          <span>{vsBot ? "vs AI Bots" : "Local Pass & Play"}</span>
        </button>

        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold cursor-pointer"
        >
          <RotateCcw className="size-3.5" /> Reset
        </button>
      </div>

      {/* Player Pills */}
      <div className="flex w-full flex-wrap items-center justify-center gap-2">
        {players.map((p, idx) => (
          <div
            key={p.id}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-semibold ${
              idx === turn && !winner
                ? "border-primary bg-primary-soft text-primary shadow-sm"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            <span className="size-2.5 rounded-full" style={{ backgroundColor: p.color }} />
            <span>{p.name}</span>
            <span className="font-mono tabular-nums text-[11px]">{p.pos}</span>
          </div>
        ))}
      </div>

      {/* 10x10 Board */}
      <div className="relative aspect-square w-full max-w-[460px] touch-none overflow-hidden rounded-2xl border-4 border-slate-200 dark:border-slate-700 bg-white shadow-lift">
        <div className="grid h-full w-full grid-cols-10 grid-rows-10">
          {cells.map((num) => {
            const { r, c } = squareToGrid(num);
            const isGoal = num === 100;
            const bg = isGoal
              ? "bg-amber-200 dark:bg-amber-600/70"
              : (r + c) % 2 === 0
                ? "bg-sky-50 dark:bg-slate-800"
                : "bg-white dark:bg-slate-900";

            return (
              <div
                key={num}
                className={`relative flex items-start justify-start p-0.5 text-[9px] sm:text-[10px] font-bold border-[0.5px] border-slate-200/80 dark:border-slate-700/70 ${bg}`}
              >
                <span
                  className={
                    isGoal
                      ? "text-amber-900 dark:text-white"
                      : LADDERS[num]
                        ? "text-emerald-700 dark:text-emerald-400"
                        : SNAKES[num]
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-slate-400"
                  }
                >
                  {num}
                </span>
              </div>
            );
          })}
        </div>

        {/* SVG Snakes & Ladders Overlay */}
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
          {/* Ladders */}
          {Object.entries(LADDERS).map(([fromS, toS]) => {
            const a = squareCenterPct(Number(fromS));
            const b = squareCenterPct(toS);
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy);
            const nx = (-dy / len) * 1.4;
            const ny = (dx / len) * 1.4;
            const rungs = Math.max(3, Math.floor(len / 7));

            return (
              <g key={`l-${fromS}`} stroke="#D97706" strokeLinecap="round" opacity="0.9">
                <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} strokeWidth="0.95" />
                <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} strokeWidth="0.95" />
                {Array.from({ length: rungs }, (_, idx) => {
                  const t = (idx + 1) / (rungs + 1);
                  const rx = a.x + dx * t;
                  const ry = a.y + dy * t;
                  return (
                    <line
                      key={idx}
                      x1={rx + nx}
                      y1={ry + ny}
                      x2={rx - nx}
                      y2={ry - ny}
                      stroke="#F59E0B"
                      strokeWidth="0.8"
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Snakes */}
          {Object.entries(SNAKES).map(([fromS, toS]) => {
            const head = squareCenterPct(Number(fromS));
            const tail = squareCenterPct(toS);
            const midX = (head.x + tail.x) / 2 + (Number(fromS) % 2 === 0 ? 9 : -9);
            const midY = (head.y + tail.y) / 2;
            const d = `M ${head.x} ${head.y} Q ${midX} ${midY}, ${tail.x} ${tail.y}`;

            return (
              <g key={`s-${fromS}`} opacity="0.88">
                <path d={d} fill="none" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" />
                <path
                  d={d}
                  fill="none"
                  stroke="#047857"
                  strokeWidth="0.9"
                  strokeDasharray="1.8 2.4"
                  strokeLinecap="round"
                />
                <circle cx={head.x} cy={head.y} r="2.1" fill="#E11D48" />
                <circle cx={head.x - 0.6} cy={head.y - 0.5} r="0.45" fill="#FFFFFF" />
                <circle cx={head.x + 0.6} cy={head.y - 0.5} r="0.45" fill="#FFFFFF" />
              </g>
            );
          })}

          {/* Player Tokens */}
          {players.map((p, i) => {
            const { x, y } = squareCenterPct(p.pos);
            const offsetX = (i % 2 === 0 ? -1 : 1) * (players.length > 1 ? 1.5 : 0);
            const offsetY = (i < 2 ? -1 : 1) * (players.length > 2 ? 1.5 : 0);
            return (
              <g key={p.id}>
                <circle
                  cx={x + offsetX}
                  cy={y + offsetY}
                  r="2.8"
                  fill={p.color}
                  stroke="#FFFFFF"
                  strokeWidth="0.9"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Dice Control Bar */}
      <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-soft">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            {winner ? (
              <Trophy className="size-4 text-amber-500" />
            ) : (
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: curPlayer.color }}
              />
            )}
            <span>{winner ? `${winner.name} Wins!` : `${curPlayer.name}'s Turn`}</span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{status}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <DiceIcon value={dice} rolling={rolling} />
          <button
            type="button"
            disabled={rolling || moving || Boolean(winner) || curPlayer.isBot}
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
