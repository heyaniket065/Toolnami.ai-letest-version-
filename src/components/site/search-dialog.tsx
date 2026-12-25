import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Clock,
  Coffee,
  CornerDownLeft,
  Gamepad2,
  Heart,
  Moon,
  Search,
  Shuffle,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  COMPLETE_TOOLS,
  getToolBySlug,
  searchTools,
  type CompleteTool,
  type ToolCategory,
} from "@/lib/complete-tools";
import { GAMES_CATALOG, type GameDefinition } from "@/lib/games-data";
import { openSupportDialog } from "@/lib/support-config";
import { useRecentAndSavedTools } from "@/hooks/use-recent-tools";

type PaletteFilter = ToolCategory | "all" | "games";

const QUICK_CATEGORIES: { id: PaletteFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "games", label: "Games (24)" },
  { id: "pdf", label: "PDF" },
  { id: "image", label: "Image" },
  { id: "developer", label: "Dev" },
  { id: "calculator", label: "Calc" },
  { id: "text", label: "Text" },
  { id: "seo", label: "SEO" },
  { id: "ai", label: "AI" },
  { id: "utility", label: "Utility" },
];

type PaletteItem = { kind: "tool"; tool: CompleteTool } | { kind: "game"; game: GameDefinition };

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [catFilter, setCatFilter] = useState<PaletteFilter>("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const { recentSlugs, savedSlugs } = useRecentAndSavedTools();

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const results = useMemo<PaletteItem[]>(() => {
    const q = value.trim().toLowerCase();

    if (catFilter === "games") {
      const matched = GAMES_CATALOG.filter(
        (g) =>
          !q ||
          g.title.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q) ||
          g.categoryLabel.toLowerCase().includes(q),
      ).slice(0, 12);
      return matched.map((game) => ({ kind: "game", game }));
    }

    const toolMatches = (
      !q && catFilter === "all"
        ? COMPLETE_TOOLS.slice(0, 6)
        : searchTools(value, catFilter).slice(0, 10)
    ).map<PaletteItem>((tool) => ({ kind: "tool", tool }));

    if (catFilter === "all" && q) {
      const gameMatches = GAMES_CATALOG.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q) ||
          g.categoryLabel.toLowerCase().includes(q),
      )
        .slice(0, 4)
        .map<PaletteItem>((game) => ({ kind: "game", game }));
      return [...toolMatches, ...gameMatches].slice(0, 12);
    }

    return toolMatches;
  }, [value, catFilter]);

  const recentTools = useMemo(() => {
    return recentSlugs
      .map((s) => getToolBySlug(s))
      .filter((t): t is CompleteTool => Boolean(t))
      .slice(0, 4);
  }, [recentSlugs]);

  const savedTools = useMemo(() => {
    return savedSlugs
      .map((s) => getToolBySlug(s))
      .filter((t): t is CompleteTool => Boolean(t))
      .slice(0, 4);
  }, [savedSlugs]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [value, catFilter]);

  const launchItem = (item: PaletteItem) => {
    setOpen(false);
    setValue("");
    if (item.kind === "tool") {
      navigate({ to: `/tools/${item.tool.slug}` });
    } else {
      navigate({ to: "/games" });
    }
  };

  const launchTool = (slug: string) => {
    setOpen(false);
    setValue("");
    navigate({ to: `/tools/${slug}` });
  };

  const launchRandomTool = () => {
    const random = COMPLETE_TOOLS[Math.floor(Math.random() * COMPLETE_TOOLS.length)];
    if (random) launchTool(random.slug);
  };

  const toggleTheme = () => {
    const root = document.documentElement;
    const isDark = root.classList.toggle("dark");
    const next = isDark ? "dark" : "light";
    root.style.colorScheme = next;
    try {
      localStorage.setItem("toolnami-theme", next);
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
  };

  const goDirectorySearch = (q: string) => {
    setOpen(false);
    setValue("");
    navigate({ to: "/tools", search: { q: q || undefined, page: 1 } });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search tools and games (Cmd+K)"
        className="inline-flex h-10 items-center gap-2.5 rounded-full border border-border bg-card px-3.5 text-sm text-muted-foreground transition-all duration-200 hover:border-primary/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-95 cursor-pointer"
      >
        <Search className="size-4 text-primary" />
        <span className="hidden text-xs font-medium sm:inline">Search...</span>
        <kbd className="hidden items-center gap-0.5 rounded-md border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground md:inline-flex">
          ⌘K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden rounded-2xl border-border p-0 shadow-lift sm:max-w-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>ToolNami Universal Command Palette</DialogTitle>
          </DialogHeader>

          {/* Search Input Header */}
          <div className="border-b border-border bg-card p-3.5 sm:p-4">
            <div className="flex items-center gap-3 rounded-xl border border-input bg-background px-3.5 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring/30">
              <Search className="size-4 shrink-0 text-primary" />
              <input
                autoFocus
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSelectedIndex((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelectedIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    const picked = results[selectedIndex];
                    if (picked) {
                      launchItem(picked);
                    } else if (value.trim()) {
                      goDirectorySearch(value.trim());
                    }
                  }
                }}
                placeholder="Search 96+ tools, 24 games, or quick actions..."
                className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {value ? (
                <button
                  type="button"
                  onClick={() => setValue("")}
                  className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  aria-label="Clear search query"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>

            {/* Category Filter Bar */}
            <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
              {QUICK_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCatFilter(c.id)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    catFilter === c.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Results Body */}
          <div className="max-h-[60vh] space-y-5 overflow-y-auto p-3 sm:p-4">
            {/* Quick Actions Row */}
            {!value.trim() && catFilter === "all" ? (
              <div>
                <div className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Quick Actions
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate({ to: "/games" });
                    }}
                    className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
                  >
                    <Gamepad2 className="size-3.5 text-primary" />
                    <span className="truncate">24 Games</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      openSupportDialog();
                    }}
                    className="flex items-center gap-2 rounded-xl border border-amber-300/60 bg-accent-soft px-3 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:border-amber-400 cursor-pointer"
                  >
                    <Coffee className="size-3.5 text-amber-600 dark:text-amber-400" />
                    <span className="truncate">Support UPI</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
                  >
                    <Sun className="size-3.5 dark:hidden text-amber-500" />
                    <Moon className="hidden size-3.5 dark:inline text-sky-400" />
                    <span className="truncate">Theme</span>
                  </button>
                  <button
                    type="button"
                    onClick={launchRandomTool}
                    className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
                  >
                    <Shuffle className="size-3.5 text-primary" />
                    <span className="truncate">Surprise Me</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* Saved & Recent */}
            {!value.trim() && catFilter === "all" && savedTools.length > 0 ? (
              <div>
                <div className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-rose-500">
                  <Heart className="size-3 fill-rose-500" /> Saved Bookmarks
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {savedTools.map((t) => (
                    <button
                      key={`saved-${t.slug}`}
                      type="button"
                      onClick={() => launchTool(t.slug)}
                      className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-2 text-left transition-all hover:border-primary/40 hover:bg-primary-soft/40 cursor-pointer"
                    >
                      <img
                        src={t.image}
                        alt={t.title}
                        className="h-10 w-14 shrink-0 rounded-lg border border-border/50 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-foreground">{t.title}</div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {t.categoryLabel}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {!value.trim() && catFilter === "all" && recentTools.length > 0 ? (
              <div>
                <div className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <Clock className="size-3 text-primary" /> Recently Used
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {recentTools.map((t) => (
                    <button
                      key={`recent-${t.slug}`}
                      type="button"
                      onClick={() => launchTool(t.slug)}
                      className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-2 text-left transition-all hover:border-primary/40 hover:bg-primary-soft/40 cursor-pointer"
                    >
                      <img
                        src={t.image}
                        alt={t.title}
                        className="h-10 w-14 shrink-0 rounded-lg border border-border/50 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-foreground">{t.title}</div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {t.categoryLabel}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Matching Tools & Games */}
            <div>
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <Sparkles className="size-3 text-accent" />
                  {catFilter === "games"
                    ? "Arcade Games"
                    : value.trim() || catFilter !== "all"
                      ? "Matching Results"
                      : "Popular Tools"}
                </span>
                <span className="text-[11px] text-muted-foreground">↑↓ and Enter</span>
              </div>

              {results.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center">
                  <p className="text-sm font-semibold text-foreground">
                    No direct matches for “{value}”
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Try searching PDF, PNG, JSON, Chess, Sudoku, or browse the full directory.
                  </p>
                  <button
                    type="button"
                    onClick={() => goDirectorySearch("")}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground cursor-pointer"
                  >
                    Browse Directory <ArrowRight className="size-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {results.map((item, idx) => {
                    const active = idx === selectedIndex;
                    if (item.kind === "game") {
                      const g = item.game;
                      return (
                        <button
                          key={`game-${g.slug}`}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => launchItem(item)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                            active
                              ? "border-primary/50 bg-primary-soft/60 shadow-sm"
                              : "border-transparent hover:border-border hover:bg-muted/40"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg border border-amber-300/60 bg-accent text-accent-foreground">
                              <Gamepad2 className="size-5" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-bold text-foreground">
                                  {g.title}
                                </span>
                                <span className="shrink-0 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                                  Game
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {g.tagline}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary">
                            <span className="hidden sm:inline">Play</span>
                            <CornerDownLeft className="size-3.5" />
                          </div>
                        </button>
                      );
                    }

                    const tool = item.tool;
                    return (
                      <button
                        key={`tool-${tool.slug}`}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => launchItem(item)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                          active
                            ? "border-primary/50 bg-primary-soft/60 shadow-sm"
                            : "border-transparent hover:border-border hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={tool.image}
                            alt={tool.title}
                            className="h-11 w-16 shrink-0 rounded-lg border border-border/60 object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-bold text-foreground">
                                {tool.title}
                              </span>
                              <span className="shrink-0 text-[11px] text-muted-foreground">
                                · {tool.categoryLabel}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {tool.summary}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary">
                          <span className="hidden sm:inline">Open</span>
                          <CornerDownLeft className="size-3.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate({ to: "/games" });
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline cursor-pointer"
            >
              <Gamepad2 className="size-3.5" /> Open 24-Game Arcade
            </button>
            <button
              type="button"
              onClick={() => goDirectorySearch(value.trim())}
              className="inline-flex items-center gap-1 font-medium hover:text-foreground cursor-pointer"
            >
              View all {COMPLETE_TOOLS.length} tools <ArrowRight className="size-3" />
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
