import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  FolderSync,
  Sparkles,
  Tags,
  FileText,
  Youtube,
} from "lucide-react";

const FEATURES = [
  {
    icon: FolderSync,
    accent: "bg-muted text-muted-foreground border-border",
    title: "Google Drive to YouTube Auto-Posting",
    description:
      "Connect any Google Drive folder and automatically detect, upload, and publish videos straight to YouTube — now upgraded inside Xphantor Studio.",
  },
  {
    icon: Sparkles,
    accent: "bg-muted text-muted-foreground border-border",
    title: "AI High-CTR Titles & Hooks",
    description:
      "Automatically crafts click-worthy, search-friendly YouTube video and Shorts titles tailored to your niche and audience intent.",
  },
  {
    icon: FileText,
    accent: "bg-muted text-muted-foreground border-border",
    title: "Smart Descriptions & Formatting",
    description:
      "Generates complete, structured YouTube descriptions with keyword-rich summaries, calls-to-action, and clean formatting for every upload.",
  },
  {
    icon: Tags,
    accent: "bg-muted text-muted-foreground border-border",
    title: "YouTube SEO Tags & Metadata",
    description:
      "Researches and injects relevant YouTube tags, hashtags, and ranking keywords so videos surface faster in YouTube Search and Suggested feeds.",
  },
];

export function AutoCastifyTool() {
  return (
    <div className="space-y-8">
      {/* Prominent Unavailable Status Notice Banner */}
      <div
        role="status"
        className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 sm:p-6 shadow-soft"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="size-5" />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2">
                <span className="rounded-full border border-amber-500/40 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Currently Unavailable
                </span>
              </div>
              <h3 className="text-base font-bold text-foreground">
                AutoCastify is Temporarily Offline
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                This tool is currently unavailable. Please try our upgraded flagship tool,{" "}
                <strong className="text-foreground">Xphantor Studio</strong>, instead.
              </p>
            </div>
          </div>

          <Link
            to="/tools/$slug"
            params={{ slug: "xphantor-studio" }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-soft transition-all hover:-translate-y-0.5 hover:brightness-110"
          >
            <span>Try Xphantor Studio</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      {/* Main Cover Hero Card (Muted & Disabled CTA) */}
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        {/* Visual Cover Banner */}
        <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden bg-muted/40 border-b border-border">
          <img
            src="/assets/tools/3d-autocastify.jpg"
            alt="AutoCastify — Currently Unavailable"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-60 grayscale-[45%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/35 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300 backdrop-blur-md">
                <AlertTriangle className="size-3.5" /> Currently Unavailable
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-3 py-1 text-xs font-semibold text-muted-foreground backdrop-blur-md">
                <Youtube className="size-3.5" /> Legacy YouTube Automation
              </span>
            </div>
          </div>
        </div>

        {/* Cover Content & Disabled Launch Control */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Ban className="size-3.5" /> Offline / Temporarily Unavailable
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                AutoCastify Studio
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
                This tool is currently unavailable. Please try our upgraded flagship tool,{" "}
                <strong className="text-foreground">Xphantor Studio</strong>, instead — featuring
                Google Drive to YouTube Auto-Posting, AI Metadata &amp; SEO Studio, Bulk Auto-Tags,
                AI Comment Replies, and Upload Queue Tracking.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl border border-border bg-muted px-7 py-4 text-sm sm:text-base font-bold text-muted-foreground opacity-65 cursor-not-allowed select-none"
              >
                <Ban className="size-4" />
                <span>Open AutoCastify (Unavailable)</span>
              </button>

              <Link
                to="/tools/$slug"
                params={{ slug: "xphantor-studio" }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-soft transition-all hover:brightness-110"
              >
                <Sparkles className="size-4" />
                <span>Switch to Xphantor Studio</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Legacy Capabilities Overview (Muted) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 opacity-80">
        {FEATURES.map((feat) => {
          const Icon = feat.icon;
          return (
            <div
              key={feat.title}
              className="rounded-2xl border border-border bg-card/70 p-5 shadow-soft"
            >
              <div
                className={`mb-3.5 inline-flex size-10 items-center justify-center rounded-xl border ${feat.accent}`}
              >
                <Icon className="size-5" />
              </div>
              <h3 className="text-base font-bold text-foreground">{feat.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {feat.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
