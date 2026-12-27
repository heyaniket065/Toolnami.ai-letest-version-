import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Gamepad2, Search, Trophy, Clock, Volume2, VolumeX, X, ArrowUpRight } from "lucide-react";

import { Reveal } from "@/components/site/reveal";
import { GameCard } from "@/components/games/game-card";
import { GamePlayModal } from "@/components/games/game-play-modal";
import { GameCover } from "@/components/games/game-cover";
import {
  GAMES_CATALOG,
  GAME_CATEGORIES,
  getCategoryCounts,
  getGameBySlug,
  type GameCategory,
  type GameDefinition,
} from "@/lib/games-data";
import { useGamesStorage } from "@/hooks/use-games-storage";
import { DEFAULT_OG_IMAGE_ALT, DEFAULT_OG_IMAGE_URL } from "@/lib/seo-config";

export const Route = createFileRoute("/games")({
  head: () => ({
    meta: [
      { title: "ToolNami Arcade — 24+ Free Browser Games" },
      {
        name: "description",
        content:
          "Play all 24 crisp, client-side browser games on ToolNami Arcade: Mini Chess, Ludo, Neon Serpent, Block Breaker, Flappy Cloud, Space Defender, Sudoku, Minesweeper, Memory Pulse, Math Blitz, and more.",
      },
      { property: "og:site_name", content: "ToolNami" },
      { property: "og:title", content: "ToolNami Arcade — 24+ Free Browser Games" },
      {
        property: "og:description",
        content:
          "Instant board, arcade, puzzle, and reflex games right in your browser — zero downloads, LocalStorage high scores, and mobile touch controls.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://toolnami.ai.studio/games" },
      { property: "og:image", content: DEFAULT_OG_IMAGE_URL },
      { property: "og:image:alt", content: DEFAULT_OG_IMAGE_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Instgram136" },
      { name: "twitter:creator", content: "@Instgram136" },
      { name: "twitter:title", content: "ToolNami Arcade — 24+ Free Browser Games" },
      {
        name: "twitter:description",
        content:
          "Instant board, arcade, puzzle, and reflex games right in your browser — zero downloads, LocalStorage high scores, and mobile touch controls.",
      },
      { name: "twitter:image", content: DEFAULT_OG_IMAGE_URL },
      { name: "twitter:image:alt", content: DEFAULT_OG_IMAGE_ALT },
    ],
    links: [{ rel: "canonical", href: "https://toolnami.ai.studio/games" }],
  }),
  component: GamesArcadePage,
});

function GamesArcadePage() {
  const [category, setCategory] = useState<GameCategory>("all");
  const [query, setQuery] = useState("");
  const [activeGame, setActiveGame] = useState<GameDefinition | null>(null);

  const {
    hydrated,
    stats,
    recentSlugs,
    soundEnabled,
    waitlist,
    recordPlay,
    recordWin,
    recordScore,
    toggleSound,
    toggleWaitlist,
  } = useGamesStorage();

  const counts = useMemo(() => getCategoryCounts(), []);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMES_CATALOG.filter((g) => {
      if (category !== "all" && g.category !== category) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const playableGames = useMemo(() => filteredGames.filter((g) => g.playable), [filteredGames]);
  const upcomingGames = useMemo(() => filteredGames.filter((g) => !g.playable), [filteredGames]);

  // Top scores across all games for the horizontal bar
  const bestScoresList = useMemo(() => {
    if (!hydrated) return [];
    return GAMES_CATALOG.filter((g) => {
      const s = stats[g.slug];
      if (!s) return false;
      return g.scoreLabel === "Wins" ? s.wins > 0 : s.bestScore > 0;
    })
      .map((g) => {
        const s = stats[g.slug]!;
        return {
          game: g,
          value: g.scoreLabel === "Wins" ? s.wins : s.bestScore,
          lastPlayedAt: s.lastPlayedAt ?? 0,
        };
      })
      .sort((a, b) => {
        if (b.lastPlayedAt !== a.lastPlayedAt) return b.lastPlayedAt - a.lastPlayedAt;
        if (a.game.scoreOrder === "asc" && b.game.scoreOrder === "asc") return a.value - b.value;
        return b.value - a.value;
      })
      .slice(0, 6);
  }, [hydrated, stats]);

  const recentGames = useMemo(() => {
    if (!hydrated) return [];
    return recentSlugs
      .map((slug) => getGameBySlug(slug))
      .filter((g): g is GameDefinition => Boolean(g))
      .slice(0, 6);
  }, [hydrated, recentSlugs]);

  const totalWins = useMemo(() => {
    if (!hydrated) return 0;
    return Object.values(stats).reduce((sum, entry) => sum + (entry?.wins ?? 0), 0);
  }, [hydrated, stats]);

  const totalPlays = useMemo(() => {
    if (!hydrated) return 0;
    return Object.values(stats).reduce((sum, entry) => sum + (entry?.plays ?? 0), 0);
  }, [hydrated, stats]);

  return (
    <div className="page-enter">
      {/* Arcade Hero */}
      <section className="surface-hero border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/70 bg-accent px-3.5 py-1.5 text-xs font-bold text-accent-foreground shadow-soft">
              <Gamepad2 className="size-3.5" /> ToolNami Arcade · 24 Games Hub
            </span>
          </Reveal>

          <Reveal delay={60}>
            <h1 className="mx-auto mt-5 max-w-3xl text-3xl leading-[1.1] font-bold text-balance sm:text-5xl">
              Instant browser games,{" "}
              <span className="text-gradient-brand">built for quick breaks</span>
            </h1>
          </Reveal>

          <Reveal delay={110}>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Crisp strategy boards, physics arcade classics, and daily brain puzzles — all running
              locally in your browser with saved high scores and mobile touch controls.
            </p>
          </Reveal>

          {/* Search Bar + Sound Switch */}
          <Reveal delay={160}>
            <div className="mx-auto mt-8 flex w-full max-w-2xl flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-soft focus-within:border-primary/40 focus-within:shadow-lift">
                <Search className="ml-2 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 24 games (Sudoku, Minesweeper, Chess, Snake, Math...)"
                  aria-label="Search games"
                  className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground sm:text-base"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="mr-1 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                onClick={toggleSound}
                className={`inline-flex h-14 items-center justify-center gap-2 rounded-2xl border px-4 text-xs font-semibold shadow-soft transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  soundEnabled
                    ? "border-primary/30 bg-card text-primary"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {soundEnabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                <span>{soundEnabled ? "Sound On" : "Sound Off"}</span>
              </button>
            </div>
          </Reveal>

          {/* Category Filter Pills */}
          <Reveal delay={200}>
            <div
              role="tablist"
              aria-label="Filter games by category"
              className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-2"
            >
              {GAME_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                const count = counts[cat.id];
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer sm:text-sm ${
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-soft"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? "text-primary-foreground/85" : "text-muted-foreground"
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Horizontal Bar: Your Best Scores & Recently Played */}
      <section className="border-b border-border bg-card/50">
        <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2">
          {/* Your Best Scores */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Trophy className="size-4 text-amber-500" />
                <span>Your Best Scores</span>
              </h2>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {totalWins} wins · {totalPlays} matches
              </span>
            </div>

            {bestScoresList.length > 0 ? (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {bestScoresList.map(({ game, value }) => (
                  <button
                    key={game.slug}
                    type="button"
                    onClick={() => setActiveGame(game)}
                    className="flex shrink-0 items-center gap-2.5 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-accent-soft/60 px-3 py-2 text-left transition-colors hover:border-amber-400 cursor-pointer"
                  >
                    <div className="size-9 overflow-hidden rounded-lg border border-border bg-card shrink-0">
                      <GameCover slug={game.slug} title={game.title} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-foreground">{game.title}</div>
                      <div className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                        {game.scoreLabel}: {value}
                        {game.scoreUnit ? ` ${game.scoreUnit}` : ""}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-dashed border-border bg-background/60 px-4 py-3 text-xs text-muted-foreground">
                <span>Finish your first match to pin your LocalStorage records here.</span>
                <button
                  type="button"
                  onClick={() => {
                    const first = GAMES_CATALOG[0];
                    if (first) setActiveGame(first);
                  }}
                  className="ml-3 shrink-0 font-semibold text-primary hover:underline cursor-pointer"
                >
                  Play Chess →
                </button>
              </div>
            )}
          </div>

          {/* Recently Played */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Clock className="size-4 text-primary" />
                <span>Recently Played</span>
              </h2>
              <span className="text-xs text-muted-foreground">Quick resume</span>
            </div>

            {recentGames.length > 0 ? (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {recentGames.map((g) => (
                  <button
                    key={g.slug}
                    type="button"
                    onClick={() => setActiveGame(g)}
                    className="flex shrink-0 items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 text-left transition-colors hover:border-primary/40 cursor-pointer"
                  >
                    <div className="size-9 overflow-hidden rounded-lg border border-border shrink-0">
                      <GameCover slug={g.slug} title={g.title} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-foreground">{g.title}</div>
                      <div className="flex items-center gap-1 text-[11px] font-medium text-primary">
                        <span>Resume</span>
                        <ArrowUpRight className="size-3" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {GAMES_CATALOG.slice(0, 4).map((g) => (
                  <button
                    key={g.slug}
                    type="button"
                    onClick={() => setActiveGame(g)}
                    className="flex shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
                  >
                    <span>{g.title}</span>
                    <ArrowUpRight className="size-3.5 text-primary" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full 24-Game Playable Arcade Grid */}
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-accent-foreground">
              All 24 Games · Complete Arcade
            </span>
            <h2 className="mt-2.5 text-2xl font-bold text-foreground sm:text-3xl">
              Board, Arcade, Puzzle &amp; Reflex Classics
            </h2>
          </div>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            Showing {playableGames.length} playable {playableGames.length === 1 ? "game" : "games"}
          </span>
        </div>

        {playableGames.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {playableGames.map((game) => (
              <GameCard
                key={game.slug}
                game={game}
                stat={stats[game.slug]}
                hydrated={hydrated}
                onPlay={setActiveGame}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No playable games match that filter yet. Try switching back to All or clearing search.
          </div>
        )}
      </section>

      {/* Upcoming Roadmap Batch 3 */}
      {upcomingGames.length > 0 ? (
        <section className="border-t border-border bg-card/30">
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                  Coming Next · Batch 3
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  8 more Strategy, Puzzle &amp; Reflex games queued up — tap any card to preview
                  rules and save to your watchlist.
                </p>
              </div>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {upcomingGames.length} queued
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {upcomingGames.map((game) => (
                <GameCard
                  key={game.slug}
                  game={game}
                  stat={stats[game.slug]}
                  hydrated={hydrated}
                  onPlay={setActiveGame}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Full-Screen Modal Play View */}
      {activeGame ? (
        <GamePlayModal
          game={activeGame}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onClose={() => setActiveGame(null)}
          onRecordWin={recordWin}
          onRecordScore={recordScore}
          onRecordPlay={recordPlay}
          isNotified={waitlist.includes(activeGame.slug)}
          onToggleNotify={toggleWaitlist}
        />
      ) : null}
    </div>
  );
}
