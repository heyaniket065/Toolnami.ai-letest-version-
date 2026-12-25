export type GameCategory = "all" | "board" | "arcade" | "puzzle" | "reflex";

export type GameSlug =
  // Batch 1 — Playable Now (8 games)
  | "mini-chess"
  | "ludo-classic"
  | "snakes-ladders"
  | "carrom-lite"
  | "checkers"
  | "connect-4"
  | "tic-tac-toe"
  | "game-2048"
  // Batch 2 — Playable Now (8 Arcade & Reflex games)
  | "snake-classic"
  | "brick-breaker"
  | "sky-hop"
  | "space-defender"
  | "pong-arena"
  | "dino-runner"
  | "reaction-timer"
  | "whack-a-mole"
  // Batch 3 — Playable Now (8 Puzzle & Brain games)
  | "sudoku-mini"
  | "minesweeper"
  | "memory-pulse"
  | "memory-match"
  | "typing-sprint"
  | "tile-15"
  | "math-blitz"
  | "rps-arena";

export interface GameCategoryMeta {
  id: GameCategory;
  label: string;
  pastelClass: string;
  dotColor: string;
}

export const GAME_CATEGORIES: GameCategoryMeta[] = [
  {
    id: "all",
    label: "All",
    pastelClass: "bg-primary-soft text-primary border-primary/20",
    dotColor: "bg-primary",
  },
  {
    id: "board",
    label: "Board & Strategy",
    pastelClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70",
    dotColor: "bg-sky-500",
  },
  {
    id: "arcade",
    label: "Arcade",
    pastelClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    dotColor: "bg-amber-500",
  },
  {
    id: "puzzle",
    label: "Puzzle",
    pastelClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
    dotColor: "bg-emerald-500",
  },
  {
    id: "reflex",
    label: "Reflex & Speed",
    pastelClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
    dotColor: "bg-rose-500",
  },
];

export interface GameDefinition {
  slug: GameSlug;
  title: string;
  tagline: string;
  category: Exclude<GameCategory, "all">;
  categoryLabel: string;
  batch: 1 | 2 | 3;
  playable: boolean;
  players: string;
  scoreLabel: "Wins" | "Best";
  scoreUnit?: string;
  scoreOrder?: "desc" | "asc";
  controlsHint: string;
  rules: string[];
  accentHex: string;
}

export interface GamePlayProps {
  soundEnabled: boolean;
  onRecordWin: () => void;
  onRecordScore: (score: number, order?: "desc" | "asc") => void;
  onRecordPlay: () => void;
}

