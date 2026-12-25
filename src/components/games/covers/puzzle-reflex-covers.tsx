import type { ReactElement } from "react";

// High-contrast, architectural SVG cover illustrations for remaining 12 games.

export function renderSecondaryCover(slug: string): ReactElement | null {
  switch (slug) {
    case "brick-breaker":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="bb-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
            <filter id="bb-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#1E3A8A"
                floodOpacity="0.2"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#bb-bg)" />
          <g transform="translate(46 22)" filter="url(#bb-sh)">
            <rect width="228" height="156" rx="20" fill="#0F172A" />
            {[
              ["#F43F5E", 16, 18],
              ["#FB923C", 66, 18],
              ["#FACC15", 116, 18],
              ["#4ADE80", 166, 18],
              ["#38BDF8", 16, 40],
              ["#60A5FA", 66, 40],
              ["#A78BFA", 166, 40],
              ["#2563EB", 16, 62],
              ["#FACC15", 116, 62],
              ["#2563EB", 166, 62],
            ].map(([col, x, y], i) => (
              <rect
                key={i}
                x={x as number}
                y={y as number}
                width="46"
                height="16"
                rx="5"
                fill={col as string}
              />
            ))}
            {/* Falling Power-up Pill */}
            <rect x="128" y="88" width="22" height="10" rx="5" fill="#FACC15" />
            {/* Ball & trail */}
            <line
              x1="88"
              y1="126"
              x2="112"
              y2="80"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeOpacity="0.45"
              strokeDasharray="4 4"
            />
            <circle cx="112" cy="80" r="8" fill="#FFFFFF" />
            {/* Paddle */}
            <rect x="74" y="130" width="76" height="11" rx="5.5" fill="#38BDF8" />
            <rect x="86" y="133" width="52" height="4" rx="2" fill="#E0F2FE" />
          </g>
        </svg>
      );

    case "sudoku-mini":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="su-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EEF2FF" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
            <filter id="su-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#312E81"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#su-bg)" />
          <g transform="translate(86 24)" filter="url(#su-sh)">
            <rect
              width="148"
              height="148"
              rx="18"
              fill="#FFFFFF"
              stroke="#C7D2FE"
              strokeWidth="2"
            />
            {/* Highlighted active cell */}
            <rect x="50" y="50" width="48" height="48" fill="#EEF2FF" />
            <line x1="49.3" y1="6" x2="49.3" y2="142" stroke="#4F46E5" strokeWidth="2.5" />
            <line x1="98.6" y1="6" x2="98.6" y2="142" stroke="#4F46E5" strokeWidth="2.5" />
            <line x1="6" y1="49.3" x2="142" y2="49.3" stroke="#4F46E5" strokeWidth="2.5" />
            <line x1="6" y1="98.6" x2="142" y2="98.6" stroke="#4F46E5" strokeWidth="2.5" />
            {[
              [25, 33, "5", "#0F172A"],
              [74, 33, "3", "#0F172A"],
              [123, 33, "9", "#2563EB"],
              [25, 82, "7", "#0F172A"],
              [74, 82, "8", "#4F46E5"],
              [123, 82, "2", "#0F172A"],
              [25, 130, "4", "#2563EB"],
              [74, 130, "1", "#0F172A"],
              [123, 130, "6", "#0F172A"],
            ].map(([x, y, txt, col], i) => (
              <text
                key={i}
                x={x as number}
                y={y as number}
                textAnchor="middle"
                fill={col as string}
                fontSize="23"
                fontWeight="800"
                fontFamily="Outfit, system-ui, sans-serif"
              >
                {txt}
              </text>
            ))}
          </g>
          {/* Floating pencil badge */}
          <g transform="translate(242 36)" filter="url(#su-sh)">
            <rect width="46" height="24" rx="12" fill="#FACC15" />
            <text x="23" y="16" textAnchor="middle" fill="#78350F" fontSize="10" fontWeight="900">
              9×9
            </text>
          </g>
        </svg>
      );

    case "minesweeper":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="ms-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <filter id="ms-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#0F172A"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#ms-bg)" />
          <g transform="translate(86 24)" filter="url(#ms-sh)">
            <rect width="148" height="148" rx="18" fill="#CBD5E1" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={10 + c * 44}
                  y={10 + r * 44}
                  width="40"
                  height="40"
                  rx="9"
                  fill={r === 1 && c === 1 ? "#FEE2E2" : r === 0 || c === 0 ? "#FFFFFF" : "#94A3B8"}
                />
              )),
            )}
            <text x="30" y="38" textAnchor="middle" fill="#2563EB" fontSize="22" fontWeight="900">
              1
            </text>
            <text x="74" y="38" textAnchor="middle" fill="#16A34A" fontSize="22" fontWeight="900">
              2
            </text>
            <text x="30" y="82" textAnchor="middle" fill="#DC2626" fontSize="22" fontWeight="900">
              3
            </text>
            {/* Spiked Mine */}
            <g transform="translate(74 74)">
              <circle r="11" fill="#0F172A" />
              <path
                d="M0-16v32M-16 0h32M-11-11l22 22M11-11l-22 22"
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="-3.5" cy="-3.5" r="2.8" fill="#FFFFFF" fillOpacity="0.85" />
            </g>
            {/* Flag */}
            <path d="M112 106v22" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
            <path d="M112 106l16 6-16 6z" fill="#EF4444" />
          </g>
        </svg>
      );

    case "memory-match":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="mm-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ECFEFF" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
            <filter id="mm-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#0E7490"
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#mm-bg)" />
          <g transform="translate(64 28)" filter="url(#mm-sh)">
            <g transform="rotate(-7 36 68)">
              <rect x="0" y="10" width="76" height="118" rx="16" fill="#0891B2" />
              <circle cx="38" cy="69" r="20" fill="#FFFFFF" fillOpacity="0.22" />
              <text x="38" y="77" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="900">
                ?
              </text>
            </g>
            <g transform="translate(116 4) rotate(6 38 64)">
              <rect
                width="76"
                height="118"
                rx="16"
                fill="#FFFFFF"
                stroke="#0891B2"
                strokeWidth="3"
              />
              <polygon
                points="38,34 45,52 64,52 49,64 55,82 38,71 21,82 27,64 12,52 31,52"
                fill="#FACC15"
              />
            </g>
          </g>
          <g transform="translate(132 146)" filter="url(#mm-sh)">
            <rect width="56" height="24" rx="12" fill="#2563EB" />
            <text x="28" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">
              MATCH
            </text>
          </g>
        </svg>
      );

    case "sky-hop":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="fc-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#F0F9FF" />
            </linearGradient>
            <linearGradient id="fc-pipe" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <filter id="fc-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="6"
                stdDeviation="6"
                floodColor="#1E3A8A"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#fc-bg)" />
          <circle cx="62" cy="40" r="24" fill="#FDE047" fillOpacity="0.9" />
          {/* Blue glass sky-pillars */}
          <g filter="url(#fc-sh)">
            <rect x="184" y="-8" width="40" height="72" rx="10" fill="url(#fc-pipe)" />
            <rect x="179" y="54" width="50" height="14" rx="5" fill="#60A5FA" />
            <rect x="184" y="128" width="40" height="80" rx="10" fill="url(#fc-pipe)" />
            <rect x="179" y="124" width="50" height="14" rx="5" fill="#60A5FA" />

            <rect x="266" y="-8" width="38" height="92" rx="10" fill="url(#fc-pipe)" />
            <rect x="261" y="76" width="48" height="14" rx="5" fill="#60A5FA" />
            <rect x="266" y="148" width="38" height="60" rx="10" fill="url(#fc-pipe)" />
            <rect x="261" y="144" width="48" height="14" rx="5" fill="#60A5FA" />
          </g>
          {/* ToolNami White Cloud Flyer */}
          <g transform="translate(88 86)" filter="url(#fc-sh)">
            <circle cx="16" cy="14" r="14" fill="#FFFFFF" />
            <circle cx="32" cy="8" r="17" fill="#FFFFFF" />
            <circle cx="48" cy="15" r="13" fill="#FFFFFF" />
            <rect x="12" y="14" width="38" height="14" rx="7" fill="#FFFFFF" />
            {/* Cute face */}
            <circle cx="38" cy="11" r="3" fill="#0F172A" />
            <circle cx="39" cy="10" r="1" fill="#FFFFFF" />
            <path d="M48 16l8 3-8 3z" fill="#FACC15" />
          </g>
        </svg>
      );

    case "dino-runner":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="dr-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="50%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" fill="url(#dr-bg)" />
          <circle cx="264" cy="48" r="18" fill="#FDE047" />
          <circle cx="272" cy="44" r="16" fill="#334155" />
          <line
            x1="20"
            y1="154"
            x2="300"
            y2="154"
            stroke="#0F172A"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <g transform="translate(72 68)">
            <rect x="0" y="22" width="36" height="44" rx="8" fill="#2563EB" />
            <rect x="20" y="6" width="32" height="24" rx="7" fill="#2563EB" />
            <circle cx="40" cy="16" r="3.2" fill="#FFFFFF" />
            <rect x="6" y="66" width="10" height="20" rx="3" fill="#1D4ED8" />
            <rect x="24" y="66" width="10" height="20" rx="3" fill="#1D4ED8" />
          </g>
          {/* Cactus */}
          <rect x="218" y="106" width="14" height="48" rx="6" fill="#10B981" />
          <rect x="206" y="120" width="14" height="10" rx="4" fill="#10B981" />
          <rect x="230" y="124" width="12" height="10" rx="4" fill="#10B981" />
        </svg>
      );

    case "math-blitz":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="mb-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
            <filter id="mb-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#B45309"
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#mb-bg)" />
          <g transform="translate(56 42)" filter="url(#mb-sh)">
            <rect
              width="208"
              height="116"
              rx="22"
              fill="#FFFFFF"
              stroke="#FDE68A"
              strokeWidth="2.5"
            />
            <text
              x="104"
              y="64"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="38"
              fontWeight="900"
              fontFamily="Outfit, sans-serif"
            >
              7 × 8 = ?
            </text>
            <rect x="28" y="80" width="44" height="22" rx="11" fill="#F1F5F9" />
            <text x="50" y="95" textAnchor="middle" fill="#475569" fontSize="12" fontWeight="800">
              54
            </text>
            <rect x="82" y="80" width="44" height="22" rx="11" fill="#2563EB" />
            <text x="104" y="95" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">
              56
            </text>
            <rect x="136" y="80" width="44" height="22" rx="11" fill="#F1F5F9" />
            <text x="158" y="95" textAnchor="middle" fill="#475569" fontSize="12" fontWeight="800">
              64
            </text>
          </g>
          <g transform="translate(226 24)" filter="url(#mb-sh)">
            <rect width="60" height="26" rx="13" fill="#F59E0B" />
            <text x="30" y="17" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">
              ×4 ⚡
            </text>
          </g>
        </svg>
      );

    case "tile-15":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="t15-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#EDE9FE" />
            </linearGradient>
            <filter id="t15-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#5B21B6"
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#t15-bg)" />
          <g transform="translate(88 26)" filter="url(#t15-sh)">
            <rect width="144" height="144" rx="18" fill="#DDD6FE" />
            {[
              [10, 10, "1", "#7C3AED", "#FFFFFF"],
              [52, 10, "2", "#FFFFFF", "#1E1B4B"],
              [94, 10, "3", "#FFFFFF", "#1E1B4B"],
              [10, 52, "4", "#FFFFFF", "#1E1B4B"],
              [52, 52, "5", "#7C3AED", "#FFFFFF"],
              [94, 52, "6", "#FFFFFF", "#1E1B4B"],
              [10, 94, "7", "#FFFFFF", "#1E1B4B"],
              [52, 94, "8", "#2563EB", "#FFFFFF"],
            ].map(([x, y, lbl, bg, fg]) => (
              <g key={lbl as string} transform={`translate(${x} ${y})`}>
                <rect width="38" height="38" rx="9" fill={bg as string} />
                <text
                  x="19"
                  y="25"
                  textAnchor="middle"
                  fill={fg as string}
                  fontSize="17"
                  fontWeight="800"
                  fontFamily="Outfit, sans-serif"
                >
                  {lbl}
                </text>
              </g>
            ))}
            {/* Arrow into blank slot */}
            <path
              d="M98 113h18m0 0l-6-6m6 6l-6 6"
              stroke="#7C3AED"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case "whack-a-mole":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="wb-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF1F2" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
            <filter id="wb-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#9F1239"
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#wb-bg)" />
          {/* Terminal card base */}
          <g transform="translate(68 28)" filter="url(#wb-sh)">
            <rect width="184" height="144" rx="18" fill="#0F172A" />
            <circle cx="22" cy="18" r="4.5" fill="#EF4444" />
            <circle cx="38" cy="18" r="4.5" fill="#FACC15" />
            <circle cx="54" cy="18" r="4.5" fill="#22C55E" />
            {/* Cute popping Red Bug */}
            <g transform="translate(92 84)">
              <ellipse cx="0" cy="40" rx="44" ry="11" fill="#1E293B" />
              <ellipse cx="0" cy="8" rx="26" ry="30" fill="#E11D48" />
              <line x1="0" y1="-6" x2="0" y2="38" stroke="#881337" strokeWidth="3" />
              <circle cx="-11" cy="6" r="4" fill="#FFFFFF" />
              <circle cx="11" cy="6" r="4" fill="#FFFFFF" />
              <circle cx="-11" cy="6" r="1.8" fill="#0F172A" />
              <circle cx="11" cy="6" r="1.8" fill="#0F172A" />
              <path
                d="M-12 -18l-10-12M12 -18l10-12"
                stroke="#FDA4AF"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
            <g transform="translate(154 44)">
              <circle r="18" fill="#FACC15" />
              <text y="5" textAnchor="middle" fill="#78350F" fontSize="13" fontWeight="900">
                +30
              </text>
            </g>
          </g>
        </svg>
      );

    case "reaction-timer":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="rt-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ECFDF5" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
            <filter id="rt-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#047857"
                floodOpacity="0.2"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#rt-bg)" />
          <g filter="url(#rt-sh)">
            <circle cx="160" cy="106" r="64" fill="#FFFFFF" stroke="#10B981" strokeWidth="10" />
            <rect x="128" y="20" width="64" height="14" rx="7" fill="#059669" />
            {/* Lightning bolt center */}
            <polygon points="164,66 136,112 158,112 152,146 184,96 162,96" fill="#10B981" />
          </g>
          <g transform="translate(226 40)">
            <rect width="68" height="28" rx="14" fill="#FACC15" />
            <text
              x="34"
              y="18"
              textAnchor="middle"
              fill="#78350F"
              fontSize="12"
              fontWeight="900"
              fontFamily="monospace"
            >
              185ms
            </text>
          </g>
        </svg>
      );

    case "typing-sprint":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="ts-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
            <filter id="ts-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#1E3A8A"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#ts-bg)" />
          <g transform="translate(50 48)" filter="url(#ts-sh)">
            <rect
              width="220"
              height="112"
              rx="18"
              fill="#FFFFFF"
              stroke="#BFDBFE"
              strokeWidth="2"
            />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect
                key={i}
                x={18 + i * 31.5}
                y="20"
                width="25"
                height="23"
                rx="6"
                fill={i === 2 ? "#2563EB" : "#F1F5F9"}
              />
            ))}
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x={32 + i * 31.5}
                y="50"
                width="25"
                height="23"
                rx="6"
                fill={i === 4 ? "#FACC15" : "#F1F5F9"}
              />
            ))}
            <rect x="52" y="80" width="116" height="18" rx="7" fill="#E2E8F0" />
          </g>
          <g transform="translate(216 26)" filter="url(#ts-sh)">
            <rect width="74" height="26" rx="13" fill="#10B981" />
            <text x="37" y="17" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">
              92 WPM
            </text>
          </g>
        </svg>
      );

    case "rps-arena":
      return (
        <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="rps-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="50%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#FFF1F2" />
            </linearGradient>
            <filter id="rps-sh" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="8"
                floodColor="#1E293B"
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#rps-bg)" />
          {/* Left Blue Medallion (Rock) */}
          <g transform="translate(86 100)" filter="url(#rps-sh)">
            <circle r="44" fill="#2563EB" />
            <circle r="36" fill="#3B82F6" />
            <rect x="-15" y="-12" width="30" height="26" rx="10" fill="#FFFFFF" />
            <rect x="-18" y="-3" width="10" height="14" rx="5" fill="#DBEAFE" />
          </g>
          {/* Right Coral Medallion (Scissors) */}
          <g transform="translate(234 100)" filter="url(#rps-sh)">
            <circle r="44" fill="#E11D48" />
            <circle r="36" fill="#F43F5E" />
            <circle cx="-10" cy="11" r="7" fill="none" stroke="#FFFFFF" strokeWidth="4" />
            <circle cx="10" cy="11" r="7" fill="none" stroke="#FFFFFF" strokeWidth="4" />
            <path
              d="M-6 5L12-16M6 5L-12-16"
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </g>
          {/* Center Gold VS badge */}
          <g transform="translate(160 100)" filter="url(#rps-sh)">
            <circle r="21" fill="#FACC15" stroke="#FFFFFF" strokeWidth="3" />
            <text y="5" textAnchor="middle" fill="#78350F" fontSize="13" fontWeight="900">
              VS
            </text>
          </g>
        </svg>
      );

    default:
      return null;
  }
}
