import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type SpeedId = "chill" | "normal" | "turbo";
type Direction = { x: number; y: number };
type Cell = { x: number; y: number };
type Phase = "idle" | "playing" | "gameover";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const GRID = 20;
const LOGICAL_SIZE = 440;
const CELL_SIZE = LOGICAL_SIZE / GRID;

const SPEEDS: { id: SpeedId; label: string; ms: number }[] = [
  { id: "chill", label: "Chill", ms: 140 },
  { id: "normal", label: "Normal", ms: 100 },
  { id: "turbo", label: "Turbo", ms: 68 },
];

const INITIAL_SNAKE: Cell[] = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 },
];

function randomFreeCell(occupied: Cell[]): Cell {
  const taken = new Set(occupied.map((c) => `${c.x},${c.y}`));
  const free: Cell[] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (!taken.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(Math.random() * free.length)];
}

export function NeonSerpentGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  const recordScoreRef = useRef(onRecordScore);
  const recordPlayRef = useRef(onRecordPlay);

  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [bestLocal, setBestLocal] = useState(0);
  const [length, setLength] = useState(INITIAL_SNAKE.length);
  const [wrapWalls, setWrapWalls] = useState(true);
  const [speedId, setSpeedId] = useState<SpeedId>("normal");
  const [bonusActive, setBonusActive] = useState(false);

  const wrapRef = useRef(wrapWalls);
  const speedRef = useRef(SPEEDS.find((s) => s.id === speedId)!.ms);
  const phaseRef = useRef<Phase>("idle");

  // Mutable simulation state held outside React for crisp 60fps rendering
  const simRef = useRef<{
    snake: Cell[];
    prevSnake: Cell[];
    dir: Direction;
    queue: Direction[];
    food: Cell;
    bonus: { x: number; y: number; expiresAt: number; totalMs: number } | null;
    score: number;
    foodsEaten: number;
    lastTick: number;
    lastFrame: number;
    particles: Particle[];
    shake: number;
    touchStart: { x: number; y: number } | null;
  }>({
    snake: [...INITIAL_SNAKE],
    prevSnake: [...INITIAL_SNAKE],
    dir: { x: 1, y: 0 },
    queue: [],
    food: { x: 15, y: 10 },
    bonus: null,
    score: 0,
    foodsEaten: 0,
    lastTick: 0,
    lastFrame: 0,
    particles: [],
    shake: 0,
    touchStart: null,
  });

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    recordScoreRef.current = onRecordScore;
    recordPlayRef.current = onRecordPlay;
  }, [onRecordScore, onRecordPlay]);
  useEffect(() => {
    wrapRef.current = wrapWalls;
  }, [wrapWalls]);
  useEffect(() => {
    speedRef.current = SPEEDS.find((s) => s.id === speedId)!.ms;
  }, [speedId]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const spawnBurst = useCallback((cx: number, cy: number, color: string, count = 12) => {
    const arr = simRef.current.particles;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const sp = 45 + Math.random() * 110;
      arr.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  }, []);

  const queueDirection = useCallback((next: Direction) => {
    const sim = simRef.current;
    const base = sim.queue.length > 0 ? sim.queue[sim.queue.length - 1] : sim.dir;
    if (base.x + next.x === 0 && base.y + next.y === 0) return;
    if (base.x === next.x && base.y === next.y) return;
    if (sim.queue.length < 3) {
      sim.queue.push(next);
    }
  }, []);

  const startGame = useCallback(() => {
    const startSnake = INITIAL_SNAKE.map((c) => ({ ...c }));
    const sim = simRef.current;
    sim.snake = startSnake;
    sim.prevSnake = startSnake.map((c) => ({ ...c }));
    sim.dir = { x: 1, y: 0 };
    sim.queue = [];
    sim.food = randomFreeCell(startSnake);
    sim.bonus = null;
    sim.score = 0;
    sim.foodsEaten = 0;
    sim.particles = [];
    sim.shake = 0;
    sim.lastTick = performance.now();
    sim.lastFrame = performance.now();

    setScore(0);
    setLength(startSnake.length);
    setBonusActive(false);
    setPhase("playing");
    phaseRef.current = "playing";
    playGameSound("click", soundRef.current);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
        e.preventDefault();
      }
      if (phaseRef.current !== "playing") {
        if (k === "enter" || k === " ") {
          startGame();
        }
        return;
      }
      if (k === "arrowup" || k === "w") queueDirection({ x: 0, y: -1 });
      else if (k === "arrowdown" || k === "s") queueDirection({ x: 0, y: 1 });
      else if (k === "arrowleft" || k === "a") queueDirection({ x: -1, y: 0 });
      else if (k === "arrowright" || k === "d") queueDirection({ x: 1, y: 0 });
    };
    window.addEventListener("keydown", onKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [queueDirection, startGame]);

  // Main high-DPI canvas loop (zero unstable deps)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_SIZE * dpr;
    canvas.height = LOGICAL_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;

    const finishGame = () => {
      phaseRef.current = "gameover";
      setPhase("gameover");
      simRef.current.shake = 10;
      playGameSound("lose", soundRef.current);
      const finalScore = simRef.current.score;
      setBestLocal((prev) => Math.max(prev, finalScore));
      recordPlayRef.current();
      if (finalScore > 0) recordScoreRef.current(finalScore, "desc");
    };

    const tick = (now: number) => {
      const sim = simRef.current;
      sim.prevSnake = sim.snake.map((c) => ({ ...c }));

      if (sim.queue.length > 0) {
        sim.dir = sim.queue.shift()!;
      }

      const head = sim.snake[0];
      let nx = head.x + sim.dir.x;
      let ny = head.y + sim.dir.y;

      if (wrapRef.current) {
        nx = (nx + GRID) % GRID;
        ny = (ny + GRID) % GRID;
      } else if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
        finishGame();
        return;
      }

      const ateFood = nx === sim.food.x && ny === sim.food.y;
      const ateBonus = Boolean(sim.bonus && nx === sim.bonus.x && ny === sim.bonus.y);

      const bodyToCheck = ateFood || ateBonus ? sim.snake : sim.snake.slice(0, -1);
      if (bodyToCheck.some((seg) => seg.x === nx && seg.y === ny)) {
        finishGame();
        return;
      }

      sim.snake.unshift({ x: nx, y: ny });

      if (ateFood) {
        sim.score += 10;
        sim.foodsEaten += 1;
        setScore(sim.score);
        setLength(sim.snake.length);
        spawnBurst((nx + 0.5) * CELL_SIZE, (ny + 0.5) * CELL_SIZE, "#38bdf8", 12);
        playGameSound("merge", soundRef.current);
        sim.food = randomFreeCell(
          sim.bonus ? [...sim.snake, { x: sim.bonus.x, y: sim.bonus.y }] : sim.snake,
        );

        if (sim.foodsEaten % 5 === 0 && !sim.bonus) {
          const bCell = randomFreeCell([...sim.snake, sim.food]);
          sim.bonus = { x: bCell.x, y: bCell.y, expiresAt: now + 6500, totalMs: 6500 };
          setBonusActive(true);
        }
      } else if (ateBonus && sim.bonus) {
        sim.score += 30;
        setScore(sim.score);
        setLength(sim.snake.length);
        spawnBurst((nx + 0.5) * CELL_SIZE, (ny + 0.5) * CELL_SIZE, "#facc15", 18);
        playGameSound("pocket", soundRef.current);
        sim.bonus = null;
        setBonusActive(false);
      } else {
        sim.snake.pop();
      }
    };

    const draw = (now: number) => {
      const sim = simRef.current;
      const dt = Math.min(0.05, Math.max(0, (now - (sim.lastFrame || now)) / 1000));
      sim.lastFrame = now;

      if (phaseRef.current === "playing") {
        const stepMs = speedRef.current;
        if (now - sim.lastTick >= stepMs) {
          sim.lastTick = now;
          tick(now);
        }
        if (sim.bonus && now >= sim.bonus.expiresAt) {
          sim.bonus = null;
          setBonusActive(false);
        }
      }

      // Update particles & screen shake
      if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt * 28);
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) sim.particles.splice(i, 1);
      }

      ctx.save();
      if (sim.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
      }

      // Clean dark-slate cyber arena backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
      bgGrad.addColorStop(0, "#0b1220");
      bgGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

      // Architectural subtle grid lines
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++) {
        const p = i * CELL_SIZE;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, LOGICAL_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(LOGICAL_SIZE, p);
        ctx.stroke();
      }

      // Solid wall glow when wrap is disabled
      if (!wrapRef.current) {
        ctx.strokeStyle = "rgba(244, 63, 94, 0.55)";
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, LOGICAL_SIZE - 4, LOGICAL_SIZE - 4);
      } else {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(1, 1, LOGICAL_SIZE - 2, LOGICAL_SIZE - 2);
        ctx.setLineDash([]);
      }

      // Food orb
      const pulse = 0.85 + Math.sin(now * 0.008) * 0.15;
      const fx = (sim.food.x + 0.5) * CELL_SIZE;
      const fy = (sim.food.y + 0.5) * CELL_SIZE;
      const fGlow = ctx.createRadialGradient(fx, fy, 1, fx, fy, CELL_SIZE * 0.85);
      fGlow.addColorStop(0, "rgba(56, 189, 248, 0.95)");
      fGlow.addColorStop(0.5, "rgba(37, 99, 235, 0.35)");
      fGlow.addColorStop(1, "rgba(37, 99, 235, 0)");
      ctx.fillStyle = fGlow;
      ctx.beginPath();
      ctx.arc(fx, fy, CELL_SIZE * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(fx, fy, CELL_SIZE * 0.3 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Bonus golden orb with countdown arc
      if (sim.bonus) {
        const bx = (sim.bonus.x + 0.5) * CELL_SIZE;
        const by = (sim.bonus.y + 0.5) * CELL_SIZE;
        const ratio = Math.max(0, (sim.bonus.expiresAt - now) / sim.bonus.totalMs);

        ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, by, CELL_SIZE * 0.48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();

        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(bx, by, CELL_SIZE * 0.31, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.arc(bx - 2, by - 2, CELL_SIZE * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Serpent segments with smooth blue-to-emerald gradient
      const total = sim.snake.length;
      for (let i = total - 1; i >= 0; i--) {
        const seg = sim.snake[i];
        const t = total > 1 ? i / (total - 1) : 0;
        const r = Math.round(56 + (16 - 56) * t);
        const g = Math.round(189 + (185 - 189) * t);
        const b = Math.round(248 + (129 - 248) * t);

        const pad = i === 0 ? 1.5 : 2.3;
        const x = seg.x * CELL_SIZE + pad;
        const y = seg.y * CELL_SIZE + pad;
        const size = CELL_SIZE - pad * 2;
        const rad = i === 0 ? 7 : 5.5;

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, rad);
        ctx.fill();

        if (i === 0) {
          // Subtle inner highlight + eyes
          ctx.fillStyle = "rgba(255,255,255,0.28)";
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, size - 4, size * 0.36, 4);
          ctx.fill();

          const cx = seg.x * CELL_SIZE + CELL_SIZE / 2;
          const cy = seg.y * CELL_SIZE + CELL_SIZE / 2;
          const ex = sim.dir.x * 4;
          const ey = sim.dir.y * 4;
          const px = -sim.dir.y * 4;
          const py = sim.dir.x * 4;

          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(cx + ex + px, cy + ey + py, 2.3, 0, Math.PI * 2);
          ctx.arc(cx + ex - px, cy + ey - py, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Particles
      for (const p of sim.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [spawnBurst]);

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const t = e.touches[0];
    if (!t) return;
    simRef.current.touchStart = { x: t.clientX, y: t.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const start = simRef.current.touchStart;
    const t = e.touches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.hypot(dx, dy) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      queueDirection({ x: dx > 0 ? 1 : -1, y: 0 });
    } else {
      queueDirection({ x: 0, y: dy > 0 ? 1 : -1 });
    }
    simRef.current.touchStart = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = () => {
    simRef.current.touchStart = null;
  };

  return (
    <div className="flex w-full max-w-[460px] flex-col items-center gap-3">
      {/* Compact HUD Bar */}
      <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3.5 py-2.5 shadow-soft">
        <div className="flex items-center gap-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Score
            </div>
            <div className="font-mono text-lg font-bold leading-tight text-foreground tabular-nums">
              {score}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Length
            </div>
            <div className="font-mono text-lg font-bold leading-tight text-primary tabular-nums">
              {length}
            </div>
          </div>
          {bestLocal > 0 ? (
            <div className="hidden sm:block">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Session
              </div>
              <div className="flex items-center gap-1 font-mono text-lg font-bold leading-tight text-amber-600 dark:text-amber-400 tabular-nums">
                <Trophy className="size-3.5" />
                {bestLocal}
              </div>
            </div>
          ) : null}
        </div>

        {bonusActive ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">
            <Sparkles className="size-3" /> +30 Bonus
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
            <Zap className="size-3" /> {wrapWalls ? "Wrap On" : "Solid Walls"}
          </span>
        )}
      </div>

      {/* Controls: Speed & Wall Mode */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          {SPEEDS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSpeedId(s.id);
                playGameSound("click", soundEnabled);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                speedId === s.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setWrapWalls((w) => !w);
            playGameSound("click", soundEnabled);
          }}
          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            wrapWalls
              ? "border-primary/40 bg-primary-soft text-primary"
              : "border-rose-300/70 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
          }`}
        >
          Walls: {wrapWalls ? "Wrap-Around" : "Solid"}
        </button>
      </div>

      {/* Canvas Arena */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-lift">
        <canvas
          ref={canvasRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="block h-full w-full touch-none select-none"
        />

        {phase === "idle" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/70 p-6 text-center backdrop-blur-[2px]">
            <div className="rounded-full bg-primary/20 px-3 py-1 text-xs font-bold text-sky-300">
              Neon Serpent
            </div>
            <h3 className="text-2xl font-bold text-white">Ready to slither?</h3>
            <p className="max-w-xs text-xs text-slate-300">
              Collect glowing cyan orbs (+10) and timed golden orbs (+30). Toggle wall wrap anytime.
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:scale-105 cursor-pointer"
            >
              <Play className="size-4 fill-current" />
              Start Game
            </button>
          </div>
        ) : null}

        {phase === "gameover" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/80 p-6 text-center backdrop-blur-xs">
            <span className="rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-300">
              Game Over
            </span>
            <div className="font-mono text-4xl font-extrabold text-white tabular-nums">
              {score} <span className="text-lg font-semibold text-sky-300">pts</span>
            </div>
            <p className="text-xs text-slate-300">Serpent length: {length}</p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:scale-105 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              Play Again
            </button>
          </div>
        ) : null}
      </div>

      {/* Mobile Touch D-Pad */}
      <div className="grid w-44 grid-cols-3 gap-1.5 sm:hidden" aria-label="Directional controls">
        <div />
        <button
          type="button"
          onPointerDown={() => queueDirection({ x: 0, y: -1 })}
          aria-label="Move up"
          className="flex h-12 items-center justify-center rounded-xl border border-border bg-card text-foreground active:bg-primary active:text-primary-foreground cursor-pointer"
        >
          <ArrowUp className="size-5" />
        </button>
        <div />
        <button
          type="button"
          onPointerDown={() => queueDirection({ x: -1, y: 0 })}
          aria-label="Move left"
          className="flex h-12 items-center justify-center rounded-xl border border-border bg-card text-foreground active:bg-primary active:text-primary-foreground cursor-pointer"
        >
          <ArrowLeft className="size-5" />
        </button>
        <button
          type="button"
          onPointerDown={() => queueDirection({ x: 0, y: 1 })}
          aria-label="Move down"
          className="flex h-12 items-center justify-center rounded-xl border border-border bg-card text-foreground active:bg-primary active:text-primary-foreground cursor-pointer"
        >
          <ArrowDown className="size-5" />
        </button>
        <button
          type="button"
          onPointerDown={() => queueDirection({ x: 1, y: 0 })}
          aria-label="Move right"
          className="flex h-12 items-center justify-center rounded-xl border border-border bg-card text-foreground active:bg-primary active:text-primary-foreground cursor-pointer"
        >
          <ArrowRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