export const GAMES_CATALOG: GameDefinition[] = [
  // ==================== BATCH 1: PLAYABLE NOW (8) ====================
  {
    slug: "mini-chess",
    title: "Mini Chess",
    tagline: "Full 8x8 chess with legal highlights, checkmate detection, Undo & smart AI.",
    category: "board",
    categoryLabel: "Board & Strategy",
    batch: 1,
    playable: true,
    players: "1-2 Players",
    scoreLabel: "Wins",
    controlsHint: "Tap a piece to reveal legal moves, then tap a highlighted square.",
    rules: [
      "Complete 8x8 rules including castling, en passant, pawn promotion, check, checkmate & stalemate.",
      "Play against Easy, Medium, or Smart Minimax AI — or 2-Player Local pass-and-play.",
      "Use Undo anytime to step back and study stronger lines.",
    ],
    accentHex: "#2563EB",
  },
  {
    slug: "ludo-classic",
    title: "Ludo Classic",
    tagline: "Colorful 4-player board with animated dice, safe stars, captures & AI bots.",
    category: "board",
    categoryLabel: "Board & Strategy",
    batch: 1,
    playable: true,
    players: "1-4 Players",
    scoreLabel: "Wins",
    controlsHint: "Tap Roll Dice, then tap any pulsing token to move it.",
    rules: [
      "Roll a 6 to release a token from your home yard and earn a bonus turn.",
      "Star tiles and colored starting tiles are safe zones where tokens cannot be captured.",
      "Landing on an opponent's non-safe token sends it home and grants you a bonus roll.",
    ],
    accentHex: "#EF4444",
  },
  {
    slug: "snakes-ladders",
    title: "Snakes & Ladders",
    tagline: "Classic 100-square race with SVG snakes, ladders, animated dice & 4 players.",
    category: "board",
    categoryLabel: "Board & Strategy",
    batch: 1,
    playable: true,
    players: "1-4 Players",
    scoreLabel: "Wins",
    controlsHint: "Roll the die and race your token from square 1 to 100.",
    rules: [
      "Climb ladders to leap ahead instantly — avoid snake heads that slide you down.",
      "Rolling a 6 earns you an extra turn.",
      "Land on exactly 100 to win (overshooting bounces your piece back).",
    ],
    accentHex: "#10B981",
  },
  {
    slug: "carrom-lite",
    title: "Carrom Lite",
    tagline: "Physics disc-striking board with aim drag-line, pockets & touch slingshot.",
    category: "arcade",
    categoryLabel: "Arcade",
    batch: 1,
    playable: true,
    players: "1-2 Players",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint: "Slide striker position, then drag backwards to aim & release to shoot.",
    rules: [
      "Position the striker along the baseline slider, pull back like a slingshot, and release.",
      "Pocket White coins (+20 pts), Black coins (+10 pts), and the Red Queen (+50 pts).",
      "Clear all 9 target coins before your turn count runs out or beat your opponent.",
    ],
    accentHex: "#D97706",
  },
  {
    slug: "checkers",
    title: "Checkers / Draughts",
    tagline: "8x8 diagonal jumps, multi-jump combos, king promotion & smart AI.",
    category: "board",
    categoryLabel: "Board & Strategy",
    batch: 1,
    playable: true,
    players: "1-2 Players",
    scoreLabel: "Wins",
    controlsHint: "Select a piece to move diagonally; forced captures are highlighted.",
    rules: [
      "Move diagonally onto dark squares; jump adjacent opponent pieces to capture them.",
      "Mandatory capture applies when a jump is available, including multi-jump chains.",
      "Reach the opposite back rank to promote a piece into a King that moves both ways.",
    ],
    accentHex: "#1D4ED8",
  },
  {
    slug: "connect-4",
    title: "Connect 4",
    tagline: "Drop discs in a 7x6 grid with win-line highlights, smart AI & 2P mode.",
    category: "board",
    categoryLabel: "Board & Strategy",
    batch: 1,
    playable: true,
    players: "1-2 Players",
    scoreLabel: "Wins",
    controlsHint: "Tap any column to drop your disc to the lowest open slot.",
    rules: [
      "Players alternate dropping Yellow and Blue discs into the 7-column board.",
      "Connect 4 of your own discs horizontally, vertically, or diagonally to win.",
      "Challenge Easy or Smart Minimax AI, or pass-and-play locally.",
    ],
    accentHex: "#EAB308",
  },
  {
    slug: "tic-tac-toe",
    title: "Tic-Tac-Toe AI",
    tagline: "Crisp X/O grid featuring Unbeatable Minimax AI & 2-player local mode.",
    category: "board",
    categoryLabel: "Board & Strategy",
    batch: 1,
    playable: true,
    players: "1-2 Players",
    scoreLabel: "Wins",
    controlsHint: "Tap any empty square to place your mark.",
    rules: [
      "Get three marks in a row horizontally, vertically, or diagonally.",
      "Switch AI difficulty between Casual, Smart, and Unbeatable Minimax.",
      "Switch to 2-Player mode for quick local duels.",
    ],
    accentHex: "#3B82F6",
  },
  {
    slug: "game-2048",
    title: "2048 Slide",
    tagline: "Smooth 4x4 sliding puzzle with swipe controls, Undo & tile animations.",
    category: "puzzle",
    categoryLabel: "Puzzle",
    batch: 1,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint: "Swipe on touch screens or use Arrow / WASD keys to slide tiles.",
    rules: [
      "Slide all tiles in one direction; matching numbers merge into double their value.",
      "Reach the 2048 tile to win — or keep playing for an even higher score.",
      "Use Undo anytime to rewind your recent moves.",
    ],
    accentHex: "#F59E0B",
  },

  // ==================== BATCH 2: PLAYABLE NOW (8 ARCADE & REFLEX) ====================
  {
    slug: "snake-classic",
    title: "Neon Serpent",
    tagline: "Wall-wrap toggle, speed levels & crisp swipe/arrow Snake arcade.",
    category: "arcade",
    categoryLabel: "Arcade",
    batch: 2,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint: "Use Arrow / WASD keys, swipe the arena, or tap the mobile D-pad.",
    rules: [
      "Collect glowing energy orbs (+10 pts) and golden bonus orbs (+30 pts) to grow.",
      "Toggle Wall-Wrap mode to pass through edges, or Solid Walls for classic risk.",
      "Pick Chill, Normal, or Turbo speed — chase your highest length and score.",
    ],
    accentHex: "#0EA5E9",
  },
  {
    slug: "brick-breaker",
    title: "Block Breaker",
    tagline: "Breakout arcade with power-ups, multi-hit bricks & mobile touch-drag.",
    category: "arcade",
    categoryLabel: "Arcade",
    batch: 2,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint: "Drag anywhere on the board, move your mouse, or use Left/Right arrows.",
    rules: [
      "Clear every row of colorful blocks while keeping the ball above your paddle.",
      "Catch falling power-ups: Wide Paddle, Multi-Ball, and Bonus Life (+1❤).",
      "Advance across multi-row levels with tougher armored blue & gold bricks.",
    ],
    accentHex: "#2563EB",
  },
  {
    slug: "sky-hop",
    title: "Flappy Cloud",
    tagline: "One-tap physics flight styled in ToolNami's crisp blue & white sky.",
    category: "arcade",
    categoryLabel: "Arcade",
    batch: 2,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint: "Tap the sky, click, or press Space / Up Arrow to flap upwards.",
    rules: [
      "Thread your smiling cloud through blue glass sky-pillars to score points.",
      "Each pillar cleared awards +1 pt with escalating medal tiers at 10, 25 & 50.",
      "Tight, responsive gravity physics tuned for both desktop and mobile taps.",
    ],
    accentHex: "#38BDF8",
  },
  {
    slug: "space-defender",
    title: "Space Defender",
    tagline: "Retro top-down shooter with enemy waves & auto-fire mobile toggle.",
    category: "arcade",
    categoryLabel: "Arcade",
    batch: 2,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint:
      "Drag your ship horizontally (or Arrow keys) — Space to shoot or toggle Auto-Fire.",
    rules: [
      "Blast incoming scout, zigzag, and armored enemy waves before they breach.",
      "Toggle Auto-Fire on for effortless one-thumb mobile play.",
      "Collect shield & rapid-fire drops to survive tougher waves and boost score.",
    ],
    accentHex: "#4F46E5",
  },
  {
    slug: "pong-arena",
    title: "Air Hockey / Neon Pong",
    tagline: "Fast paddle duel against AI or 2-player split touch screen.",
    category: "arcade",
    categoryLabel: "Arcade",
    batch: 2,
    playable: true,
    players: "1-2 Players",
    scoreLabel: "Wins",
    controlsHint: "Drag your paddle vertically (or W/S & Arrows). Split touch supported in 2P.",
    rules: [
      "First player to reach 7 goals wins the match and records a victory.",
      "Hit the puck off the edge of your paddle for faster angled shots.",
      "Play vs Easy/Smart AI or challenge a friend side-by-side on one screen.",
    ],
    accentHex: "#2563EB",
  },
  {
    slug: "dino-runner",
    title: "Dino Dash",
    tagline: "Minimalist endless runner with day/night cycle & smooth speed ramp.",
    category: "arcade",
    categoryLabel: "Arcade",
    batch: 2,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "m",
    controlsHint: "Tap or press Space/Up to jump; hold Duck button or Down arrow under flyers.",
    rules: [
      "Leap over cactus clusters and duck beneath swooping drones as pace ramps up.",
      "Dynamic day/dusk/night sky cycles kick in every 250 meters.",
      "Grab golden star sparks for instant distance bonuses.",
    ],
    accentHex: "#475569",
  },
  {
    slug: "reaction-timer",
    title: "Reflex Strike",
    tagline: "Millisecond reaction test with 5-round averages & rank badges.",
    category: "reflex",
    categoryLabel: "Reflex & Speed",
    batch: 2,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "ms",
    scoreOrder: "asc",
    controlsHint: "Tap Start, wait for Green, then tap as fast as humanly possible.",
    rules: [
      "Measures true tap latency in milliseconds using high-precision performance.now().",
      "Tapping early during Red triggers a False Start so you can retry cleanly.",
      "Complete 5 rounds to earn a Rank Badge (Pro Esports, Lightning, Sharp, Average).",
    ],
    accentHex: "#10B981",
  },
  {
    slug: "whack-a-mole",
    title: "Whack-a-Bug",
    tagline: "Developer-themed 30-second reflex game tapping popping code bugs.",
    category: "reflex",
    categoryLabel: "Reflex & Speed",
    batch: 2,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint: "Tap popping syntax bugs fast — skip green Checkmarks (clean code)!",
    rules: [
      "Squash Red Bugs (+10 pts) and Gold Critical Bugs (+30 pts) before they hide.",
      "Avoid tapping Green Clean-Code Checks (-15 pts and resets your combo streak).",
      "Chain rapid hits for 2x/3x combo multipliers inside the 30-second sprint.",
    ],
    accentHex: "#E11D48",
  },

  // ==================== BATCH 3: PLAYABLE NOW (8 PUZZLE & BRAIN) ====================
  {
    slug: "sudoku-mini",
    title: "Sudoku",
    tagline: "Easy/Medium/Hard 9x9 grids with pencil notes, error checks & timer.",
    category: "puzzle",
    categoryLabel: "Puzzle",
    batch: 3,
    playable: true,
    players: "Single Player",
    scoreLabel: "Wins",
    controlsHint:
      "Tap a cell then pick a digit 1–9 (or use keyboard). Toggle Notes for pencil marks.",
    rules: [
      "Fill every row, column, and 3x3 box with digits 1 through 9 without repeats.",
      "Switch between Easy, Medium, and Hard generated puzzles with a live timer.",
      "Toggle Pencil/Notes mode, see instant conflict highlights, or request a hint.",
    ],
    accentHex: "#4F46E5",
  },
  {
    slug: "minesweeper",
    title: "Minesweeper",
    tagline: "Classic tile sweep with flood-fill reveals & mobile flag toggle.",
    category: "puzzle",
    categoryLabel: "Puzzle",
    batch: 3,
    playable: true,
    players: "Single Player",
    scoreLabel: "Wins",
    controlsHint:
      "Tap to reveal safe tiles. Long-press or toggle Flag Mode on mobile to mark mines.",
    rules: [
      "Your first click is always safe and opens a clean starting clearing.",
      "Numbers tell you how many mines touch the surrounding 8 squares.",
      "Flag all mines or uncover every safe tile across Easy, Medium, or Hard boards.",
    ],
    accentHex: "#64748B",
  },
  {
    slug: "memory-pulse",
    title: "Memory Pulse",
    tagline: "4-color Simon Says sequence challenge with Web Audio musical tones.",
    category: "reflex",
    categoryLabel: "Reflex & Speed",
    batch: 3,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "lvl",
    controlsHint: "Watch and listen to the glowing sequence, then tap pads in the same order.",
    rules: [
      "Each round adds one more glowing color and crisp musical note to the sequence.",
      "Playback speeds up smoothly as you climb past higher levels.",
      "Replay as many times as you like to beat your highest saved level.",
    ],
    accentHex: "#8B5CF6",
  },
  {
    slug: "memory-match",
    title: "Card Flip Match",
    tagline: "Clean icon-matching memory grid (4x4 & 6x6) with move counter.",
    category: "puzzle",
    categoryLabel: "Puzzle",
    batch: 3,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint: "Tap any two cards to flip and find all matching icon pairs.",
    rules: [
      "Switch between quick 4x4 (8 pairs) and challenging 6x6 (18 pairs) boards.",
      "Fewer moves and faster finishes earn higher bonus scores.",
      "Clean flips, subtle match chimes, and LocalStorage best score tracking.",
    ],
    accentHex: "#0891B2",
  },
  {
    slug: "typing-sprint",
    title: "Typing Rush",
    tagline: "60-second WPM & accuracy speed test with Word Scramble mode.",
    category: "reflex",
    categoryLabel: "Reflex & Speed",
    batch: 3,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "WPM",
    controlsHint: "Type the highlighted passage fast and accurately — or switch to Word Scramble.",
    rules: [
      "Tracks live net WPM, accuracy percentage, and character-by-character feedback.",
      "Switch between 60s Typing Rush passages and quick Word Scramble unscrambles.",
      "Your highest WPM record is saved locally in your browser.",
    ],
    accentHex: "#2563EB",
  },
  {
    slug: "tile-15",
    title: "Sliding 15-Puzzle",
    tagline: "Classic 4x4 numbered tile slider with solvable shuffle & move tracker.",
    category: "puzzle",
    categoryLabel: "Puzzle",
    batch: 3,
    playable: true,
    players: "Single Player",
    scoreLabel: "Wins",
    controlsHint: "Tap tiles next to the blank slot — or swipe / use Arrow keys to slide.",
    rules: [
      "Every shuffle is mathematically guaranteed to be solvable.",
      "Arrange numbered tiles sequentially from 1 to 15 with the blank slot bottom-right.",
      "Correctly placed tiles glow subtly so you can track your progress.",
    ],
    accentHex: "#7C3AED",
  },
  {
    slug: "math-blitz",
    title: "Math Blitz",
    tagline: "60-second rapid mental arithmetic with streak multipliers.",
    category: "puzzle",
    categoryLabel: "Puzzle",
    batch: 3,
    playable: true,
    players: "Single Player",
    scoreLabel: "Best",
    scoreUnit: "pts",
    controlsHint: "Pick the right answer fast (or press keys 1–4) to stack streak multipliers.",
    rules: [
      "Solve rapid-fire +, −, ×, and ÷ problems before the 60-second clock expires.",
      "Chain correct answers for 2x, 3x, and 4x streak multipliers.",
      "Choose Easy, Medium, or Hard difficulty for bigger base point rewards.",
    ],
    accentHex: "#F59E0B",
  },
  {
    slug: "rps-arena",
    title: "RPS Arena",
    tagline: "Best-of-5 Rock Paper Scissors showdown with animated hands & streaks.",
    category: "board",
    categoryLabel: "Board & Strategy",
    batch: 3,
    playable: true,
    players: "Single Player",
    scoreLabel: "Wins",
    controlsHint: "Choose Rock, Paper, or Scissors to clash against the animated AI rival.",
    rules: [
      "First to win 3 rounds claims the Best-of-5 match trophy.",
      "Watch the animated countdown hand shake before every reveal.",
      "Toggle Casual Random AI or Smart Counter AI, and track your win streak.",
    ],
    accentHex: "#E11D48",
  },
];

export function getGameBySlug(slug: string): GameDefinition | undefined {
  return GAMES_CATALOG.find((g) => g.slug === slug);
}

export function getCategoryCounts(): Record<GameCategory, number> {
  const counts: Record<GameCategory, number> = {
    all: GAMES_CATALOG.length,
    board: 0,
    arcade: 0,
    puzzle: 0,
    reflex: 0,
  };
  for (const g of GAMES_CATALOG) {
    counts[g.category] += 1;
  }
  return counts;
}
