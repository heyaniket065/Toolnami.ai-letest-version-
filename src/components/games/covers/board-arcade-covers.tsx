import type { ReactElement } from "react";

// High-contrast, architectural SVG cover illustrations (viewBox 0 0 320 200)
// Designed to match ToolNami's crisp white/porcelain flagship card aesthetic.

export function renderPrimaryCover(slug: string): ReactElement | null {
  switch (slug) {
    case "mini-chess":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="ch-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
            <linearGradient id="ch-blue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <filter id="ch-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#1E3A8A"
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#ch-bg)" />
          <circle cx="272" cy="34" r="54" fill="#FDE68A" fillOpacity="0.35" />
          <circle cx="40" cy="176" r="46" fill="#93C5FD" fillOpacity="0.3" />

          {/* Tilted architectural chess board */}
          <g transform="translate(88 26)" filter="url(#ch-sh)">
            <rect width="144" height="144" rx="14" fill="#FFFFFF" />
            <g transform="translate(8 8)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 32}
                    y={r * 32}
                    width="32"
                    height="32"
                    rx={r === 0 && c === 0 ? 6 : r === 3 && c === 3 ? 6 : 0}
                    fill={(r + c) % 2 === 0 ? "#F1F5F9" : "#2563EB"}
                    fillOpacity={(r + c) % 2 === 0 ? 1 : 0.88}
                  />
                )),
              )}
              {/* Legal move highlight dots */}
              <circle cx="80" cy="48" r="6" fill="#FACC15" fillOpacity="0.95" />
              <circle cx="48" cy="80" r="6" fill="#FACC15" fillOpacity="0.95" />
              <circle cx="112" cy="80" r="6" fill="#FACC15" fillOpacity="0.95" />
            </g>
          </g>

          {/* Left white King silhouette card */}
          <g transform="translate(36 52)" filter="url(#ch-sh)">
            <rect
              width="62"
              height="82"
              rx="14"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <path
              d="M31 18v12m-6-6h12M22 36c0-5 18-5 18 0l-3 18h-12l-3-18zm-4 22h26v6H18v-6z"
              fill="#0F172A"
              stroke="#0F172A"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Right Gold/Blue Knight silhouette card */}
          <g transform="translate(222 68)" filter="url(#ch-sh)">
            <rect width="62" height="82" rx="14" fill="url(#ch-blue)" />
            <path
              d="M21 60h20v5H21v-5zm3-5l4-16-9-4 5-12 7-5 2 5c5 2 9 7 9 14l-5 18H24z"
              fill="#FDE047"
            />
            <circle cx="29" cy="27" r="2" fill="#1E3A8A" />
          </g>
        </svg>
      );

    case "ludo-classic":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="lu-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="100%" stopColor="#FEF2F2" />
            </linearGradient>
            <filter id="lu-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#78350F"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#lu-bg)" />

          {/* Center board */}
          <g transform="translate(88 22)" filter="url(#lu-sh)">
            <rect width="144" height="144" rx="18" fill="#FFFFFF" />
            {/* 4 Colored yards */}
            <rect x="10" y="10" width="52" height="52" rx="10" fill="#EF4444" />
            <rect x="82" y="10" width="52" height="52" rx="10" fill="#22C55E" />
            <rect x="10" y="82" width="52" height="52" rx="10" fill="#3B82F6" />
            <rect x="82" y="82" width="52" height="52" rx="10" fill="#FACC15" />
            {/* Yard inner white circles */}
            {[
              [24, 24, "#EF4444"],
              [48, 24, "#EF4444"],
              [24, 48, "#EF4444"],
              [48, 48, "#EF4444"],
              [96, 24, "#22C55E"],
              [120, 24, "#22C55E"],
              [96, 48, "#22C55E"],
              [120, 48, "#22C55E"],
              [24, 96, "#3B82F6"],
              [48, 96, "#3B82F6"],
              [24, 120, "#3B82F6"],
              [48, 120, "#3B82F6"],
              [96, 96, "#EAB308"],
              [120, 96, "#EAB308"],
              [96, 120, "#EAB308"],
              [120, 120, "#EAB308"],
            ].map(([cx, cy, col], idx) => (
              <g key={idx}>
                <circle cx={cx as number} cy={cy as number} r="7.5" fill="#FFFFFF" />
                <circle cx={cx as number} cy={cy as number} r="4" fill={col as string} />
              </g>
            ))}
            {/* Center goal triangles */}
            <polygon points="72,72 62,62 62,82" fill="#EF4444" />
            <polygon points="72,72 62,62 82,62" fill="#22C55E" />
            <polygon points="72,72 82,62 82,82" fill="#FACC15" />
            <polygon points="72,72 62,82 82,82" fill="#3B82F6" />
          </g>

          {/* Floating Dice */}
          <g transform="translate(226 112) rotate(12)" filter="url(#lu-sh)">
            <rect
              width="52"
              height="52"
              rx="12"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <circle cx="15" cy="15" r="4.2" fill="#0F172A" />
            <circle cx="37" cy="15" r="4.2" fill="#0F172A" />
            <circle cx="15" cy="26" r="4.2" fill="#0F172A" />
            <circle cx="37" cy="26" r="4.2" fill="#0F172A" />
            <circle cx="15" cy="37" r="4.2" fill="#0F172A" />
            <circle cx="37" cy="37" r="4.2" fill="#0F172A" />
          </g>

          {/* Floating Pawn */}
          <g transform="translate(38 56) rotate(-10)" filter="url(#lu-sh)">
            <circle cx="24" cy="16" r="12" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3" />
            <path
              d="M10 46l6-22h16l6 22H10z"
              fill="#DC2626"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case "snakes-ladders":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="sl-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ECFDF5" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
            <filter id="sl-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#065F46"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#sl-bg)" />

          {/* Board card */}
          <g transform="translate(80 20)" filter="url(#sl-sh)">
            <rect width="160" height="160" rx="16" fill="#FFFFFF" />
            <g transform="translate(8 8)">
              {[0, 1, 2, 3, 4].map((r) =>
                [0, 1, 2, 3, 4].map((c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 28.8}
                    y={r * 28.8}
                    width="28.8"
                    height="28.8"
                    fill={
                      r === 0 && c === 0 ? "#FEF08A" : (r + c) % 2 === 0 ? "#F0FDF4" : "#E0F2FE"
                    }
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                )),
              )}
              {/* Crisp wooden ladder */}
              <g stroke="#D97706" strokeWidth="4.5" strokeLinecap="round">
                <line x1="26" y1="126" x2="68" y2="30" />
                <line x1="42" y1="132" x2="84" y2="36" />
              </g>
              <g stroke="#F59E0B" strokeWidth="3" strokeLinecap="round">
                <line x1="31" y1="115" x2="47" y2="121" />
                <line x1="40" y1="95" x2="56" y2="101" />
                <line x1="49" y1="75" x2="65" y2="81" />
                <line x1="58" y1="55" x2="74" y2="61" />
              </g>
              {/* Crisp emerald/coral snake */}
              <path
                d="M118 24 C138 56, 86 64, 114 96 C134 118, 92 128, 72 134"
                fill="none"
                stroke="#10B981"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="M118 24 C138 56, 86 64, 114 96 C134 118, 92 128, 72 134"
                fill="none"
                stroke="#34D399"
                strokeWidth="3.5"
                strokeDasharray="6 8"
                strokeLinecap="round"
              />
              <circle cx="116" cy="22" r="8" fill="#059669" />
              <circle cx="113.5" cy="20" r="1.8" fill="#FFFFFF" />
              <circle cx="118.5" cy="20" r="1.8" fill="#FFFFFF" />
            </g>
          </g>

          {/* Crown trophy badge */}
          <g transform="translate(26 30)" filter="url(#sl-sh)">
            <rect width="46" height="46" rx="14" fill="#FACC15" />
            <path d="M12 31l3-13 8 6 8-6 3 13H12z" fill="#78350F" />
          </g>
          {/* Blue dice */}
          <g transform="translate(248 118) rotate(-10)" filter="url(#sl-sh)">
            <rect width="46" height="46" rx="12" fill="#2563EB" />
            <circle cx="14" cy="14" r="3.6" fill="#FFFFFF" />
            <circle cx="23" cy="23" r="3.6" fill="#FFFFFF" />
            <circle cx="32" cy="32" r="3.6" fill="#FFFFFF" />
          </g>
        </svg>
      );

    case "carrom-lite":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#FFEDD5" />
            </linearGradient>
            <filter id="cr-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#78350F"
                floodOpacity="0.2"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#cr-bg)" />

          <g transform="translate(82 18)" filter="url(#cr-sh)">
            {/* Wood outer frame */}
            <rect width="156" height="156" rx="18" fill="#451A03" />
            {/* Smooth birch surface */}
            <rect x="10" y="10" width="136" height="136" rx="10" fill="#FDE68A" />
            {/* Corner pockets */}
            <circle cx="19" cy="19" r="9" fill="#0F172A" />
            <circle cx="137" cy="19" r="9" fill="#0F172A" />
            <circle cx="19" cy="137" r="9" fill="#0F172A" />
            <circle cx="137" cy="137" r="9" fill="#0F172A" />
            {/* Center rose */}
            <circle cx="78" cy="78" r="24" fill="none" stroke="#92400E" strokeWidth="2" />
            <circle
              cx="78"
              cy="78"
              r="14"
              fill="#DC2626"
              fillOpacity="0.2"
              stroke="#DC2626"
              strokeWidth="1.5"
            />
            {/* Baselines */}
            <line
              x1="34"
              y1="126"
              x2="122"
              y2="126"
              stroke="#92400E"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="34" cy="126" r="4" fill="#DC2626" />
            <circle cx="122" cy="126" r="4" fill="#DC2626" />
            {/* Coins */}
            <circle cx="78" cy="78" r="6.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="65" cy="72" r="6" fill="#FFFFFF" stroke="#B45309" strokeWidth="1" />
            <circle cx="91" cy="72" r="6" fill="#1E293B" />
            <circle cx="68" cy="88" r="6" fill="#1E293B" />
            <circle cx="88" cy="88" r="6" fill="#FFFFFF" stroke="#B45309" strokeWidth="1" />
            {/* Aim line */}
            <line
              x1="78"
              y1="126"
              x2="78"
              y2="90"
              stroke="#2563EB"
              strokeWidth="2.5"
              strokeDasharray="4 4"
            />
            {/* Striker */}
            <circle cx="78" cy="126" r="9" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        </svg>
      );

    case "checkers":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="ck-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#F1F5F9" />
            </linearGradient>
            <filter id="ck-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#0F172A"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#ck-bg)" />

          <g transform="translate(88 22)" filter="url(#ck-sh)">
            <rect width="144" height="144" rx="16" fill="#FFFFFF" />
            <g transform="translate(8 8)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 32}
                    y={r * 32}
                    width="32"
                    height="32"
                    fill={(r + c) % 2 === 0 ? "#E2E8F0" : "#1E293B"}
                  />
                )),
              )}
              {/* Red pieces */}
              <circle cx="48" cy="16" r="11" fill="#EF4444" stroke="#FCA5A5" strokeWidth="2" />
              <circle cx="112" cy="16" r="11" fill="#EF4444" stroke="#FCA5A5" strokeWidth="2" />
              <circle cx="80" cy="48" r="11" fill="#EF4444" stroke="#FCA5A5" strokeWidth="2" />
              {/* Blue King piece */}
              <circle cx="48" cy="80" r="12" fill="#2563EB" stroke="#FACC15" strokeWidth="3" />
              <path d="M42 84l1.5-7 4.5 3.5 4.5-3.5L54 84H42z" fill="#FDE047" />
              {/* Blue normal */}
              <circle cx="16" cy="112" r="11" fill="#2563EB" stroke="#93C5FD" strokeWidth="2" />
              <circle cx="80" cy="112" r="11" fill="#2563EB" stroke="#93C5FD" strokeWidth="2" />
              {/* Jump arc */}
              <path
                d="M48 80 Q 80 48, 112 48"
                fill="none"
                stroke="#FACC15"
                strokeWidth="2.5"
                strokeDasharray="4 4"
              />
            </g>
          </g>
        </svg>
      );

    case "connect-4":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="c4-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#FEFCE8" />
            </linearGradient>
            <filter id="c4-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#1E3A8A"
                floodOpacity="0.2"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#c4-bg)" />

          {/* Dropping disc */}
          <circle cx="176" cy="24" r="12" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />

          {/* Vertical board */}
          <g transform="translate(64 40)" filter="url(#c4-sh)">
            <rect width="192" height="140" rx="16" fill="#2563EB" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3, 4, 5].map((c) => {
                const key = `${r}-${c}`;
                const fill =
                  (r === 3 && c >= 1 && c <= 4) || (r === 2 && c === 3)
                    ? "#FACC15"
                    : (r === 3 && c === 0) ||
                        (r === 2 && c === 2) ||
                        (r === 2 && c === 4) ||
                        (r === 1 && c === 2)
                      ? "#EF4444"
                      : "#EFF6FF";
                const isWin = r === 3 && c >= 1 && c <= 4;
                return (
                  <circle
                    key={key}
                    cx={21 + c * 30}
                    cy={23 + r * 31}
                    r="11.5"
                    fill={fill}
                    stroke={isWin ? "#FFFFFF" : "none"}
                    strokeWidth={isWin ? 2.5 : 0}
                  />
                );
              }),
            )}
            {/* Win line highlight */}
            <line
              x1="51"
              y1="116"
              x2="141"
              y2="116"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeOpacity="0.9"
            />
          </g>
        </svg>
      );

    case "tic-tac-toe":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="tt-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EEF2FF" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
            <filter id="tt-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#1E3A8A"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#tt-bg)" />
          <g transform="translate(88 26)" filter="url(#tt-sh)">
            <rect width="144" height="144" rx="20" fill="#FFFFFF" />
            {/* Grid bars */}
            <line
              x1="52"
              y1="18"
              x2="52"
              y2="126"
              stroke="#E2E8F0"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              x1="92"
              y1="18"
              x2="92"
              y2="126"
              stroke="#E2E8F0"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              x1="18"
              y1="52"
              x2="126"
              y2="52"
              stroke="#E2E8F0"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              x1="18"
              y1="92"
              x2="126"
              y2="92"
              stroke="#E2E8F0"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* X marks */}
            <g stroke="#2563EB" strokeWidth="6" strokeLinecap="round">
              <path d="M24 24l18 18m0-18L24 42" />
              <path d="M63 63l18 18m0-18L63 81" />
              <path d="M102 102l18 18m0-18l-18 18" />
            </g>
            {/* O marks */}
            <circle cx="111" cy="33" r="10.5" fill="none" stroke="#F59E0B" strokeWidth="6" />
            <circle cx="33" cy="111" r="10.5" fill="none" stroke="#F59E0B" strokeWidth="6" />
            {/* Win diagonal slash */}
            <line
              x1="22"
              y1="22"
              x2="122"
              y2="122"
              stroke="#FACC15"
              strokeWidth="4"
              strokeLinecap="round"
              strokeOpacity="0.9"
            />
          </g>
        </svg>
      );

    case "game-2048":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="g2-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
            <filter id="g2-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#B45309"
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#g2-bg)" />

          <g transform="translate(86 24)" filter="url(#g2-sh)">
            <rect width="148" height="148" rx="18" fill="#E2E8F0" />
            {[
              { x: 10, y: 10, label: "2048", bg: "#F59E0B", fg: "#FFFFFF", fs: 18 },
              { x: 78, y: 10, label: "512", bg: "#2563EB", fg: "#FFFFFF", fs: 20 },
              { x: 10, y: 78, label: "128", bg: "#0EA5E9", fg: "#FFFFFF", fs: 20 },
              { x: 78, y: 78, label: "64", bg: "#FFFFFF", fg: "#0F172A", fs: 22 },
            ].map((t) => (
              <g key={t.label} transform={`translate(${t.x} ${t.y})`}>
                <rect width="60" height="60" rx="12" fill={t.bg} />
                <text
                  x="30"
                  y="37"
                  textAnchor="middle"
                  fill={t.fg}
                  fontSize={t.fs}
                  fontWeight="800"
                  fontFamily="Outfit, system-ui, sans-serif"
                >
                  {t.label}
                </text>
              </g>
            ))}
          </g>
        </svg>
      );

    case "memory-pulse":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="mp-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#EFF6FF" />
            </linearGradient>
            <filter id="mp-sh" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="9"
                floodColor="#312E81"
                floodOpacity="0.22"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#mp-bg)" />
          {/* Ambient glow behind active quadrant */}
          <circle cx="192" cy="70" r="46" fill="#F43F5E" fillOpacity="0.22" />
          <g transform="translate(160 100)" filter="url(#mp-sh)">
            <circle r="76" fill="#0F172A" />
            {/* 4 Simon quadrants */}
            <path d="M-8,-66 A66,66 0 0,0 -66,-8 L-28,-8 A28,28 0 0,1 -8,-28 Z" fill="#10B981" />
            <path d="M8,-66 A66,66 0 0,1 66,-8 L28,-8 A28,28 0 0,0 8,-28 Z" fill="#F43F5E" />
            <path d="M-8,66 A66,66 0 0,1 -66,8 L-28,8 A28,28 0 0,0 -8,28 Z" fill="#FACC15" />
            <path d="M8,66 A66,66 0 0,0 66,8 L28,8 A28,28 0 0,1 8,28 Z" fill="#2563EB" />
            {/* Active sheen on red pad */}
            <path
              d="M16,-56 A54,54 0 0,1 56,-16 L36,-16 A34,34 0 0,0 16,-36 Z"
              fill="#FFE4E6"
              fillOpacity="0.45"
            />
            {/* Center hub */}
            <circle r="24" fill="#FFFFFF" />
            <text
              y="6"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="14"
              fontWeight="900"
              fontFamily="Outfit, sans-serif"
            >
              LVL 7
            </text>
          </g>
        </svg>
      );

    case "space-defender":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="sd-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <filter id="sd-sh" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="6"
                floodColor="#38BDF8"
                floodOpacity="0.65"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#sd-bg)" />
          {/* Starfield */}
          {[
            [36, 30, 1.5],
            [90, 56, 1.2],
            [220, 26, 2],
            [280, 74, 1.4],
            [52, 146, 1.6],
            [260, 162, 1.8],
            [134, 24, 1.1],
            [190, 130, 1.2],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#E0F2FE" fillOpacity="0.8" />
          ))}
          {/* Enemy ships */}
          {[
            [92, 46, "#F43F5E"],
            [160, 38, "#FACC15"],
            [228, 46, "#F43F5E"],
          ].map(([cx, cy, col], i) => (
            <g key={i} transform={`translate(${cx} ${cy})`}>
              <polygon points="0,14 -16,-8 0,-2 16,-8" fill={col as string} />
              <circle cx="0" cy="-2" r="4" fill="#FFFFFF" fillOpacity="0.8" />
            </g>
          ))}
          {/* Laser bolts */}
          <g filter="url(#sd-sh)">
            <rect x="157.5" y="76" width="5" height="22" rx="2.5" fill="#38BDF8" />
            <rect x="145" y="108" width="4" height="14" rx="2" fill="#FDE047" />
            <rect x="171" y="108" width="4" height="14" rx="2" fill="#FDE047" />
          </g>
          {/* Player fighter */}
          <g transform="translate(160 152)" filter="url(#sd-sh)">
            <polygon points="0,-24 -22,16 -8,10 0,20 8,10 22,16" fill="#FFFFFF" />
            <polygon points="0,-16 -7,6 0,2 7,6" fill="#2563EB" />
            <rect x="-5" y="14" width="10" height="8" rx="4" fill="#38BDF8" />
          </g>
        </svg>
      );

    case "snake-classic":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="ns-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#0B2545" />
            </linearGradient>
            <linearGradient id="ns-snake" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#4ADE80" />
            </linearGradient>
            <filter id="ns-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="6"
                floodColor="#38BDF8"
                floodOpacity="0.6"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#ns-bg)" />
          {/* Crisp neon grid */}
          <g stroke="#1E293B" strokeWidth="1">
            {[40, 80, 120, 160, 200, 240, 280].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="200" />
            ))}
            {[40, 80, 120, 160].map((y) => (
              <line key={y} x1="0" y1={y} x2="320" y2={y} />
            ))}
          </g>
          {/* Neon serpent path */}
          <path
            d="M52 140 H148 V96 H104 V56 H204"
            fill="none"
            stroke="url(#ns-snake)"
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#ns-glow)"
          />
          {/* Head & eyes */}
          <g transform="translate(204 56)">
            <circle r="13" fill="#4ADE80" />
            <circle cx="4" cy="-4.5" r="2.6" fill="#0F172A" />
            <circle cx="4" cy="4.5" r="2.6" fill="#0F172A" />
          </g>
          {/* Energy Orb */}
          <g transform="translate(260 56)">
            <circle r="18" fill="#FACC15" fillOpacity="0.2" />
            <circle r="10" fill="#FACC15" />
            <circle cx="-3" cy="-3" r="3" fill="#FFFFFF" fillOpacity="0.85" />
          </g>
        </svg>
      );

    case "pong-arena":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pg-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#FEF9C3" />
            </linearGradient>
            <filter id="pg-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow
                dx="0"
                dy="6"
                stdDeviation="7"
                floodColor="#1E3A8A"
                floodOpacity="0.22"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#pg-bg)" />
          <g transform="translate(44 26)" filter="url(#pg-glow)">
            <rect
              width="232"
              height="148"
              rx="22"
              fill="#0F172A"
              stroke="#38BDF8"
              strokeWidth="3"
            />
            <line
              x1="116"
              y1="12"
              x2="116"
              y2="136"
              stroke="#334155"
              strokeWidth="3"
              strokeDasharray="8 8"
            />
            <circle cx="116" cy="74" r="24" fill="none" stroke="#334155" strokeWidth="2.5" />
            {/* Left Blue Paddle */}
            <rect x="18" y="42" width="12" height="54" rx="6" fill="#38BDF8" />
            {/* Right Gold Paddle */}
            <rect x="202" y="56" width="12" height="54" rx="6" fill="#FACC15" />
            {/* Puck motion trail */}
            <line
              x1="60"
              y1="98"
              x2="138"
              y2="62"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeOpacity="0.3"
              strokeDasharray="5 6"
            />
            <circle cx="138" cy="62" r="10" fill="#FFFFFF" />
            <circle cx="138" cy="62" r="5" fill="#38BDF8" />
            {/* Score readout */}
            <text
              x="86"
              y="34"
              fill="#38BDF8"
              fontSize="18"
              fontWeight="800"
              textAnchor="middle"
              fontFamily="Outfit, sans-serif"
            >
              4
            </text>
            <text
              x="146"
              y="34"
              fill="#FACC15"
              fontSize="18"
              fontWeight="800"
              textAnchor="middle"
              fontFamily="Outfit, sans-serif"
            >
              3
            </text>
          </g>
        </svg>
      );

    default:
      return null;
  }
}
