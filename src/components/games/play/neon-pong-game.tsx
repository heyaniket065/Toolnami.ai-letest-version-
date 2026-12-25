import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Trophy, Users, Bot } from "lucide-react";
import type { GamePlayProps } from "@/lib/games-data";
import { playGameSound } from "@/lib/games-audio";

type Mode = "ai-easy" | "ai-smart" | "2p";
type Phase = "idle" | "playing" | "gameover";

const W = 540;
const H = 340;
const PADDLE_H = 74;
const PADDLE_W = 12;
const P1_X = 24;
const P2_X = W - 24;
const PUCK_R = 10;
const WIN_SCORE = 7;

export function NeonPongGame({ soundEnabled, onRecordWin, onRecordPlay }: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  const recordWinRef = useRef(onRecordWin);
  const recordPlayRef = useRef(onRecordPlay);

  const [mode, setMode] = useState<Mode>("ai-smart");
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState<{ p1: number; p2: number }>({ p1: 0, p2: 0 });
  const [winnerLabel, setWinnerLabel] = useState("");

  const modeRef = useRef<Mode>(mode);
  const phaseRef = useRef<Phase>("idle");
  const pointersRef = useRef<Map<number, "p1" | "p2">>(new Map());
  const keysRef = useRef<{ w: boolean; s: boolean; up: boolean; down: boolean }>({
    w: false,
    s: false,
    up: false,
    down: false,
  });

  const simRef = useRef<{
    p1Y: number;
    p2Y: number;
    px: number;
    py: number;
    vx: number;
    vy: number;
    trail: { x: number; y: number }[];
    s1: number;
    s2: number;
    serveUntil: number;
    lastFrame: number;
  }>({
    p1Y: H / 2,
    p2Y: H / 2,
    px: W / 2,
    py: H / 2,
    vx: 260,
    vy: 110,
    trail: [],
    s1: 0,
    s2: 0,
    serveUntil: 0,
    lastFrame: 0,
  });

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    recordWinRef.current = onRecordWin;
    recordPlayRef.current = onRecordPlay;
  }, [onRecordWin, onRecordPlay]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const serve = useCallback((dir: 1 | -1) => {
    const sim = simRef.current;
    sim.px = W / 2;
    sim.py = H / 2;
    sim.trail = [];
    const angle = (Math.random() - 0.5) * 0.7;
    const speed = 285;
    sim.vx = Math.cos(angle) * speed * dir;
    sim.vy = Math.sin(angle) * speed;
    sim.serveUntil = performance.now() + 550;
  }, []);

  const startMatch = useCallback(
    (nextMode?: Mode) => {
      if (nextMode) {
        setMode(nextMode);
        modeRef.current = nextMode;
      }
      const sim = simRef.current;
      sim.p1Y = H / 2;
      sim.p2Y = H / 2;
      sim.s1 = 0;
      sim.s2 = 0;
      sim.lastFrame = performance.now();
      setScore({ p1: 0, p2: 0 });
      setWinnerLabel("");
      serve(Math.random() < 0.5 ? 1 : -1);
      setPhase("playing");
      phaseRef.current = "playing";
      playGameSound("click", soundRef.current);
    },
    [serve],
  );

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown"].includes(k)) e.preventDefault();
      if (k === "w") keysRef.current.w = true;
      if (k === "s") keysRef.current.s = true;
      if (k === "arrowup") keysRef.current.up = true;
      if (k === "arrowdown") keysRef.current.down = true;
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w") keysRef.current.w = false;
      if (k === "s") keysRef.current.s = false;
      if (k === "arrowup") keysRef.current.up = false;
      if (k === "arrowdown") keysRef.current.down = false;
    };
    window.addEventListener("keydown", onDown, { passive: false });
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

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

    const clampPaddle = (y: number) =>
      Math.max(PADDLE_H / 2 + 8, Math.min(H - PADDLE_H / 2 - 8, y));

    const finishMatch = (p1Won: boolean) => {
      phaseRef.current = "gameover";
      setPhase("gameover");
      const m = modeRef.current;
      const label =
        m === "2p"
          ? p1Won
            ? "Blue Player Wins!"
            : "Amber Player Wins!"
          : p1Won
            ? "You Win!"
            : "AI Wins!";
      setWinnerLabel(label);
      recordPlayRef.current();
      if (p1Won || m === "2p") {
        recordWinRef.current();
        playGameSound("win", soundRef.current);
      } else {
        playGameSound("lose", soundRef.current);
      }
    };

    const loop = (now: number) => {
      const sim = simRef.current;
      const dt = Math.min(0.033, Math.max(0, (now - (sim.lastFrame || now)) / 1000));
      sim.lastFrame = now;

      if (phaseRef.current === "playing") {
        const keySpeed = 360;
        const m = modeRef.current;

        // Player 1 keyboard
        if (keysRef.current.w || (m !== "2p" && keysRef.current.up)) sim.p1Y -= keySpeed * dt;
        if (keysRef.current.s || (m !== "2p" && keysRef.current.down)) sim.p1Y += keySpeed * dt;

        // Player 2 keyboard or AI
        if (m === "2p") {
          if (keysRef.current.up) sim.p2Y -= keySpeed * dt;
          if (keysRef.current.down) sim.p2Y += keySpeed * dt;
        } else {
          const aiSpeed = m === "ai-smart" ? 275 : 175;
          const targetY = sim.vx > 0 ? sim.py : H / 2;
          const diff = targetY - sim.p2Y;
          const deadzone = m === "ai-smart" ? 5 : 16;
          if (Math.abs(diff) > deadzone) {
            sim.p2Y += Math.sign(diff) * Math.min(Math.abs(diff), aiSpeed * dt);
          }
        }

        sim.p1Y = clampPaddle(sim.p1Y);
        sim.p2Y = clampPaddle(sim.p2Y);

        if (now >= sim.serveUntil) {
          sim.px += sim.vx * dt;
          sim.py += sim.vy * dt;

          sim.trail.push({ x: sim.px, y: sim.py });
          if (sim.trail.length > 10) sim.trail.shift();

          // Top/Bottom walls
          if (sim.py - PUCK_R < 6) {
            sim.py = 6 + PUCK_R;
            sim.vy = Math.abs(sim.vy);
            playGameSound("click", soundRef.current);
          } else if (sim.py + PUCK_R > H - 6) {
            sim.py = H - 6 - PUCK_R;
            sim.vy = -Math.abs(sim.vy);
            playGameSound("click", soundRef.current);
          }

          // Paddle 1 hit
          if (
            sim.vx < 0 &&
            sim.px - PUCK_R <= P1_X + PADDLE_W / 2 &&
            sim.px + PUCK_R >= P1_X - PADDLE_W / 2 &&
            Math.abs(sim.py - sim.p1Y) <= PADDLE_H / 2 + PUCK_R
          ) {
            const rel = (sim.py - sim.p1Y) / (PADDLE_H / 2);
            const speed = Math.min(540, Math.hypot(sim.vx, sim.vy) * 1.07);
            const angle = rel * 0.92;
            sim.vx = Math.cos(angle) * speed;
            sim.vy = Math.sin(angle) * speed;
            sim.px = P1_X + PADDLE_W / 2 + PUCK_R + 1;
            playGameSound("strike", soundRef.current);
          }

          // Paddle 2 hit
          if (
            sim.vx > 0 &&
            sim.px + PUCK_R >= P2_X - PADDLE_W / 2 &&
            sim.px - PUCK_R <= P2_X + PADDLE_W / 2 &&
            Math.abs(sim.py - sim.p2Y) <= PADDLE_H / 2 + PUCK_R
          ) {
            const rel = (sim.py - sim.p2Y) / (PADDLE_H / 2);
            const speed = Math.min(540, Math.hypot(sim.vx, sim.vy) * 1.07);
            const angle = rel * 0.92;
            sim.vx = -Math.cos(angle) * speed;
            sim.vy = Math.sin(angle) * speed;
            sim.px = P2_X - PADDLE_W / 2 - PUCK_R - 1;
            playGameSound("strike", soundRef.current);
          }

          // Goals
          if (sim.px < -16) {
            sim.s2 += 1;
            setScore({ p1: sim.s1, p2: sim.s2 });
            playGameSound("pocket", soundRef.current);
            if (sim.s2 >= WIN_SCORE) finishMatch(false);
            else serve(-1);
          } else if (sim.px > W + 16) {
            sim.s1 += 1;
            setScore({ p1: sim.s1, p2: sim.s2 });
            playGameSound("pocket", soundRef.current);
            if (sim.s1 >= WIN_SCORE) finishMatch(true);
            else serve(1);
          }
        }
      }

      // Render Neon Air Hockey Rink
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#0b1220");
      bg.addColorStop(0.5, "#0f172a");
      bg.addColorStop(1, "#0b1220");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Court border
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, W - 4, H - 4);

      // Center line & circle
      ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 6);
      ctx.lineTo(W / 2, H - 6);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 48, 0, Math.PI * 2);
      ctx.stroke();

      // Goal zone glows
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fillRect(0, H * 0.2, 8, H * 0.6);
      ctx.fillStyle = "rgba(250, 204, 21, 0.14)";
      ctx.fillRect(W - 8, H * 0.2, 8, H * 0.6);

      // Background scores
      ctx.fillStyle = "rgba(226, 232, 240, 0.14)";
      ctx.font = "800 72px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(sim.s1), W * 0.28, H / 2);
      ctx.fillText(String(sim.s2), W * 0.72, H / 2);

      // Puck trail
      for (let i = 0; i < sim.trail.length; i++) {
        const pt = sim.trail[i];
        const ratio = (i + 1) / sim.trail.length;
        ctx.fillStyle = `rgba(56, 189, 248, ${ratio * 0.35})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, PUCK_R * ratio, 0, Math.PI * 2);
        ctx.fill();
      }

      // Paddles
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(P1_X - PADDLE_W / 2, sim.p1Y - PADDLE_H / 2, PADDLE_W, PADDLE_H, 6);
      ctx.fill();
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(P1_X - 2, sim.p1Y - PADDLE_H / 2 + 8, 4, PADDLE_H - 16);

      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.roundRect(P2_X - PADDLE_W / 2, sim.p2Y - PADDLE_H / 2, PADDLE_W, PADDLE_H, 6);
      ctx.fill();
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(P2_X - 2, sim.p2Y - PADDLE_H / 2 + 8, 4, PADDLE_H - 16);

      // Puck
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(sim.px, sim.py, PUCK_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [serve]);

  const applyPointer = (pointerId: number, clientX: number, clientY: number, isDown: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;

    if (isDown) {
      const side: "p1" | "p2" = modeRef.current === "2p" && x > W / 2 ? "p2" : "p1";
      pointersRef.current.set(pointerId, side);
    }

    const assigned = pointersRef.current.get(pointerId);
    if (!assigned) return;
    const clamped = Math.max(PADDLE_H / 2 + 8, Math.min(H - PADDLE_H / 2 - 8, y));
    if (assigned === "p1") simRef.current.p1Y = clamped;
    else simRef.current.p2Y = clamped;
  };

  return (
    <div className="flex w-full max-w-[560px] flex-col items-center gap-3">
      {/* Mode Selector */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2 shadow-soft">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: "ai-easy", label: "vs Easy AI", icon: Bot },
              { id: "ai-smart", label: "vs Smart AI", icon: Bot },
              { id: "2p", label: "2P Split Touch", icon: Users },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => startMatch(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 px-2 font-mono text-sm font-bold tabular-nums">
          <span className="text-sky-600 dark:text-sky-400">{score.p1}</span>
          <span className="text-muted-foreground">—</span>
          <span className="text-amber-600 dark:text-amber-400">{score.p2}</span>
        </div>
      </div>

      {/* Arena */}
      <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-lift">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            if (phaseRef.current === "playing")
              applyPointer(e.pointerId, e.clientX, e.clientY, true);
          }}
          onPointerMove={(e) => {
            if (phaseRef.current === "playing")
              applyPointer(e.pointerId, e.clientX, e.clientY, false);
          }}
          onPointerUp={(e) => {
            pointersRef.current.delete(e.pointerId);
          }}
          onPointerCancel={(e) => {
            pointersRef.current.delete(e.pointerId);
          }}
          className="block aspect-[540/340] w-full touch-none select-none cursor-ns-resize"
        />

        {phase === "idle" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/65 p-6 text-center backdrop-blur-[2px]">
            <h3 className="text-2xl font-bold text-white">Air Hockey / Neon Pong</h3>
            <p className="max-w-xs text-xs text-slate-300">
              First to {WIN_SCORE} goals wins. Drag left/right halves simultaneously in 2P Split
              Touch mode!
            </p>
            <button
              type="button"
              onClick={() => startMatch()}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft hover:brightness-110 cursor-pointer"
            >
              <Play className="size-4 fill-current" />
              Start Duel
            </button>
          </div>
        ) : null}

        {phase === "gameover" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/80 p-6 text-center backdrop-blur-xs">
            <Trophy className="size-8 text-amber-400" />
            <h3 className="text-2xl font-bold text-white">{winnerLabel}</h3>
            <div className="font-mono text-2xl font-bold text-sky-300 tabular-nums">
              {score.p1} — {score.p2}
            </div>
            <button
              type="button"
              onClick={() => startMatch()}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="size-4" />
              Rematch
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
