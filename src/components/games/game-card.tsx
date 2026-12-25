import { ArrowUpRight, Trophy, Clock } from "lucide-react";
import { GAME_CATEGORIES, type GameDefinition } from "@/lib/games-data";
import type { GameStatEntry } from "@/hooks/use-games-storage";
import { GameCover } from "./game-cover";

interface GameCardProps {
  game: GameDefinition;
  stat?: GameStatEntry;
  hydrated: boolean;
  onPlay: (game: GameDefinition) => void;
}

export function GameCard({ game, stat, hydrated, onPlay }: GameCardProps) {
  const catMeta = GAME_CATEGORIES.find((c) => c.id === game.category);
  const badgeValue =
    hydrated && stat ? (game.scoreLabel === "Wins" ? stat.wins : stat.bestScore) : 0;

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-left shadow-soft transition-all duration-300 ${
        game.playable
          ? "border-border hover:-translate-y-1 hover:border-primary/40 hover:shadow-lift"
          : "border-border/80 hover:border-primary/30"
      }`}
    >
      {/* Crisp Custom SVG Cover */}
      <button
        type="button"
        onClick={() => onPlay(game)}
        className="relative block w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        aria-label={`Open ${game.title}`}
      >
        <div className="transition-transform duration-300 ease-out group-hover:scale-[1.03]">
          <GameCover slug={game.slug} title={game.title} />
        </div>
        {!game.playable ? (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-border/80 bg-card/90 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground backdrop-blur-sm">
            <Clock className="size-3" /> Batch {game.batch}
          </span>
        ) : null}
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        {/* Category Pill + High Score/Wins Badge */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              catMeta?.pastelClass ?? "bg-primary-soft text-primary border-primary/20"
            }`}
          >
            {game.categoryLabel}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-bold text-accent-foreground tabular-nums">
            <Trophy className="size-3 text-amber-500" />
            <span>
              {badgeValue > 0
                ? `${game.scoreLabel}: ${badgeValue}${game.scoreUnit ? ` ${game.scoreUnit}` : ""}`
                : game.scoreOrder === "asc"
                  ? `${game.scoreLabel}: —`
                  : `${game.scoreLabel}: 0`}
            </span>
          </span>
        </div>

        <h3 className="text-base font-bold tracking-tight text-card-foreground transition-colors group-hover:text-primary sm:text-lg">
          {game.title}
        </h3>

        <p className="line-clamp-1 text-sm text-muted-foreground">{game.tagline}</p>

        {/* Full-Width Primary CTA */}
        <div className="mt-auto pt-3">
          {game.playable ? (
            <button
              type="button"
              onClick={() => onPlay(game)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft transition-all duration-200 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <span>Play Game</span>
              <ArrowUpRight className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onPlay(game)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/60 px-4 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary cursor-pointer"
            >
              <span>Coming Soon · Rules</span>
              <ArrowUpRight className="size-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
