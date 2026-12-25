import { useCallback, useEffect, useRef, useState } from "react";
import { Award, Play, RotateCcw, Trophy } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Phase = "idle" | "playing" | "gameover";

interface Pipe {
  x: number;
  gapY: number;
  gapH: number;
  scored: boolean;
}

interface Puff {
  x: number;
  y: number;
  r: number;
  life: number;
}

const W = 420;
const H = 540;
const GROUND_H = 56;
const CLOUD_X = 112;
const GRAVITY = 1280;
const FLAP_VY = -405;
const PIPE_W = 62;

function getMedal(score: number): { label: string; className: string } | null {
  if (score >= 50) return { label: "Gold Cloud", className: "bg-amber-400 text-amber-950" };
  if (score >= 25) return { label: "Silver Cloud", className: "bg-slate-200 text-slate-800" };
  if (score >= 10) return { label: "Bronze Cloud", className: "bg-orange-300 text-orange-950" };
  return null;
}

export function FlappyCloudGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  const recordScoreRef = useRef(onRecordScore);
  const recordPlayRef = useRef(onRecordPlay);

  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [bestLocal, setBestLocal] = useState(0);

  const phaseRef = useRef<Phase>("idle");

  const simRef = useRef<{
    y: number;
    vy: number;
    pipes: Pipe[];
    puffs: Puff[];
    score: number;
    spawnTimer: number;
    scrollX: number;
    lastFrame: number;
    bonkedAt: number;
  }>({
    y: H * 0.42,
    vy: 0,
    pipes: [],
    puffs: [],
    score: 0,
    spawnTimer: 0.7,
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
    sim.y = H * 0.42;
    sim.vy = FLAP_VY * 0.65;
    sim.pipes = [];
    sim.puffs = [];
    sim.score = 0;
    sim.spawnTimer = 0.6;
    sim.lastFrame = performance.now();

    setScore(0);
    setPhase("playing");
    phaseRef.current = "playing";
    playGameSound("slide", soundRef.current);
  }, []);

  const flap = useCallback(() => {
    if (phaseRef.current === "idle") {
      startGame();
      return;
    }
    if (phaseRef.current === "gameover") {
      if (performance.now() - simRef.current.bonkedAt > 260) {
        startGame();
      }
      return;
    }
    const sim = simRef.current;
    sim.vy = FLAP_VY;
    for (let i = 0; i < 4; i++) {
      sim.puffs.push({
        x: CLOUD_X - 18 + Math.random() * 14,
        y: sim.y + 10 + Math.random() * 8,
        r: 4 + Math.random() * 4,
        life: 0.35 + Math.random() * 0.15,
      });
    }
    playGameSound("slide", soundRef.current);
  }, [startGame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener("keydown", onKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flap]);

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

    const endGame = () => {
      const sim = simRef.current;
      sim.bonkedAt = performance.now();
      phaseRef.current = "gameover";
      setPhase("gameover");
      playGameSound("lose", soundRef.current);
      setBestLocal((b) => Math.max(b, sim.score));
      recordPlayRef.current();
      if (sim.score > 0) recordScoreRef.current(sim.score, "desc");
    };

    const drawCloud = (cx: number, cy: number, tilt: number, sad: boolean) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      // Soft shadow beneath cloud
      ctx.fillStyle = "rgba(37, 99, 235, 0.18)";
      ctx.beginPath();
      ctx.ellipse(0, 12, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cloud body (crisp porcelain white)
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#bfdbfe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-13, 2, 12, 0, Math.PI * 2);
      ctx.arc(0, -6, 15, 0, Math.PI * 2);
      ctx.arc(14, 1, 12, 0, Math.PI * 2);
      ctx.roundRect(-18, 0, 36, 14, 7);
      ctx.fill();

      // Clean outer outline on top fluff
      ctx.strokeStyle = "#93c5fd";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-13, 2, 12, Math.PI * 0.65, Math.PI * 1.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -6, 15, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(14, 1, 12, Math.PI * 1.45, Math.PI * 0.35);
      ctx.stroke();

      // Eyes & rosy cheeks
      ctx.fillStyle = "#1e3a8a";
      if (sad) {
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("x", -4, 3);
        ctx.fillText("x", 9, 3);
      } else {
        ctx.beginPath();
        ctx.arc(-3, 0, 2.3, 0, Math.PI * 2);
        ctx.arc(9, 0, 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Friendly smile
        ctx.strokeStyle = "#1e3a8a";
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(3, 3, 4.2, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }

      // Rosy cheeks
      ctx.fillStyle = "rgba(244, 114, 182, 0.45)";
      ctx.beginPath();
      ctx.ellipse(-9, 4, 3.2, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(15, 4, 3.2, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawBackdropCloud = (x: number, y: number, s: number) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.68)";
      ctx.beginPath();
      ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
      ctx.arc(x + 18 * s, y - 6 * s, 20 * s, 0, Math.PI * 2);
      ctx.arc(x + 38 * s, y, 15 * s, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (now: number) => {
      const sim = simRef.current;
      const dt = Math.min(0.033, Math.max(0, (now - (sim.lastFrame || now)) / 1000));
      sim.lastFrame = now;

      const pipeSpeed = 165 + Math.min(95, sim.score * 2.2);

      if (phaseRef.current === "idle") {
        sim.y = H * 0.42 + Math.sin(now * 0.004) * 12;
        sim.scrollX += 48 * dt;
      } else if (phaseRef.current === "playing") {
        sim.scrollX += pipeSpeed * dt;
        sim.vy += GRAVITY * dt;
        sim.y += sim.vy * dt;

        sim.spawnTimer -= dt;
        if (sim.spawnTimer <= 0) {
          const gapH = Math.max(122, 156 - sim.score * 1.1);
          const minY = 92;
          const maxY = H - GROUND_H - gapH - 58;
          const gapY = minY + Math.random() * Math.max(40, maxY - minY);
          sim.pipes.push({ x: W + 24, gapY, gapH, scored: false });
          sim.spawnTimer = Math.max(1.28, 1.85 - sim.score * 0.012);
        }

        // Update pipes & check collisions
        for (let i = sim.pipes.length - 1; i >= 0; i--) {
          const p = sim.pipes[i];
          p.x -= pipeSpeed * dt;

          if (!p.scored && p.x + PIPE_W < CLOUD_X) {
            p.scored = true;
            sim.score += 1;
            setScore(sim.score);
            playGameSound("merge", soundRef.current);
          }

          // Forgiving hitbox
          const hitX = CLOUD_X + 14 > p.x + 2 && CLOUD_X - 14 < p.x + PIPE_W - 2;
          const hitY = sim.y - 11 < p.gapY || sim.y + 11 > p.gapY + p.gapH;
          if (hitX && hitY) {
            endGame();
            break;
          }

          if (p.x + PIPE_W < -20) sim.pipes.splice(i, 1);
        }

        if (sim.y + 13 >= H - GROUND_H || sim.y - 16 <= 0) {
          sim.y = Math.max(16, Math.min(H - GROUND_H - 13, sim.y));
          endGame();
        }
      }

      // Vapor puffs
      for (let i = sim.puffs.length - 1; i >= 0; i--) {
        const pf = sim.puffs[i];
        pf.x -= 65 * dt;
        pf.y += 28 * dt;
        pf.life -= dt;
        if (pf.life <= 0) sim.puffs.splice(i, 1);
      }

      // Sunlit ToolNami Blue-White Sky
      const sky = ctx.createLinearGradient(0, 0, 0, H - GROUND_H);
      sky.addColorStop(0, "#dbeafe");
      sky.addColorStop(0.55, "#eff6ff");
      sky.addColorStop(1, "#f8fafc");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Soft sun glow
      const sun = ctx.createRadialGradient(340, 88, 12, 340, 88, 90);
      sun.addColorStop(0, "rgba(254, 240, 138, 0.9)");
      sun.addColorStop(0.4, "rgba(253, 224, 71, 0.25)");
      sun.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(340, 88, 90, 0, Math.PI * 2);
      ctx.fill();

      // Parallax background clouds
      const ox = sim.scrollX * 0.22;
      drawBackdropCloud(((((80 - ox) % 520) + 520) % 520) - 60, 120, 0.9);
      drawBackdropCloud(((((290 - ox) % 520) + 520) % 520) - 60, 185, 0.72);
      drawBackdropCloud(((((460 - ox) % 520) + 520) % 520) - 60, 96, 0.65);

      // Glass-blue sky pillars
      for (const p of sim.pipes) {
        const grad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
        grad.addColorStop(0, "#2563eb");
        grad.addColorStop(0.35, "#3b82f6");
        grad.addColorStop(0.7, "#1d4ed8");
        grad.addColorStop(1, "#1e40af");

        // Top pillar
        ctx.fillStyle = grad;
        ctx.fillRect(p.x, 0, PIPE_W, p.gapY);
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(p.x + 8, 0, 10, p.gapY - 12);
        // Top cap
        ctx.fillStyle = "#1d4ed8";
        ctx.beginPath();
        ctx.roundRect(p.x - 5, p.gapY - 22, PIPE_W + 10, 22, 6);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(p.x + 2, p.gapY - 19, PIPE_W - 4, 4);

        // Bottom pillar
        const by = p.gapY + p.gapH;
        ctx.fillStyle = grad;
        ctx.fillRect(p.x, by, PIPE_W, H - GROUND_H - by);
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(p.x + 8, by + 12, 10, H - GROUND_H - by - 12);
        // Bottom cap
        ctx.fillStyle = "#1d4ed8";
        ctx.beginPath();
        ctx.roundRect(p.x - 5, by, PIPE_W + 10, 22, 6);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(p.x + 2, by + 3, PIPE_W - 4, 4);
      }

      // Puffs
      for (const pf of sim.puffs) {
        ctx.globalAlpha = Math.max(0, pf.life * 1.8);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Player cloud
      const tilt = phaseRef.current === "idle" ? 0 : Math.max(-0.42, Math.min(0.65, sim.vy / 650));
      drawCloud(CLOUD_X, sim.y, tilt, phaseRef.current === "gameover");

      // Ground horizon strip
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, H - GROUND_H, W, GROUND_H);
      ctx.fillStyle = "#93c5fd";
      ctx.fillRect(0, H - GROUND_H, W, 6);

      // Moving subtle diagonal ground stripes
      ctx.fillStyle = "#e0f2fe";
      const stripeW = 28;
      const offset = ((sim.scrollX % (stripeW * 2)) + stripeW * 2) % (stripeW * 2);
      for (let x = -stripeW * 2; x < W + stripeW * 2; x += stripeW * 2) {
        ctx.fillRect(x - offset, H - GROUND_H + 14, stripeW, 12);
      }

      // Live score pill on sky during active play
      if (phaseRef.current === "playing") {
        ctx.fillStyle = "#1e3a8a";
        ctx.font = "800 34px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(sim.score), W / 2, 58);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const medal = getMedal(score);

  return (
    <div className="flex w-full max-w-[440px] flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-4 py-2.5 shadow-soft">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Gates Cleared
          </div>
          <div className="font-mono text-lg font-bold leading-tight text-foreground tabular-nums">
            {score}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Session Best
          </div>
          <div className="inline-flex items-center gap-1 font-mono text-lg font-bold leading-tight text-primary tabular-nums">
            <Trophy className="size-3.5 text-amber-500" />
            {bestLocal}
          </div>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-sky-50 shadow-lift">
        <canvas
          ref={canvasRef}
          onPointerDown={flap}
          className="block aspect-[420/540] w-full touch-none select-none cursor-pointer"
        />

        {phase === "idle" ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-20 text-center">
            <div className="pointer-events-auto flex flex-col items-center gap-3 rounded-2xl border border-blue-200/80 bg-white/90 px-6 py-4 shadow-soft backdrop-blur-xs">
              <h3 className="text-xl font-bold text-slate-900">Flappy Cloud</h3>
              <p className="text-xs text-slate-600">Tap anywhere or press Space to float up</p>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft hover:brightness-110 cursor-pointer"
              >
                <Play className="size-4 fill-current" />
                Tap to Fly
              </button>
            </div>
          </div>
        ) : null}

        {phase === "gameover" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/45 p-6 text-center backdrop-blur-[2px]">
            <div className="flex w-full max-w-xs flex-col items-center gap-3 rounded-3xl border border-border bg-card p-6 shadow-lift">
              <span className="text-xs font-bold uppercase tracking-wide text-rose-500">
                Cloud Bonked!
              </span>
              <div className="font-mono text-4xl font-extrabold text-foreground tabular-nums">
                {score}
              </div>
              {medal ? (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${medal.className}`}
                >
                  <Award className="size-3.5" />
                  {medal.label}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">Clear 10 gates for Bronze</span>
              )}
              <button
                type="button"
                onClick={startGame}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
              >
                <RotateCcw className="size-4" />
                Fly Again
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
