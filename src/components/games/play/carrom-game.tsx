import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import { playGameSound } from "@/lib/games-audio";
import type { GamePlayProps } from "@/lib/games-data";

interface Disc {
  id: string;
  kind: "striker" | "white" | "black" | "queen";
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  mass: number;
  pocketed: boolean;
}

const BOARD_SIZE = 440;
const RAIL = 26;
const PLAY_MIN = RAIL;
const PLAY_MAX = BOARD_SIZE - RAIL;
const POCKET_R = 20;
const STRIKER_Y = BOARD_SIZE - 82;
const STRIKER_MIN_X = 92;
const STRIKER_MAX_X = BOARD_SIZE - 92;
const MAX_SHOTS = 12;

const POCKETS = [
  { x: PLAY_MIN + 10, y: PLAY_MIN + 10 },
  { x: PLAY_MAX - 10, y: PLAY_MIN + 10 },
  { x: PLAY_MIN + 10, y: PLAY_MAX - 10 },
  { x: PLAY_MAX - 10, y: PLAY_MAX - 10 },
];

function createInitialDiscs(strikerX: number): Disc[] {
  const cx = BOARD_SIZE / 2;
  const cy = BOARD_SIZE / 2;
  const discs: Disc[] = [
    {
      id: "striker",
      kind: "striker",
      x: strikerX,
      y: STRIKER_Y,
      vx: 0,
      vy: 0,
      r: 16,
      mass: 2.2,
      pocketed: false,
    },
    { id: "queen", kind: "queen", x: cx, y: cy, vx: 0, vy: 0, r: 11.5, mass: 1, pocketed: false },
  ];
  const ringR = 26;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    discs.push({
      id: `c-${i}`,
      kind: i % 2 === 0 ? "white" : "black",
      x: cx + Math.cos(angle) * ringR,
      y: cy + Math.sin(angle) * ringR,
      vx: 0,
      vy: 0,
      r: 11.5,
      mass: 1,
      pocketed: false,
    });
  }
  return discs;
}

function discPoints(kind: Disc["kind"]): number {
  if (kind === "queen") return 50;
  if (kind === "white") return 20;
  if (kind === "black") return 10;
  return 0;
}

