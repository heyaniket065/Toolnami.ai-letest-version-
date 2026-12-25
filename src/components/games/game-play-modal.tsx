import { useEffect, useState } from "react";
import { ArrowLeft, RotateCcw, Volume2, VolumeX, Bell, BellRing, CheckCircle2 } from "lucide-react";
import type { GameDefinition, GamePlayProps, GameSlug } from "@/lib/games-data";
import { GameCover } from "./game-cover";
import { MiniChessGame } from "./play/mini-chess-game";
import { LudoGame } from "./play/ludo-game";
import { SnakesLaddersGame } from "./play/snakes-ladders-game";
import { CarromGame } from "./play/carrom-game";
import { CheckersGame } from "./play/checkers-game";
import { Connect4Game } from "./play/connect4-game";
import { TicTacToeGame } from "./play/tic-tac-toe-game";
import { Game2048 } from "./play/game-2048";
import { NeonSerpentGame } from "./play/neon-serpent-game";
import { BlockBreakerGame } from "./play/block-breaker-game";
import { FlappyCloudGame } from "./play/flappy-cloud-game";
import { SpaceDefenderGame } from "./play/space-defender-game";
import { NeonPongGame } from "./play/neon-pong-game";
import { DinoDashGame } from "./play/dino-dash-game";
import { ReflexStrikeGame } from "./play/reflex-strike-game";
import { WhackABugGame } from "./play/whack-a-bug-game";
import { SudokuGame } from "./play/sudoku-game";
import { MinesweeperGame } from "./play/minesweeper-game";
import { MemoryPulseGame } from "./play/memory-pulse-game";
import { CardFlipMatchGame } from "./play/card-flip-match-game";
import { TypingRushGame } from "./play/typing-rush-game";
import { Sliding15Game } from "./play/sliding-15-game";
import { MathBlitzGame } from "./play/math-blitz-game";
import { RpsArenaGame } from "./play/rps-arena-game";

interface GamePlayModalProps {
  game: GameDefinition;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onClose: () => void;
  onRecordWin: (slug: GameSlug) => void;
  onRecordScore: (slug: GameSlug, score: number, order?: "desc" | "asc") => void;
  onRecordPlay: (slug: GameSlug) => void;
  isNotified: boolean;
  onToggleNotify: (slug: GameSlug) => void;
}

function ActiveGameRenderer({ slug, props }: { slug: GameSlug; props: GamePlayProps }) {
  switch (slug) {
    case "mini-chess":
      return <MiniChessGame {...props} />;
    case "ludo-classic":
      return <LudoGame {...props} />;
    case "snakes-ladders":
      return <SnakesLaddersGame {...props} />;
    case "carrom-lite":
      return <CarromGame {...props} />;
    case "checkers":
      return <CheckersGame {...props} />;
    case "connect-4":
      return <Connect4Game {...props} />;
    case "tic-tac-toe":
      return <TicTacToeGame {...props} />;
    case "game-2048":
      return <Game2048 {...props} />;
    case "snake-classic":
      return <NeonSerpentGame {...props} />;
    case "brick-breaker":
      return <BlockBreakerGame {...props} />;
    case "sky-hop":
      return <FlappyCloudGame {...props} />;
    case "space-defender":
      return <SpaceDefenderGame {...props} />;
    case "pong-arena":
      return <NeonPongGame {...props} />;
    case "dino-runner":
      return <DinoDashGame {...props} />;
    case "reaction-timer":
      return <ReflexStrikeGame {...props} />;
    case "whack-a-mole":
      return <WhackABugGame {...props} />;
    case "sudoku-mini":
      return <SudokuGame {...props} />;
    case "minesweeper":
      return <MinesweeperGame {...props} />;
    case "memory-pulse":
      return <MemoryPulseGame {...props} />;
    case "memory-match":
      return <CardFlipMatchGame {...props} />;
    case "typing-sprint":
      return <TypingRushGame {...props} />;
    case "tile-15":
      return <Sliding15Game {...props} />;
    case "math-blitz":
      return <MathBlitzGame {...props} />;
    case "rps-arena":
      return <RpsArenaGame {...props} />;
    default:
      return null;
  }
}

export function GamePlayModal({
  game,
  soundEnabled,
  onToggleSound,
  onClose,
  onRecordWin,
  onRecordScore,
  onRecordPlay,
  isNotified,
  onToggleNotify,
}: GamePlayModalProps) {
  const [restartKey, setRestartKey] = useState(0);

  // Lock page scroll while modal is open so mobile touch gestures never drag the page
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const gameProps: GamePlayProps = {
    soundEnabled,
    onRecordWin: () => onRecordWin(game.slug),
    onRecordScore: (s, order) => onRecordScore(game.slug, s, order ?? game.scoreOrder ?? "desc"),
    onRecordPlay: () => onRecordPlay(game.slug),
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${game.title} — ToolNami Arcade`}
      className="fixed inset-0 z-[100] flex flex-col bg-background text-foreground overscroll-contain"
    >
      {/* Top Play Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 py-2.5 backdrop-blur-md sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          <span className="hidden sm:inline">Back to Arcade</span>
          <span className="sm:hidden">Arcade</span>
        </button>

        <div className="min-w-0 flex-1 text-center">
          <h2 className="truncate text-sm font-bold text-foreground sm:text-base">{game.title}</h2>
          <p className="hidden text-[11px] text-muted-foreground sm:block">
            {game.categoryLabel} · {game.players}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {game.playable ? (
            <button
              type="button"
              onClick={() => setRestartKey((k) => k + 1)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:text-sm whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="size-4" />
              <span className="hidden sm:inline">Restart</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? "Turn sound off" : "Turn sound on"}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm whitespace-nowrap cursor-pointer ${
              soundEnabled
                ? "border-primary/30 bg-primary-soft text-primary"
                : "border-border bg-background text-muted-foreground"
            }`}
          >
            {soundEnabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            <span className="hidden sm:inline">{soundEnabled ? "Sound On" : "Sound Off"}</span>
          </button>
        </div>
      </header>

      {/* Play Arena */}
      <main className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-6">
        {game.playable ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4">
            <ActiveGameRenderer key={restartKey} slug={game.slug} props={gameProps} />
            <p className="max-w-lg text-center text-xs text-muted-foreground">
              {game.controlsHint}
            </p>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-xl flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
            <div className="overflow-hidden rounded-2xl border border-border">
              <GameCover slug={game.slug} title={game.title} />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-accent-foreground font-bold">
                  Coming in Batch {game.batch}
                </span>
                <span>{game.categoryLabel}</span>
                <span>·</span>
                <span>{game.players}</span>
              </div>
              <h3 className="text-2xl font-bold text-foreground">{game.title}</h3>
              <p className="text-sm text-muted-foreground">{game.tagline}</p>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <h4 className="text-sm font-bold text-foreground">Planned Features &amp; Rules</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {game.rules.map((r) => (
                  <li key={r} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onToggleNotify(game.slug)}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all cursor-pointer ${
                  isNotified
                    ? "border border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-primary text-primary-foreground hover:brightness-110"
                }`}
              >
                {isNotified ? <BellRing className="size-4" /> : <Bell className="size-4" />}
                <span>{isNotified ? "Saved to Watchlist" : "Notify When Released"}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground hover:bg-muted cursor-pointer"
              >
                Explore Playable Games
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
