import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, Play, RotateCcw, Sparkles } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Phase = "idle" | "playing" | "gameover";
type PowerKind = "wide" | "multi" | "life";

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  stuck: boolean;
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
}

interface PowerUp {
  x: number;
  y: number;
  vy: number;
  kind: PowerKind;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

const W = 440;
const H = 520;
const BASE_PADDLE_W = 88;
const PADDLE_H = 14;
const PADDLE_Y = H - 36;
const BALL_R = 7;

const ROW_COLORS = ["#f43f5e", "#f97316", "#facc15", "#10b981", "#3b82f6", "#8b5cf6"];

function buildBricks(level: number): Brick[] {
  const cols = 8;
  const rows = Math.min(6, 4 + (level > 1 ? 1 : 0) + (level > 3 ? 1 : 0));
  const gap = 6;
  const sidePad = 18;
  const bw = (W - sidePad * 2 - gap * (cols - 1)) / cols;
  const bh = 20;
  const topPad = 52;
  const bricks: Brick[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Alternate clean architectural cutouts on higher levels
      if (level % 3 === 2 && (c === 3 || c === 4) && r === rows - 1) continue;
      if (level % 3 === 0 && (r + c) % 4 === 0 && r > 0 && r < rows - 1) continue;

      const armored = (level >= 2 && r === 0) || (level >= 3 && r === 1 && c % 2 === 0);
      bricks.push({
        x: sidePad + c * (bw + gap),
        y: topPad + r * (bh + gap),
        w: bw,
        h: bh,
        hp: armored ? 2 : 1,
        maxHp: armored ? 2 : 1,
        color: ROW_COLORS[r % ROW_COLORS.length],
      });
    }
  }
  return bricks;
}

