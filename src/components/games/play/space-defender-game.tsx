import { useCallback, useEffect, useRef, useState } from "react";
import { Crosshair, Heart, Play, RotateCcw, Shield, Zap } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Phase = "idle" | "playing" | "gameover";
type EnemyKind = "scout" | "zigzag" | "armored";
type DropKind = "rapid" | "shield";

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  enemy: boolean;
}

interface Enemy {
  x: number;
  y: number;
  baseX: number;
  vy: number;
  hp: number;
  maxHp: number;
  kind: EnemyKind;
  phase: number;
  fireCd: number;
}

interface Drop {
  x: number;
  y: number;
  vy: number;
  kind: DropKind;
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

interface Star {
  x: number;
  y: number;
  speed: number;
  r: number;
  alpha: number;
}

const W = 440;
const H = 540;
const PLAYER_Y = H - 56;

const INITIAL_STARS: Star[] = Array.from({ length: 56 }, (_, i) => ({
  x: ((i * 79) % W) + Math.random() * 12,
  y: ((i * 97) % H) + Math.random() * 12,
  speed: 22 + (i % 4) * 18,
  r: 0.9 + (i % 3) * 0.65,
  alpha: 0.25 + (i % 5) * 0.14,
}));

export function SpaceDefenderGame({ soundEnabled, onRecordScore, onRecordPlay }: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  const recordScoreRef = useRef(onRecordScore);
  const recordPlayRef = useRef(onRecordPlay);

  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [lives, setLives] = useState(3);
  const [autoFire, setAutoFire] = useState(true);
  const [shieldActive, setShieldActive] = useState(false);
  const [rapidSec, setRapidSec] = useState(0);

  const phaseRef = useRef<Phase>("idle");
  const autoFireRef = useRef(autoFire);
  const keysRef = useRef({ left: false, right: false, fire: false });

  const simRef = useRef<{
    playerX: number;
    bullets: Bullet[];
    enemies: Enemy[];
    drops: Drop[];
    particles: Particle[];
    stars: Star[];
    score: number;
    wave: number;
    lives: number;
    shield: boolean;
    rapidUntil: number;
    lastRapidSec: number;
    invulnUntil: number;
    fireCd: number;
    toSpawn: number;
    spawnCd: number;
    waveBannerUntil: number;
    lastFrame: number;
    shake: number;
  }>({
    playerX: W / 2,
    bullets: [],
    enemies: [],
    drops: [],
    particles: [],
    stars: INITIAL_STARS.map((s) => ({ ...s })),
    score: 0,
    wave: 1,
    lives: 3,
    shield: false,
    rapidUntil: 0,
    lastRapidSec: 0,
    invulnUntil: 0,
    fireCd: 0,
    toSpawn: 6,
    spawnCd: 0.4,
    waveBannerUntil: 0,
    lastFrame: 0,
    shake: 0,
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
  useEffect(() => {
    autoFireRef.current = autoFire;
  }, [autoFire]);

  const startGame = useCallback(() => {
    const sim = simRef.current;
    sim.playerX = W / 2;
    sim.bullets = [];
    sim.enemies = [];
    sim.drops = [];
    sim.particles = [];
    sim.score = 0;
    sim.wave = 1;
    sim.lives = 3;
    sim.shield = false;
    sim.rapidUntil = 0;
    sim.lastRapidSec = 0;
    sim.invulnUntil = 0;
    sim.fireCd = 0;
    sim.toSpawn = 7;
    sim.spawnCd = 0.25;
    sim.waveBannerUntil = performance.now() + 1300;
    sim.lastFrame = performance.now();
    sim.shake = 0;

    setScore(0);
    setWave(1);
    setLives(3);
    setShieldActive(false);
    setRapidSec(0);
    setPhase("playing");
    phaseRef.current = "playing";
    playGameSound("click", soundRef.current);
  }, []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "arrowleft" || k === "a") keysRef.current.left = true;
      if (k === "arrowright" || k === "d") keysRef.current.right = true;
      if (k === " ") {
        if (phaseRef.current !== "playing") startGame();
        else keysRef.current.fire = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") keysRef.current.left = false;
      if (k === "arrowright" || k === "d") keysRef.current.right = false;
      if (k === " ") keysRef.current.fire = false;
    };
    window.addEventListener("keydown", onDown, { passive: false });
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [startGame]);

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

    const burst = (x: number, y: number, color: string, count = 10) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        simRef.current.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.4 + Math.random() * 0.25,
          maxLife: 0.65,
          color,
        });
      }
    };

    const damagePlayer = (now: number) => {
      const sim = simRef.current;
      if (now < sim.invulnUntil) return;
      if (sim.shield) {
        sim.shield = false;
        setShieldActive(false);
        sim.invulnUntil = now + 900;
        burst(sim.playerX, PLAYER_Y, "#38bdf8", 16);
        playGameSound("strike", soundRef.current);
        return;
      }
      sim.lives -= 1;
      setLives(sim.lives);
      sim.shake = 10;
      sim.invulnUntil = now + 1300;
      burst(sim.playerX, PLAYER_Y, "#fb7185", 18);

      if (sim.lives <= 0) {
        phaseRef.current = "gameover";
        setPhase("gameover");
        playGameSound("lose", soundRef.current);
        recordPlayRef.current();
        if (sim.score > 0) recordScoreRef.current(sim.score, "desc");
      } else {
        playGameSound("error", soundRef.current);
      }
    };

    const spawnEnemy = () => {
      const sim = simRef.current;
      const roll = Math.random();
      const kind: EnemyKind =
        sim.wave >= 2 && roll < 0.22 ? "armored" : roll < 0.56 ? "zigzag" : "scout";
      const x = 36 + Math.random() * (W - 72);
      const speedBoost = 1 + (sim.wave - 1) * 0.08;
      sim.enemies.push({
        x,
        baseX: x,
        y: -26,
        vy: (kind === "scout" ? 115 : kind === "zigzag" ? 88 : 60) * speedBoost,
        hp: kind === "armored" ? 3 : 1,
        maxHp: kind === "armored" ? 3 : 1,
        kind,
        phase: Math.random() * Math.PI * 2,
        fireCd: 1.4 + Math.random() * 1.8,
      });
    };

    const loop = (now: number) => {
      const sim = simRef.current;
      const dt = Math.min(0.033, Math.max(0, (now - (sim.lastFrame || now)) / 1000));
      sim.lastFrame = now;

      // Twinkling starfield scroll
      for (const s of sim.stars) {
        s.y += s.speed * (phaseRef.current === "playing" ? 1.5 : 0.6) * dt;
        if (s.y > H + 4) {
          s.y = -4;
          s.x = Math.random() * W;
        }
      }

      if (phaseRef.current === "playing") {
        // Horizontal movement
        const moveSpeed = 340;
        if (keysRef.current.left) sim.playerX -= moveSpeed * dt;
        if (keysRef.current.right) sim.playerX += moveSpeed * dt;
        sim.playerX = Math.max(24, Math.min(W - 24, sim.playerX));

        // Rapid fire countdown
        const rapidLeft = sim.rapidUntil > now ? Math.ceil((sim.rapidUntil - now) / 1000) : 0;
        if (rapidLeft !== sim.lastRapidSec) {
          sim.lastRapidSec = rapidLeft;
          setRapidSec(rapidLeft);
        }

        // Player firing
        sim.fireCd -= dt;
        const shouldFire = autoFireRef.current || keysRef.current.fire;
        if (shouldFire && sim.fireCd <= 0) {
          if (rapidLeft > 0) {
            sim.bullets.push(
              { x: sim.playerX - 10, y: PLAYER_Y - 16, vx: 0, vy: -520, enemy: false },
              { x: sim.playerX + 10, y: PLAYER_Y - 16, vx: 0, vy: -520, enemy: false },
            );
            sim.fireCd = 0.14;
          } else {
            sim.bullets.push({ x: sim.playerX, y: PLAYER_Y - 18, vx: 0, vy: -480, enemy: false });
            sim.fireCd = 0.21;
          }
          playGameSound("click", soundRef.current);
        }

        // Enemy spawning
        if (sim.toSpawn > 0) {
          sim.spawnCd -= dt;
          if (sim.spawnCd <= 0) {
            spawnEnemy();
            sim.toSpawn -= 1;
            sim.spawnCd = Math.max(0.35, 0.92 - sim.wave * 0.06);
          }
        } else if (sim.enemies.length === 0) {
          sim.wave += 1;
          sim.score += 100;
          sim.toSpawn = 6 + sim.wave * 2;
          sim.spawnCd = 0.65;
          sim.waveBannerUntil = now + 1500;
          setWave(sim.wave);
          setScore(sim.score);
          playGameSound("win", soundRef.current);
        }

        // Update bullets
        for (let i = sim.bullets.length - 1; i >= 0; i--) {
          const b = sim.bullets[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y < -16 || b.y > H + 16) {
            sim.bullets.splice(i, 1);
            continue;
          }

          if (b.enemy) {
            if (Math.hypot(b.x - sim.playerX, b.y - PLAYER_Y) < 19) {
              sim.bullets.splice(i, 1);
              damagePlayer(now);
            }
          } else {
            for (let j = sim.enemies.length - 1; j >= 0; j--) {
              const e = sim.enemies[j];
              const rad = e.kind === "armored" ? 21 : 16;
              if (Math.hypot(b.x - e.x, b.y - e.y) < rad) {
                sim.bullets.splice(i, 1);
                e.hp -= 1;
                if (e.hp <= 0) {
                  sim.enemies.splice(j, 1);
                  const pts = e.kind === "armored" ? 50 : e.kind === "zigzag" ? 25 : 15;
                  sim.score += pts;
                  setScore(sim.score);
                  const col =
                    e.kind === "armored" ? "#facc15" : e.kind === "zigzag" ? "#a78bfa" : "#fb7185";
                  burst(e.x, e.y, col, 14);
                  playGameSound("capture", soundRef.current);
                  if (Math.random() < 0.14) {
                    sim.drops.push({
                      x: e.x,
                      y: e.y,
                      vy: 96,
                      kind: Math.random() < 0.55 ? "rapid" : "shield",
                    });
                  }
                } else {
                  burst(b.x, b.y, "#fde047", 5);
                  playGameSound("strike", soundRef.current);
                }
                break;
              }
            }
          }
        }

        // Update enemies
        for (let i = sim.enemies.length - 1; i >= 0; i--) {
          const e = sim.enemies[i];
          e.y += e.vy * dt;
          if (e.kind === "zigzag") {
            e.phase += dt * 3.4;
            e.x = Math.max(26, Math.min(W - 26, e.baseX + Math.sin(e.phase) * 44));
          }

          if (e.kind === "armored" || (sim.wave >= 3 && e.kind === "zigzag")) {
            e.fireCd -= dt;
            if (e.fireCd <= 0 && e.y > 40 && e.y < H - 180) {
              sim.bullets.push({ x: e.x, y: e.y + 18, vx: 0, vy: 215, enemy: true });
              e.fireCd = 2.1 + Math.random() * 1.4;
            }
          }

          if (Math.hypot(e.x - sim.playerX, e.y - PLAYER_Y) < 28) {
            sim.enemies.splice(i, 1);
            damagePlayer(now);
          } else if (e.y > H + 28) {
            sim.enemies.splice(i, 1);
          }
        }

        // Update power-up drops
        for (let i = sim.drops.length - 1; i >= 0; i--) {
          const d = sim.drops[i];
          d.y += d.vy * dt;
          if (Math.hypot(d.x - sim.playerX, d.y - PLAYER_Y) < 28) {
            if (d.kind === "rapid") {
              sim.rapidUntil = now + 8000;
            } else {
              sim.shield = true;
              setShieldActive(true);
            }
            sim.score += 20;
            setScore(sim.score);
            playGameSound("pocket", soundRef.current);
            sim.drops.splice(i, 1);
          } else if (d.y > H + 24) {
            sim.drops.splice(i, 1);
          }
        }
      }

      if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt * 28);
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) sim.particles.splice(i, 1);
      }

      // Render retro space canvas
      ctx.save();
      if (sim.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
      }

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#090d1f");
      bg.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Stars
      for (const s of sim.stars) {
        ctx.fillStyle = `rgba(224, 242, 254, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drops
      for (const d of sim.drops) {
        ctx.fillStyle = d.kind === "rapid" ? "#f59e0b" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(d.x, d.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 10px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.kind === "rapid" ? "⚡" : "S", d.x, d.y + 0.5);
      }

      // Enemies
      for (const e of sim.enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        if (e.kind === "scout") {
          ctx.fillStyle = "#fb7185";
          ctx.beginPath();
          ctx.moveTo(0, 15);
          ctx.lineTo(-14, -10);
          ctx.lineTo(0, -4);
          ctx.lineTo(14, -10);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ffe4e6";
          ctx.beginPath();
          ctx.arc(0, 1, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.kind === "zigzag") {
          ctx.fillStyle = "#a78bfa";
          ctx.beginPath();
          ctx.moveTo(0, 14);
          ctx.lineTo(-17, 0);
          ctx.lineTo(-9, -12);
          ctx.lineTo(9, -12);
          ctx.lineTo(17, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#312e81";
          ctx.beginPath();
          ctx.arc(0, -1, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = e.hp === 3 ? "#f59e0b" : e.hp === 2 ? "#fb923c" : "#ef4444";
          ctx.beginPath();
          ctx.roundRect(-20, -15, 40, 28, 8);
          ctx.fill();
          ctx.strokeStyle = "#fef3c7";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(-10, -4, 20, 8);
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(-7, -2, 14 * (e.hp / e.maxHp), 4);
        }
        ctx.restore();
      }

      // Bullets
      for (const b of sim.bullets) {
        if (b.enemy) {
          ctx.fillStyle = "#fb7185";
          ctx.beginPath();
          ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff1f2";
          ctx.beginPath();
          ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.roundRect(b.x - 2.5, b.y - 9, 5, 16, 2.5);
          ctx.fill();
          ctx.fillStyle = "#e0f2fe";
          ctx.fillRect(b.x - 1, b.y - 7, 2, 10);
        }
      }

      // Player Starfighter
      const blinking = now < sim.invulnUntil && Math.floor(now / 80) % 2 === 0;
      if (!blinking) {
        ctx.save();
        ctx.translate(sim.playerX, PLAYER_Y);

        // Thruster flame
        const flame = 8 + Math.sin(now * 0.04) * 3.5;
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.moveTo(-6, 13);
        ctx.lineTo(0, 14 + flame);
        ctx.lineTo(6, 13);
        ctx.closePath();
        ctx.fill();

        // Ship wings & fuselage
        ctx.fillStyle = "#2563eb";
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(-20, 14);
        ctx.lineTo(-6, 10);
        ctx.lineTo(6, 10);
        ctx.lineTo(20, 14);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(-8, 12);
        ctx.lineTo(8, 12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.ellipse(0, -1, 4, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        if (sim.shield) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Particles
      for (const pt of sim.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (phaseRef.current === "playing" && now < sim.waveBannerUntil) {
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.font = "800 22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`WAVE ${sim.wave}`, W / 2, H * 0.42);
      }

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const moveToClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    simRef.current.playerX = Math.max(24, Math.min(W - 24, x));
  };

  return (
    <div className="flex w-full max-w-[460px] flex-col items-center gap-3">
      {/* HUD */}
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
              Wave
            </div>
            <div className="font-mono text-lg font-bold leading-tight text-primary tabular-nums">
              {wave}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAutoFire((a) => !a);
              playGameSound("click", soundEnabled);
            }}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
              autoFire
                ? "border-primary/40 bg-primary-soft text-primary"
                : "border-border bg-muted text-muted-foreground"
            }`}
          >
            <Crosshair className="size-3" />
            Auto-Fire: {autoFire ? "ON" : "OFF"}
          </button>

          <div className="flex items-center gap-0.5" aria-label={`${lives} lives left`}>
            {Array.from({ length: lives }).map((_, i) => (
              <Heart key={i} className="size-4 fill-rose-500 text-rose-500" />
            ))}
          </div>
        </div>
      </div>

      {/* Active Power-up Badges */}
      {shieldActive || rapidSec > 0 ? (
        <div className="flex w-full items-center justify-center gap-2">
          {shieldActive ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
              <Shield className="size-3" /> Shield Ready
            </span>
          ) : null}
          {rapidSec > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Zap className="size-3" /> Twin Blaster {rapidSec}s
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Arena */}
      <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-lift">
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => {
            if (phaseRef.current === "playing") moveToClientX(e.clientX);
          }}
          onPointerDown={(e) => {
            if (phaseRef.current === "playing") {
              moveToClientX(e.clientX);
              keysRef.current.fire = true;
            }
          }}
          onPointerUp={() => {
            keysRef.current.fire = false;
          }}
          onPointerCancel={() => {
            keysRef.current.fire = false;
          }}
          className="block aspect-[440/540] w-full touch-none select-none cursor-crosshair"
        />

        {phase === "idle" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/65 p-6 text-center backdrop-blur-[2px]">
            <div className="rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold text-indigo-300">
              Space Defender
            </div>
            <h3 className="text-2xl font-bold text-white">Hold the starline</h3>
            <p className="max-w-xs text-xs text-slate-300">
              Drag horizontally to dodge enemy waves. Auto-Fire is ON for effortless one-thumb
              mobile play.
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:scale-105 cursor-pointer"
            >
              <Play className="size-4 fill-current" />
              Launch Fighter
            </button>
          </div>
        ) : null}

        {phase === "gameover" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/80 p-6 text-center backdrop-blur-xs">
            <span className="rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-300">
              Hull Breached
            </span>
            <div className="font-mono text-4xl font-extrabold text-white tabular-nums">
              {score} <span className="text-lg font-semibold text-sky-300">pts</span>
            </div>
            <p className="text-xs text-slate-300">Survived to Wave {wave}</p>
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