export function CarromGame({
  soundEnabled,
  onRecordScore,
  onRecordWin,
  onRecordPlay,
}: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const discsRef = useRef<Disc[]>(createInitialDiscs(BOARD_SIZE / 2));
  const movingRef = useRef(false);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const shotActiveRef = useRef(false);
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const onRecordPlayRef = useRef(onRecordPlay);
  onRecordPlayRef.current = onRecordPlay;
  const onRecordScoreRef = useRef(onRecordScore);
  onRecordScoreRef.current = onRecordScore;
  const onRecordWinRef = useRef(onRecordWin);
  onRecordWinRef.current = onRecordWin;

  const [strikerX, setStrikerX] = useState(BOARD_SIZE / 2);
  const [score, setScore] = useState(0);
  const [shotsLeft, setShotsLeft] = useState(MAX_SHOTS);
  const [remainingCoins, setRemainingCoins] = useState(9);
  const [notice, setNotice] = useState("Drag back from the blue striker to aim & shoot!");
  const [gameOver, setGameOver] = useState(false);

  const scoreRef = useRef(0);
  const shotsRef = useRef(MAX_SHOTS);
  const gameOverRef = useRef(false);
  const recordedRef = useRef(false);

  const reset = useCallback(() => {
    playGameSound("click", soundEnabled);
    discsRef.current = createInitialDiscs(BOARD_SIZE / 2);
    movingRef.current = false;
    shotActiveRef.current = false;
    dragRef.current = { active: false, x: 0, y: 0 };
    scoreRef.current = 0;
    shotsRef.current = MAX_SHOTS;
    gameOverRef.current = false;
    recordedRef.current = false;
    setStrikerX(BOARD_SIZE / 2);
    setScore(0);
    setShotsLeft(MAX_SHOTS);
    setRemainingCoins(9);
    setGameOver(false);
    setNotice("Drag back from the blue striker to aim & shoot!");
  }, [soundEnabled]);

  // Keep striker synced with slider when idle
  useEffect(() => {
    if (!movingRef.current) {
      const s = discsRef.current.find((d) => d.kind === "striker");
      if (s && !s.pocketed) {
        s.x = strikerX;
        s.y = STRIKER_Y;
      }
    }
  }, [strikerX]);

  // Main physics & render loop
  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BOARD_SIZE * dpr;
    canvas.height = BOARD_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawBoard = () => {
      // Mahogany frame
      ctx.fillStyle = "#451A03";
      ctx.beginPath();
      ctx.roundRect(0, 0, BOARD_SIZE, BOARD_SIZE, 22);
      ctx.fill();

      // Inner birch wood surface
      const grad = ctx.createRadialGradient(
        BOARD_SIZE / 2,
        BOARD_SIZE / 2,
        40,
        BOARD_SIZE / 2,
        BOARD_SIZE / 2,
        BOARD_SIZE * 0.6,
      );
      grad.addColorStop(0, "#FEF3C7");
      grad.addColorStop(1, "#FDE68A");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(PLAY_MIN, PLAY_MIN, PLAY_MAX - PLAY_MIN, PLAY_MAX - PLAY_MIN, 12);
      ctx.fill();

      // Corner pockets
      for (const pk of POCKETS) {
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.arc(pk.x, pk.y, POCKET_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#78350F";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Center rose
      ctx.strokeStyle = "#92400E";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(BOARD_SIZE / 2, BOARD_SIZE / 2, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(220,38,38,0.16)";
      ctx.beginPath();
      ctx.arc(BOARD_SIZE / 2, BOARD_SIZE / 2, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Diagonal arrows
      ctx.strokeStyle = "rgba(120,53,15,0.45)";
      ctx.lineWidth = 1.6;
      const diagPts = [
        [72, 72, 145, 145],
        [BOARD_SIZE - 72, 72, BOARD_SIZE - 145, 145],
        [72, BOARD_SIZE - 72, 145, BOARD_SIZE - 145],
        [BOARD_SIZE - 72, BOARD_SIZE - 72, BOARD_SIZE - 145, BOARD_SIZE - 145],
      ];
      for (const [x1, y1, x2, y2] of diagPts) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Bottom & top baselines
      for (const by of [82, STRIKER_Y]) {
        ctx.strokeStyle = "#92400E";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(STRIKER_MIN_X, by - 12);
        ctx.lineTo(STRIKER_MAX_X, by - 12);
        ctx.moveTo(STRIKER_MIN_X, by + 12);
        ctx.lineTo(STRIKER_MAX_X, by + 12);
        ctx.stroke();

        for (const bx of [STRIKER_MIN_X, STRIKER_MAX_X]) {
          ctx.fillStyle = "#DC2626";
          ctx.beginPath();
          ctx.arc(bx, by, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#78350F";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    };

    const stepPhysics = () => {
      const discs = discsRef.current;
      let anyMoving = false;
      const friction = 0.985;
      const bounce = 0.82;

      for (const d of discs) {
        if (d.pocketed) continue;
        d.x += d.vx;
        d.y += d.vy;
        d.vx *= friction;
        d.vy *= friction;

        if (Math.hypot(d.vx, d.vy) < 0.08) {
          d.vx = 0;
          d.vy = 0;
        } else {
          anyMoving = true;
        }

        // Cushion bounces
        if (d.x - d.r < PLAY_MIN) {
          d.x = PLAY_MIN + d.r;
          d.vx = Math.abs(d.vx) * bounce;
        } else if (d.x + d.r > PLAY_MAX) {
          d.x = PLAY_MAX - d.r;
          d.vx = -Math.abs(d.vx) * bounce;
        }
        if (d.y - d.r < PLAY_MIN) {
          d.y = PLAY_MIN + d.r;
          d.vy = Math.abs(d.vy) * bounce;
        } else if (d.y + d.r > PLAY_MAX) {
          d.y = PLAY_MAX - d.r;
          d.vy = -Math.abs(d.vy) * bounce;
        }

        // Pocket detection
        for (const pk of POCKETS) {
          if (Math.hypot(d.x - pk.x, d.y - pk.y) < POCKET_R + 2) {
            d.pocketed = true;
            d.vx = 0;
            d.vy = 0;
            if (d.kind === "striker") {
              playGameSound("error", soundRef.current);
              scoreRef.current = Math.max(0, scoreRef.current - 10);
              setScore(scoreRef.current);
              setNotice("Foul! Striker pocketed (-10 pts).");
            } else {
              const pts = discPoints(d.kind);
              scoreRef.current += pts;
              setScore(scoreRef.current);
              playGameSound("pocket", soundRef.current);
              setNotice(
                d.kind === "queen"
                  ? "Red Queen pocketed! (+50 pts)"
                  : `Coin pocketed! (+${pts} pts)`,
              );
            }
          }
        }
      }

      // Disc-disc elastic collisions
      for (let i = 0; i < discs.length; i++) {
        const a = discs[i];
        if (a.pocketed) continue;
        for (let j = i + 1; j < discs.length; j++) {
          const b = discs[j];
          if (b.pocketed) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            const totalMass = a.mass + b.mass;
            a.x -= nx * overlap * (b.mass / totalMass);
            a.y -= ny * overlap * (b.mass / totalMass);
            b.x += nx * overlap * (a.mass / totalMass);
            b.y += ny * overlap * (a.mass / totalMass);

            const dvx = b.vx - a.vx;
            const dvy = b.vy - a.vy;
            const relVel = dvx * nx + dvy * ny;
            if (relVel < 0) {
              const e = 0.9;
              const jImp = (-(1 + e) * relVel) / (1 / a.mass + 1 / b.mass);
              a.vx -= (jImp / a.mass) * nx;
              a.vy -= (jImp / a.mass) * ny;
              b.vx += (jImp / b.mass) * nx;
              b.vy += (jImp / b.mass) * ny;
              if (Math.abs(relVel) > 2.2) {
                playGameSound("strike", soundRef.current);
              }
            }
          }
        }
      }

      if (shotActiveRef.current && !anyMoving) {
        shotActiveRef.current = false;
        movingRef.current = false;

        // Reset striker to baseline
        const striker = discs.find((d) => d.kind === "striker");
        if (striker) {
          striker.pocketed = false;
          striker.x = BOARD_SIZE / 2;
          striker.y = STRIKER_Y;
          striker.vx = 0;
          striker.vy = 0;
          setStrikerX(BOARD_SIZE / 2);
        }

        const coinsLeft = discs.filter((d) => d.kind !== "striker" && !d.pocketed).length;
        setRemainingCoins(coinsLeft);

        if (coinsLeft === 0 || shotsRef.current <= 0) {
          gameOverRef.current = true;
          setGameOver(true);
          onRecordScoreRef.current(scoreRef.current);
          if (!recordedRef.current) {
            recordedRef.current = true;
            onRecordPlayRef.current();
            if (coinsLeft === 0) {
              onRecordWinRef.current();
              playGameSound("win", soundRef.current);
              setNotice(`Board cleared! Final score: ${scoreRef.current} pts`);
            } else {
              playGameSound("draw", soundRef.current);
              setNotice(`Out of shots! Final score: ${scoreRef.current} pts`);
            }
          }
        }
      }
    };

    const drawDiscsAndAim = () => {
      const discs = discsRef.current;
      // Aim slingshot line
      if (dragRef.current.active && !movingRef.current) {
        const s = discs.find((d) => d.kind === "striker");
        if (s) {
          const dx = s.x - dragRef.current.x;
          const dy = s.y - dragRef.current.y;
          const power = Math.min(Math.hypot(dx, dy), 115);
          const angle = Math.atan2(dy, dx);
          if (power > 10) {
            ctx.save();
            ctx.strokeStyle = "#2563EB";
            ctx.lineWidth = 3;
            ctx.setLineDash([7, 6]);
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x + Math.cos(angle) * power * 1.65, s.y + Math.sin(angle) * power * 1.65);
            ctx.stroke();

            // Pull ring
            ctx.setLineDash([]);
            ctx.strokeStyle = "rgba(37,99,235,0.45)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(s.x, s.y, power, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Discs
      for (const d of discs) {
        if (d.pocketed) continue;
        ctx.save();
        ctx.shadowColor = "rgba(15,23,42,0.3)";
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);

        if (d.kind === "striker") {
          ctx.fillStyle = "#2563EB";
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * 0.45, 0, Math.PI * 2);
          ctx.strokeStyle = "#FACC15";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (d.kind === "queen") {
          ctx.fillStyle = "#DC2626";
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#FECACA";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (d.kind === "white") {
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#B45309";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else {
          ctx.fillStyle = "#1E293B";
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#64748B";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const loop = () => {
      stepPhysics();
      drawBoard();
      drawDiscsAndAim();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const getBoardCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = BOARD_SIZE / rect.width;
    return {
      x: (e.clientX - rect.left) * scale,
      y: (e.clientY - rect.top) * scale,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (movingRef.current || gameOverRef.current) return;
    const pt = getBoardCoords(e);
    const s = discsRef.current.find((d) => d.kind === "striker");
    if (!s) return;
    if (Math.hypot(pt.x - s.x, pt.y - s.y) < 42) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { active: true, x: pt.x, y: pt.y };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const pt = getBoardCoords(e);
    dragRef.current.x = pt.x;
    dragRef.current.y = pt.y;
  };

  const onPointerUp = () => {
    if (!dragRef.current.active) return;
    const s = discsRef.current.find((d) => d.kind === "striker");
    if (s) {
      const dx = s.x - dragRef.current.x;
      const dy = s.y - dragRef.current.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) {
        const speed = Math.min(dist, 120) * 0.165;
        const angle = Math.atan2(dy, dx);
        s.vx = Math.cos(angle) * speed;
        s.vy = Math.sin(angle) * speed;
        movingRef.current = true;
        shotActiveRef.current = true;
        shotsRef.current = Math.max(0, shotsRef.current - 1);
        setShotsLeft(shotsRef.current);
        playGameSound("strike", soundEnabled);
      }
    }
    dragRef.current.active = false;
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 select-none">
      {/* HUD */}
      <div className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-2 text-xs sm:text-sm">
        <div className="flex items-center gap-4 font-mono tabular-nums">
          <span className="font-bold text-primary">Score: {score}</span>
          <span className="text-muted-foreground">Coins: {remainingCoins}</span>
          <span className="text-muted-foreground">Shots: {shotsLeft}</span>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1 text-xs font-semibold hover:bg-muted cursor-pointer"
        >
          <RotateCcw className="size-3.5" /> Reset
        </button>
      </div>

      <p className="flex items-center gap-1.5 text-center text-xs font-medium text-muted-foreground">
        {gameOver ? <Trophy className="size-4 text-amber-500" /> : null}
        <span>{notice}</span>
      </p>

      {/* Canvas Board */}
      <div className="relative aspect-square w-full max-w-[440px] touch-none overflow-hidden rounded-3xl shadow-lift">
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="h-full w-full touch-none cursor-crosshair"
        />
      </div>

      {/* Striker Baseline Slider */}
      <div className="flex w-full max-w-[440px] items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5">
        <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">
          Striker Pos
        </span>
        <input
          type="range"
          min={STRIKER_MIN_X}
          max={STRIKER_MAX_X}
          value={strikerX}
          disabled={movingRef.current || gameOver}
          onChange={(e) => setStrikerX(Number(e.target.value))}
          className="w-full accent-primary cursor-pointer"
        />
      </div>
    </div>
  );
}