export function BlockBreakerGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  const recordScoreRef = useRef(onRecordScore);
  const recordPlayRef = useRef(onRecordPlay);

  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [wideTimeLeft, setWideTimeLeft] = useState(0);

  const phaseRef = useRef<Phase>("idle");
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  const simRef = useRef<{
    paddleX: number;
    paddleW: number;
    wideUntil: number;
    balls: Ball[];
    bricks: Brick[];
    powers: PowerUp[];
    particles: Particle[];
    score: number;
    lives: number;
    level: number;
    lastFrame: number;
    lastWideSec: number;
  }>({
    paddleX: W / 2,
    paddleW: BASE_PADDLE_W,
    wideUntil: 0,
    balls: [{ x: W / 2, y: PADDLE_Y - BALL_R - 2, vx: 0, vy: 0, r: BALL_R, stuck: true }],
    bricks: buildBricks(1),
    powers: [],
    particles: [],
    score: 0,
    lives: 3,
    level: 1,
    lastFrame: 0,
    lastWideSec: 0,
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

  const launchStuckBalls = useCallback(() => {
    const sim = simRef.current;
    let launched = false;
    for (const b of sim.balls) {
      if (b.stuck) {
        const speed = 320 + (sim.level - 1) * 28;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.55;
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        b.stuck = false;
        launched = true;
      }
    }
    if (launched) playGameSound("strike", soundRef.current);
  }, []);

  const resetBallOnPaddle = useCallback(() => {
    const sim = simRef.current;
    sim.balls = [
      {
        x: sim.paddleX,
        y: PADDLE_Y - BALL_R - 2,
        vx: 0,
        vy: 0,
        r: BALL_R,
        stuck: true,
      },
    ];
  }, []);

  const startGame = useCallback(() => {
    const sim = simRef.current;
    sim.paddleX = W / 2;
    sim.paddleW = BASE_PADDLE_W;
    sim.wideUntil = 0;
    sim.score = 0;
    sim.lives = 3;
    sim.level = 1;
    sim.bricks = buildBricks(1);
    sim.powers = [];
    sim.particles = [];
    sim.lastWideSec = 0;
    sim.lastFrame = performance.now();
    resetBallOnPaddle();

    setScore(0);
    setLives(3);
    setLevel(1);
    setWideTimeLeft(0);
    setPhase("playing");
    phaseRef.current = "playing";
    playGameSound("click", soundRef.current);
  }, [resetBallOnPaddle]);

  // Keyboard bindings
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "arrowleft" || k === "a") keysRef.current.left = true;
      if (k === "arrowright" || k === "d") keysRef.current.right = true;
      if (k === " " || k === "enter") {
        if (phaseRef.current === "playing") launchStuckBalls();
        else startGame();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") keysRef.current.left = false;
      if (k === "arrowright" || k === "d") keysRef.current.right = false;
    };
    window.addEventListener("keydown", onDown, { passive: false });
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [launchStuckBalls, startGame]);

  // High-DPI animation loop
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

    const burst = (x: number, y: number, color: string) => {
      const arr = simRef.current.particles;
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 120;
        arr.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.42,
          maxLife: 0.42,
          color,
        });
      }
    };

    const loop = (now: number) => {
      const sim = simRef.current;
      const dt = Math.min(0.033, Math.max(0, (now - (sim.lastFrame || now)) / 1000));
      sim.lastFrame = now;

      if (phaseRef.current === "playing") {
        // Wide paddle expiry
        const remaining = sim.wideUntil > now ? Math.ceil((sim.wideUntil - now) / 1000) : 0;
        sim.paddleW = remaining > 0 ? BASE_PADDLE_W * 1.48 : BASE_PADDLE_W;
        if (remaining !== sim.lastWideSec) {
          sim.lastWideSec = remaining;
          setWideTimeLeft(remaining);
        }

        // Keyboard paddle movement
        const paddleSpeed = 420;
        if (keysRef.current.left) sim.paddleX -= paddleSpeed * dt;
        if (keysRef.current.right) sim.paddleX += paddleSpeed * dt;
        const half = sim.paddleW / 2;
        sim.paddleX = Math.max(half + 6, Math.min(W - half - 6, sim.paddleX));

        // Update balls
        for (let i = sim.balls.length - 1; i >= 0; i--) {
          const b = sim.balls[i];
          if (b.stuck) {
            b.x = sim.paddleX;
            b.y = PADDLE_Y - b.r - 2;
            continue;
          }

          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Wall bounces
          if (b.x - b.r < 0) {
            b.x = b.r;
            b.vx = Math.abs(b.vx);
            playGameSound("click", soundRef.current);
          } else if (b.x + b.r > W) {
            b.x = W - b.r;
            b.vx = -Math.abs(b.vx);
            playGameSound("click", soundRef.current);
          }
          if (b.y - b.r < 0) {
            b.y = b.r;
            b.vy = Math.abs(b.vy);
            playGameSound("click", soundRef.current);
          }

          // Paddle collision
          if (
            b.vy > 0 &&
            b.y + b.r >= PADDLE_Y &&
            b.y - b.r <= PADDLE_Y + PADDLE_H &&
            b.x >= sim.paddleX - half - 4 &&
            b.x <= sim.paddleX + half + 4
          ) {
            const rel = (b.x - sim.paddleX) / half;
            const speed = Math.min(520, Math.hypot(b.vx, b.vy) * 1.01);
            const bounceAngle = rel * (Math.PI / 3);
            b.vx = Math.sin(bounceAngle) * speed;
            b.vy = -Math.cos(bounceAngle) * speed;
            b.y = PADDLE_Y - b.r - 1;
            playGameSound("move", soundRef.current);
          }

          // Brick collision
          for (let j = sim.bricks.length - 1; j >= 0; j--) {
            const br = sim.bricks[j];
            const closestX = Math.max(br.x, Math.min(b.x, br.x + br.w));
            const closestY = Math.max(br.y, Math.min(b.y, br.y + br.h));
            const dx = b.x - closestX;
            const dy = b.y - closestY;
            if (dx * dx + dy * dy <= b.r * b.r) {
              const overlapX = Math.min(
                Math.abs(b.x + b.r - br.x),
                Math.abs(br.x + br.w - (b.x - b.r)),
              );
              const overlapY = Math.min(
                Math.abs(b.y + b.r - br.y),
                Math.abs(br.y + br.h - (b.y - b.r)),
              );
              if (overlapX < overlapY) b.vx = -b.vx;
              else b.vy = -b.vy;

              br.hp -= 1;
              burst(br.x + br.w / 2, br.y + br.h / 2, br.color);
              if (br.hp <= 0) {
                sim.bricks.splice(j, 1);
                sim.score += br.maxHp > 1 ? 25 : 10;
                setScore(sim.score);
                playGameSound("merge", soundRef.current);

                if (Math.random() < 0.22) {
                  const roll = Math.random();
                  const kind: PowerKind = roll < 0.48 ? "wide" : roll < 0.85 ? "multi" : "life";
                  sim.powers.push({
                    x: br.x + br.w / 2,
                    y: br.y + br.h / 2,
                    vy: 145,
                    kind,
                  });
                }
              } else {
                sim.score += 5;
                setScore(sim.score);
                playGameSound("strike", soundRef.current);
              }
              break;
            }
          }

          // Fell below bottom
          if (b.y - b.r > H) {
            sim.balls.splice(i, 1);
          }
        }

        // Handle losing a life
        if (sim.balls.length === 0) {
          sim.lives -= 1;
          setLives(sim.lives);
          if (sim.lives <= 0) {
            phaseRef.current = "gameover";
            setPhase("gameover");
            playGameSound("lose", soundRef.current);
            recordPlayRef.current();
            if (sim.score > 0) recordScoreRef.current(sim.score, "desc");
          } else {
            playGameSound("error", soundRef.current);
            resetBallOnPaddle();
          }
        }

        // Level clear
        if (sim.bricks.length === 0 && phaseRef.current === "playing") {
          sim.level += 1;
          sim.score += 150;
          setLevel(sim.level);
          setScore(sim.score);
          sim.bricks = buildBricks(sim.level);
          sim.powers = [];
          resetBallOnPaddle();
          playGameSound("win", soundRef.current);
        }

        // Update power-ups
        for (let i = sim.powers.length - 1; i >= 0; i--) {
          const p = sim.powers[i];
          p.y += p.vy * dt;
          if (
            p.y + 12 >= PADDLE_Y &&
            p.y - 12 <= PADDLE_Y + PADDLE_H &&
            Math.abs(p.x - sim.paddleX) <= sim.paddleW / 2 + 16
          ) {
            if (p.kind === "wide") {
              sim.wideUntil = now + 10000;
            } else if (p.kind === "life") {
              sim.lives = Math.min(5, sim.lives + 1);
              setLives(sim.lives);
            } else if (p.kind === "multi" && sim.balls.length > 0 && sim.balls.length < 6) {
              const src = sim.balls[0];
              const speed = Math.max(320, Math.hypot(src.vx, src.vy));
              sim.balls.push(
                {
                  x: src.x,
                  y: src.y,
                  vx: speed * 0.55,
                  vy: -Math.abs(speed * 0.83),
                  r: BALL_R,
                  stuck: false,
                },
                {
                  x: src.x,
                  y: src.y,
                  vx: -speed * 0.55,
                  vy: -Math.abs(speed * 0.83),
                  r: BALL_R,
                  stuck: false,
                },
              );
            }
            sim.score += 20;
            setScore(sim.score);
            playGameSound("pocket", soundRef.current);
            sim.powers.splice(i, 1);
          } else if (p.y > H + 20) {
            sim.powers.splice(i, 1);
          }
        }
      }

      // Particles
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) sim.particles.splice(i, 1);
      }

      // Render crisp ToolNami midnight arena
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0f172a");
      bg.addColorStop(1, "#172554");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Faint decorative arcs
      ctx.strokeStyle = "rgba(147, 197, 253, 0.08)";
      ctx.lineWidth = 1;
      for (let r = 80; r <= 360; r += 80) {
        ctx.beginPath();
        ctx.arc(W / 2, H + 20, r, Math.PI, 0);
        ctx.stroke();
      }

      // Bricks
      for (const br of sim.bricks) {
        ctx.fillStyle = br.color;
        ctx.beginPath();
        ctx.roundRect(br.x, br.y, br.w, br.h, 5);
        ctx.fill();

        // Gloss highlight
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.beginPath();
        ctx.roundRect(br.x + 2, br.y + 2, br.w - 4, br.h * 0.36, 3);
        ctx.fill();

        if (br.hp > 1) {
          ctx.strokeStyle = "#f8fafc";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(br.x + 1, br.y + 1, br.w - 2, br.h - 2, 5);
          ctx.stroke();
        }
      }

      // Power-ups
      for (const p of sim.powers) {
        const bgCol = p.kind === "wide" ? "#3b82f6" : p.kind === "multi" ? "#f59e0b" : "#ef4444";
        const label = p.kind === "wide" ? "W" : p.kind === "multi" ? "x3" : "+♥";
        ctx.fillStyle = bgCol;
        ctx.beginPath();
        ctx.roundRect(p.x - 16, p.y - 10, 32, 20, 10);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, p.x, p.y + 0.5);
      }

      // Paddle
      const pGrad = ctx.createLinearGradient(
        sim.paddleX - sim.paddleW / 2,
        PADDLE_Y,
        sim.paddleX + sim.paddleW / 2,
        PADDLE_Y,
      );
      if (sim.wideUntil > now) {
        pGrad.addColorStop(0, "#34d399");
        pGrad.addColorStop(1, "#38bdf8");
      } else {
        pGrad.addColorStop(0, "#38bdf8");
        pGrad.addColorStop(1, "#60a5fa");
      }
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(sim.paddleX - sim.paddleW / 2, PADDLE_Y, sim.paddleW, PADDLE_H, 7);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.roundRect(sim.paddleX - sim.paddleW / 2 + 5, PADDLE_Y + 2, sim.paddleW - 10, 4, 2);
      ctx.fill();

      // Balls
      for (const b of sim.balls) {
        const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.r * 2.2);
        g.addColorStop(0, "rgba(255,255,255,0.95)");
        g.addColorStop(0.5, "rgba(56,189,248,0.4)");
        g.addColorStop(1, "rgba(56,189,248,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles
      for (const pt of sim.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (phaseRef.current === "playing" && sim.balls.some((b) => b.stuck)) {
        ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
        ctx.font = "600 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Tap arena or press Space to launch", W / 2, H - 72);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [resetBallOnPaddle]);

  const movePaddleToClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const half = simRef.current.paddleW / 2;
    simRef.current.paddleX = Math.max(half + 6, Math.min(W - half - 6, x));
  };

  return (
    <div className="flex w-full max-w-[460px] flex-col items-center gap-3">
      {/* HUD */}
      <div className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-3.5 py-2.5 shadow-soft">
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
              Level
            </div>
            <div className="font-mono text-lg font-bold leading-tight text-primary tabular-nums">
              {level}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {wideTimeLeft > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Sparkles className="size-3" /> Wide {wideTimeLeft}s
            </span>
          ) : null}
          <div className="flex items-center gap-1" aria-label={`${lives} lives left`}>
            {Array.from({ length: lives }).map((_, i) => (
              <Heart key={i} className="size-4 fill-rose-500 text-rose-500" />
            ))}
          </div>
        </div>
      </div>

      {/* Canvas Arena */}
      <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-lift">
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => {
            if (phaseRef.current === "playing") movePaddleToClientX(e.clientX);
          }}
          onPointerDown={(e) => {
            if (phaseRef.current === "playing") {
              movePaddleToClientX(e.clientX);
              launchStuckBalls();
            }
          }}
          className="block aspect-[440/520] w-full touch-none select-none cursor-crosshair"
        />

        {phase === "idle" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/70 p-6 text-center backdrop-blur-[2px]">
            <div className="rounded-full bg-primary/20 px-3 py-1 text-xs font-bold text-sky-300">
              Block Breaker
            </div>
            <h3 className="text-2xl font-bold text-white">Smash every row</h3>
            <p className="max-w-xs text-xs text-slate-300">
              Catch falling power-ups: Wide Paddle (W), Multi-Ball (x3), and Extra Life (+♥).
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
            <p className="text-xs text-slate-300">Reached Level {level}</p>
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
    </div>
  );
}
