import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Moon, Play, RotateCcw, Sun, Sunrise, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Phase = "idle" | "playing" | "gameover";
type ObstacleKind = "cactus" | "cluster" | "drone";

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: ObstacleKind;
}

interface Spark {
  x: number;
  y: number;
  collected: boolean;
}

const W = 560;
const H = 280;
const GROUND_Y = H - 46;
const DINO_X = 76;
const GRAVITY = 1950;
const JUMP_VY = -645;

function getSkyPalette(meters: number): {
  mode: "day" | "dusk" | "night";
  top: string;
  bottom: string;
  ground: string;
  ink: string;
} {
  const cycle = Math.floor(meters / 250) % 3;
  if (cycle === 0) {
    return { mode: "day", top: "#dbeafe", bottom: "#f8fafc", ground: "#e2e8f0", ink: "#1e293b" };
  }
  if (cycle === 1) {
    return { mode: "dusk", top: "#312e81", bottom: "#fdba74", ground: "#475569", ink: "#f8fafc" };
  }
  return { mode: "night", top: "#0f172a", bottom: "#1e293b", ground: "#334155", ink: "#f1f5f9" };
}

export function DinoDashGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  const recordScoreRef = useRef(onRecordScore);
  const recordPlayRef = useRef(onRecordPlay);

  const [phase, setPhase] = useState<Phase>("idle");
  const [meters, setMeters] = useState(0);
  const [bestLocal, setBestLocal] = useState(0);
  const [skyMode, setSkyMode] = useState<"day" | "dusk" | "night">("day");

  const phaseRef = useRef<Phase>("idle");
  const duckRef = useRef(false);

  const simRef = useRef<{
    y: number;
    vy: number;
    obstacles: Obstacle[];
    sparks: Spark[];
    distance: number;
    lastDisplayedM: number;
    lastSky: "day" | "dusk" | "night";
    spawnTimer: number;
    scrollX: number;
    lastFrame: number;
    bonkedAt: number;
  }>({
    y: GROUND_Y,
    vy: 0,
    obstacles: [],
    sparks: [],
    distance: 0,
    lastDisplayedM: 0,
    lastSky: "day",
    spawnTimer: 1.0,
    scrollX: 0,
    lastFrame: 0,
    bonkedAt: 0,
  });

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    recordScoreRef.current = onRecordScore;
    recordPlayRef.current = onRecordPlay;
  }, [onRecordScore, onRecordPlay]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const startGame = useCallback(() => {
    const sim = simRef.current;
    sim.y = GROUND_Y;
    sim.vy = 0;
    sim.obstacles = [];
    sim.sparks = [];
    sim.distance = 0;
    sim.lastDisplayedM = 0;
    sim.lastSky = "day";
    sim.spawnTimer = 0.85;
    sim.lastFrame = performance.now();
    duckRef.current = false;

    setMeters(0);
    setSkyMode("day");
    setPhase("playing");
    phaseRef.current = "playing";
    playGameSound("click", soundRef.current);
  }, []);

  const jump = useCallback(() => {
    if (phaseRef.current === "idle") {
      startGame();
      return;
    }
    if (phaseRef.current === "gameover") {
      if (performance.now() - simRef.current.bonkedAt > 250) startGame();
      return;
    }
    const sim = simRef.current;
    if (sim.y >= GROUND_Y - 1) {
      sim.vy = JUMP_VY;
      playGameSound("slide", soundRef.current);
    }
  }, [startGame]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", " "].includes(k)) e.preventDefault();
      if (k === " " || k === "arrowup" || k === "w") jump();
      if (k === "arrowdown" || k === "s") duckRef.current = true;
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowdown" || k === "s") duckRef.current = false;
    };
    window.addEventListener("keydown", onDown, { passive: false });
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [jump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;

    const endRun = () => {
      const sim = simRef.current;
      const dist = Math.floor(sim.distance);
      sim.bonkedAt = performance.now();
      phaseRef.current = "gameover";
      setPhase("gameover");
      setMeters(dist);
      setBestLocal((b) => Math.max(b, dist));
      playGameSound("lose", soundRef.current);
      recordPlayRef.current();
      if (dist > 0) recordScoreRef.current(dist, "desc");
    };

    const loop = (now: number) => {
      const sim = simRef.current;
      const dt = Math.min(0.033, Math.max(0, (now - (sim.lastFrame || now)) / 1000));
      sim.lastFrame = now;

      const speed = Math.min(540, 290 + sim.distance * 0.34);

      if (phaseRef.current === "playing") {
        sim.scrollX += speed * dt;
        sim.distance += (speed * dt) / 14;
        const m = Math.floor(sim.distance);
        if (m !== sim.lastDisplayedM) {
          sim.lastDisplayedM = m;
          setMeters(m);
        }

        const paletteNow = getSkyPalette(sim.distance);
        if (paletteNow.mode !== sim.lastSky) {
          sim.lastSky = paletteNow.mode;
          setSkyMode(paletteNow.mode);
        }

        // Fast-drop if ducking mid-air
        const grav = duckRef.current && sim.y < GROUND_Y ? GRAVITY * 2.2 : GRAVITY;
        sim.vy += grav * dt;
        sim.y += sim.vy * dt;
        if (sim.y > GROUND_Y) {
          sim.y = GROUND_Y;
          sim.vy = 0;
        }

        // Spawn obstacles & sparks
        sim.spawnTimer -= dt;
        if (sim.spawnTimer <= 0) {
          const allowDrone = sim.distance > 70;
          const r = Math.random();
          if (allowDrone && r < 0.32) {
            const droneHigh = Math.random() < 0.65;
            sim.obstacles.push({
              x: W + 30,
              y: droneHigh ? GROUND_Y - 58 : GROUND_Y - 34,
              w: 36,
              h: 22,
              kind: "drone",
            });
          } else if (r < 0.65) {
            sim.obstacles.push({ x: W + 30, y: GROUND_Y - 38, w: 20, h: 38, kind: "cactus" });
          } else {
            sim.obstacles.push({ x: W + 30, y: GROUND_Y - 42, w: 36, h: 42, kind: "cluster" });
          }

          if (Math.random() < 0.45) {
            sim.sparks.push({ x: W + 95, y: GROUND_Y - 78, collected: false });
          }

          const baseGap = Math.max(0.82, 1.48 - sim.distance * 0.0008);
          sim.spawnTimer = baseGap + Math.random() * 0.52;
        }

        // Dino hitbox (forgiving)
        const ducking = duckRef.current && sim.y >= GROUND_Y - 2;
        const dh = ducking ? 26 : 44;
        const dw = ducking ? 40 : 28;
        const dx1 = DINO_X - dw / 2 + 4;
        const dx2 = DINO_X + dw / 2 - 4;
        const dy1 = sim.y - dh + 4;
        const dy2 = sim.y - 2;

        // Obstacles
        for (let i = sim.obstacles.length - 1; i >= 0; i--) {
          const o = sim.obstacles[i];
          o.x -= speed * dt;
          if (o.x + o.w < -20) {
            sim.obstacles.splice(i, 1);
            continue;
          }
          if (dx2 > o.x + 3 && dx1 < o.x + o.w - 3 && dy2 > o.y + 3 && dy1 < o.y + o.h - 3) {
            endRun();
            break;
          }
        }

        // Bonus sparks (+25m)
        for (let i = sim.sparks.length - 1; i >= 0; i--) {
          const sp = sim.sparks[i];
          sp.x -= speed * dt;
          if (sp.x < -20 || sp.collected) {
            sim.sparks.splice(i, 1);
            continue;
          }
          if (Math.hypot(sp.x - DINO_X, sp.y - (sim.y - dh / 2)) < 26) {
            sp.collected = true;
            sim.distance += 25;
            playGameSound("merge", soundRef.current);
          }
        }
      } else if (phaseRef.current === "idle") {
        sim.scrollX += 90 * dt;
      }

      const pal = getSkyPalette(sim.distance);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, pal.top);
      sky.addColorStop(1, pal.bottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Sun / Moon & Stars
      if (pal.mode === "day") {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(W - 86, 62, 22, 0, Math.PI * 2);
        ctx.fill();
      } else if (pal.mode === "dusk") {
        ctx.fillStyle = "#fb923c";
        ctx.beginPath();
        ctx.arc(W - 86, 120, 26, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.arc(W - 86, 62, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.top;
        ctx.beginPath();
        ctx.arc(W - 78, 56, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        for (let i = 0; i < 16; i++) {
          ctx.fillRect((i * 47 + 20) % W, 18 + ((i * 29) % 110), 2, 2);
        }
      }

      // Ground
      ctx.fillStyle = pal.ground;
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.strokeStyle = pal.mode === "day" ? "#94a3b8" : "#64748b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      // Ground dashes
      ctx.fillStyle = pal.mode === "day" ? "#cbd5e1" : "#475569";
      const dashOff = ((sim.scrollX % 48) + 48) % 48;
      for (let x = -48; x < W + 48; x += 48) {
        ctx.fillRect(x - dashOff, GROUND_Y + 12, 18, 3);
        ctx.fillRect(x - dashOff + 24, GROUND_Y + 26, 10, 2);
      }

      // Sparks
      for (const sp of sim.sparks) {
        const pulse = 0.88 + Math.sin(now * 0.012) * 0.16;
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(3, -3);
        ctx.lineTo(10, 0);
        ctx.lineTo(3, 3);
        ctx.lineTo(0, 10);
        ctx.lineTo(-3, 3);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-3, -3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Obstacles
      for (const o of sim.obstacles) {
        if (o.kind === "drone") {
          ctx.fillStyle = pal.mode === "day" ? "#2563eb" : "#38bdf8";
          ctx.beginPath();
          ctx.roundRect(o.x, o.y + 4, o.w, o.h - 6, 7);
          ctx.fill();
          const wingY = Math.sin(now * 0.03) * 4;
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(o.x + 6, o.y - 2 + wingY, 10, 4);
          ctx.fillRect(o.x + o.w - 16, o.y - 2 - wingY, 10, 4);
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.arc(o.x + 8, o.y + 12, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pal.mode === "day" ? "#10b981" : "#34d399";
          if (o.kind === "cactus") {
            ctx.beginPath();
            ctx.roundRect(o.x + 5, o.y, 10, o.h, 5);
            ctx.roundRect(o.x, o.y + 10, 8, 12, 4);
            ctx.roundRect(o.x + 12, o.y + 14, 8, 10, 4);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.roundRect(o.x + 2, o.y + 8, 11, o.h - 8, 5);
            ctx.roundRect(o.x + 16, o.y, 12, o.h, 5);
            ctx.roundRect(o.x + 27, o.y + 14, 9, o.h - 14, 4);
            ctx.fill();
          }
        }
      }

      // Minimalist geometric Dino runner
      const ducking = duckRef.current && sim.y >= GROUND_Y - 2;
      const runStep = Math.floor(now / 90) % 2;
      ctx.save();
      ctx.translate(DINO_X, sim.y);
      ctx.fillStyle = pal.mode === "day" ? "#1e293b" : "#f8fafc";

      if (ducking) {
        ctx.beginPath();
        ctx.roundRect(-22, -24, 44, 18, 7);
        ctx.fill();
        // Eye
        ctx.fillStyle = pal.mode === "day" ? "#ffffff" : "#0f172a";
        ctx.fillRect(10, -20, 4, 4);
      } else {
        // Tail
        ctx.beginPath();
        ctx.moveTo(-12, -22);
        ctx.lineTo(-24, -30);
        ctx.lineTo(-10, -14);
        ctx.closePath();
        ctx.fill();
        // Body
        ctx.beginPath();
        ctx.roundRect(-14, -30, 26, 22, 6);
        ctx.fill();
        // Head
        ctx.beginPath();
        ctx.roundRect(-4, -46, 22, 18, 6);
        ctx.fill();
        // Eye
        ctx.fillStyle = pal.mode === "day" ? "#ffffff" : "#0f172a";
        ctx.fillRect(9, -41, 4, 4);
      }

      // Animated legs
      ctx.fillStyle = pal.mode === "day" ? "#1e293b" : "#f8fafc";
      const inAir = sim.y < GROUND_Y - 2;
      const l1 = inAir ? -8 : runStep === 0 ? -10 : -4;
      const l2 = inAir ? -8 : runStep === 1 ? -10 : -4;
      ctx.fillRect(-10, l1, 6, Math.abs(l1));
      ctx.fillRect(4, l2, 6, Math.abs(l2));
      ctx.restore();

      // Distance counter
      ctx.fillStyle = pal.ink;
      ctx.font = "800 18px ui-monospace, monospace";
      ctx.textAlign = "right";
      ctx.fillText(`${Math.floor(sim.distance)} m`, W - 18, 30);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex w-full max-w-[560px] flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-4 py-2.5 shadow-soft">
        <div className="flex items-center gap-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Distance
            </div>
            <div className="font-mono text-lg font-bold leading-tight text-foreground tabular-nums">
              {meters} m
            </div>
          </div>
          <div className="hidden sm:block">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Session Best
            </div>
            <div className="inline-flex items-center gap-1 font-mono text-lg font-bold leading-tight text-primary tabular-nums">
              <Trophy className="size-3.5 text-amber-500" />
              {bestLocal} m
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold capitalize text-foreground">
          {skyMode === "day" ? (
            <Sun className="size-3.5 text-amber-500" />
          ) : skyMode === "dusk" ? (
            <Sunrise className="size-3.5 text-orange-500" />
          ) : (
            <Moon className="size-3.5 text-sky-400" />
          )}
          {skyMode}
        </span>
      </div>

      <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-sky-50 shadow-lift">
        <canvas
          ref={canvasRef}
          onPointerDown={jump}
          className="block aspect-[560/280] w-full touch-none select-none cursor-pointer"
        />

        {phase === "idle" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/35 p-5 text-center backdrop-blur-[1px]">
            <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-border bg-card/95 px-6 py-4 shadow-soft">
              <h3 className="text-xl font-bold text-foreground">Dino Dash</h3>
              <p className="text-xs text-muted-foreground">
                Tap/Space to jump · Duck under drones · Day/Night cycle every 250m
              </p>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
              >
                <Play className="size-4 fill-current" />
                Start Run
              </button>
            </div>
          </div>
        ) : null}

        {phase === "gameover" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/55 p-5 text-center backdrop-blur-[2px]">
            <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-border bg-card px-7 py-5 shadow-lift">
              <span className="text-xs font-bold uppercase tracking-wide text-rose-500">
                Tripped!
              </span>
              <div className="font-mono text-3xl font-extrabold text-foreground tabular-nums">
                {meters} m
              </div>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
              >
                <RotateCcw className="size-4" />
                Run Again
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Tactile Jump / Duck Buttons for Touch Devices */}
      <div className="grid w-full grid-cols-2 gap-2.5 sm:hidden">
        <button
          type="button"
          onPointerDown={() => {
            duckRef.current = true;
          }}
          onPointerUp={() => {
            duckRef.current = false;
          }}
          onPointerCancel={() => {
            duckRef.current = false;
          }}
          onPointerLeave={() => {
            duckRef.current = false;
          }}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card text-sm font-semibold text-foreground active:bg-muted cursor-pointer"
        >
          <ArrowDown className="size-4" />
          Hold Duck
        </button>
        <button
          type="button"
          onPointerDown={jump}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground active:brightness-95 cursor-pointer"
        >
          <ArrowUp className="size-4" />
          Jump
        </button>
      </div>
    </div>
  );
}
