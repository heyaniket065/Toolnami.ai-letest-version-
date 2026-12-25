import { useCallback, useEffect, useState } from "react";
import type { GameSlug } from "@/lib/games-data";

export interface GameStatEntry {
  bestScore: number;
  wins: number;
  plays: number;
  lastPlayedAt: number;
}

interface ArcadeStorageState {
  stats: Partial<Record<GameSlug, GameStatEntry>>;
  recentSlugs: GameSlug[];
  soundEnabled: boolean;
  waitlist: GameSlug[];
}

const STORAGE_KEY = "toolnami-arcade-v1";

const DEFAULT_STATE: ArcadeStorageState = {
  stats: {},
  recentSlugs: [],
  soundEnabled: true,
  waitlist: [],
};

function loadState(): ArcadeStorageState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ArcadeStorageState>;
    return {
      stats: parsed.stats && typeof parsed.stats === "object" ? parsed.stats : {},
      recentSlugs: Array.isArray(parsed.recentSlugs) ? parsed.recentSlugs : [],
      soundEnabled: typeof parsed.soundEnabled === "boolean" ? parsed.soundEnabled : true,
      waitlist: Array.isArray(parsed.waitlist) ? parsed.waitlist : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function saveState(state: ArcadeStorageState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function useGamesStorage() {
  const [state, setState] = useState<ArcadeStorageState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
  }, []);

  const update = useCallback((updater: (prev: ArcadeStorageState) => ArcadeStorageState) => {
    setState((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  const recordPlay = useCallback(
    (slug: GameSlug) => {
      update((prev) => {
        const cur = prev.stats[slug] ?? { bestScore: 0, wins: 0, plays: 0, lastPlayedAt: 0 };
        const recent = [slug, ...prev.recentSlugs.filter((s) => s !== slug)].slice(0, 8);
        return {
          ...prev,
          recentSlugs: recent,
          stats: {
            ...prev.stats,
            [slug]: {
              ...cur,
              plays: cur.plays + 1,
              lastPlayedAt: Date.now(),
            },
          },
        };
      });
    },
    [update],
  );

  const recordWin = useCallback(
    (slug: GameSlug) => {
      update((prev) => {
        const cur = prev.stats[slug] ?? { bestScore: 0, wins: 0, plays: 0, lastPlayedAt: 0 };
        return {
          ...prev,
          stats: {
            ...prev.stats,
            [slug]: {
              ...cur,
              wins: cur.wins + 1,
              lastPlayedAt: Date.now(),
            },
          },
        };
      });
    },
    [update],
  );

  const recordScore = useCallback(
    (slug: GameSlug, score: number, order: "desc" | "asc" = "desc") => {
      update((prev) => {
        const cur = prev.stats[slug] ?? { bestScore: 0, wins: 0, plays: 0, lastPlayedAt: 0 };
        const isBetter =
          order === "asc"
            ? score > 0 && (cur.bestScore === 0 || score < cur.bestScore)
            : score > cur.bestScore;
        if (!isBetter) return prev;
        return {
          ...prev,
          stats: {
            ...prev.stats,
            [slug]: {
              ...cur,
              bestScore: score,
              lastPlayedAt: Date.now(),
            },
          },
        };
      });
    },
    [update],
  );

  const toggleSound = useCallback(() => {
    update((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, [update]);

  const toggleWaitlist = useCallback(
    (slug: GameSlug) => {
      update((prev) => {
        const exists = prev.waitlist.includes(slug);
        return {
          ...prev,
          waitlist: exists ? prev.waitlist.filter((s) => s !== slug) : [...prev.waitlist, slug],
        };
      });
    },
    [update],
  );

  return {
    hydrated,
    stats: state.stats,
    recentSlugs: state.recentSlugs,
    soundEnabled: state.soundEnabled,
    waitlist: state.waitlist,
    recordPlay,
    recordWin,
    recordScore,
    toggleSound,
    toggleWaitlist,
  };
}
