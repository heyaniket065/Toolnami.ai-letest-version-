import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Coffee, Heart, Server, ShieldCheck, Sparkles, Zap } from "lucide-react";

import { Reveal } from "@/components/site/reveal";
import { SupportPanel } from "@/components/site/support-dialog";
import { DEFAULT_OG_IMAGE_ALT, DEFAULT_OG_IMAGE_URL } from "@/lib/seo-config";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support ToolNami — Donate to Keep Tools Free" },
      {
        name: "description",
        content:
          "Support Aniket Bhalerao and keep 96+ free online utilities and 24 browser games fast, private, and free with zero paywalls. Donate directly via UPI QR.",
      },
      { property: "og:site_name", content: "ToolNami" },
      { property: "og:title", content: "Support ToolNami — Donate via UPI" },
      {
        property: "og:description",
        content:
          "Every contribution helps maintain servers and build next-gen 2027 browser tools for everyone.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://toolnami.ai.studio/support" },
      { property: "og:image", content: DEFAULT_OG_IMAGE_URL },
      { property: "og:image:alt", content: DEFAULT_OG_IMAGE_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Instgram136" },
      { name: "twitter:creator", content: "@Instgram136" },
      { name: "twitter:title", content: "Support ToolNami — Donate via UPI" },
      {
        name: "twitter:description",
        content:
          "Every contribution helps maintain servers and build next-gen 2027 browser tools for everyone.",
      },
      { name: "twitter:image", content: DEFAULT_OG_IMAGE_URL },
      { name: "twitter:image:alt", content: DEFAULT_OG_IMAGE_ALT },
    ],
    links: [{ rel: "canonical", href: "https://toolnami.ai.studio/support" }],
  }),
  component: SupportPage,
});

const IMPACT_ITEMS = [
  {
    Icon: Server,
    title: "Fast Global Hosting",
    desc: "Covers CDN bandwidth, domain renewals, and snappy load times worldwide.",
  },
  {
    Icon: Zap,
    title: "New 2027 Tools & Upgrades",
    desc: "Funds development of faster client-side PDF, AI, image, and developer utilities.",
  },
  {
    Icon: ShieldCheck,
    title: "Always Free & Private",
    desc: "Helps keep core tools free of mandatory sign-ups, watermarks, or file uploads.",
  },
];

function SupportPage() {
  return (
    <div className="page-enter">
      {/* Hero */}
      <section className="surface-hero border-b border-border">
        <div className="mx-auto w-full max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-16">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/70 bg-accent px-3.5 py-1.5 text-xs font-bold text-accent-foreground shadow-soft">
              <Coffee className="size-3.5" /> Support Indie Development
            </span>
          </Reveal>
          <Reveal delay={60}>
            <h1 className="mx-auto mt-5 max-w-2xl text-3xl leading-[1.1] font-bold sm:text-5xl">
              Help keep <span className="text-gradient-brand">ToolNami free</span> for everyone
            </h1>
          </Reveal>
          <Reveal delay={110}>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Built independently by Aniket Bhalerao. If our utilities or 24-game Arcade saved you
              time, a small UPI tip keeps the servers humming and fuels new 2027 releases.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Main Donation Card */}
      <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <Reveal>
          <div className="rounded-3xl border border-border bg-card p-5 shadow-lift sm:p-8">
            <SupportPanel />
          </div>
        </Reveal>

        {/* Transparency / Impact */}
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {IMPACT_ITEMS.map(({ Icon, title, desc }, i) => (
            <Reveal key={title} delay={i * 70}>
              <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-soft">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Icon className="size-5" />
                </span>
                <h2 className="mt-3.5 text-base font-bold text-foreground">{title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Share Alternative */}
        <Reveal delay={200}>
          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-3xl border border-primary/20 bg-primary-soft/50 p-6 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-card text-rose-500 shadow-sm">
                <Heart className="size-5 fill-rose-500" />
              </span>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Can&apos;t donate right now? Sharing helps too!
                </h3>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Bookmark ToolNami or explore our latest 2027 tools &amp; 24-game Arcade.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                to="/tools"
                search={{ page: 1 }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:brightness-110"
              >
                <Sparkles className="size-3.5" />
                Explore Tools
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
