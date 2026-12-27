import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { Helmet } from "@/components/site/helmet";
import { WelcomeModal } from "@/components/site/welcome-modal";
import { SupportDialog } from "@/components/site/support-dialog";
import { BackToTopButton } from "@/components/site/scroll-progress-and-top";
import { AiAssistant } from "@/components/ai-assistant";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/hooks/use-auth";
import { DEFAULT_OG_IMAGE_ALT, DEFAULT_OG_IMAGE_URL, SITE_URL } from "@/lib/seo-config";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ToolNami — Fast, Free Online Tools" },
      {
        name: "description",
        content:
          "ToolNami is a clean, fast platform of 96+ free online tools and 24 browser games — PDF, image, text, SEO, calculators, and developer utilities.",
      },
      {
        name: "keywords",
        content:
          "toolnami, free online tools, pdf compressor, merge pdf, image compressor, jpg to pdf, qr code generator, json formatter, word counter, age calculator, emi calculator, gst calculator, ai content writer, ai image generator, online utilities",
      },
      { name: "author", content: "Aniket Bhalerao — LuminaLM" },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      {
        name: "googlebot",
        content: "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1",
      },
      { property: "og:site_name", content: "ToolNami" },
      { property: "og:locale", content: "en_US" },
      { property: "og:url", content: `${SITE_URL}/` },
      { property: "og:title", content: "ToolNami — Fast, Free Online Tools" },
      {
        property: "og:description",
        content: "One bright, uncluttered home for the everyday tools you keep searching for.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: DEFAULT_OG_IMAGE_URL },
      { property: "og:image:alt", content: DEFAULT_OG_IMAGE_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Instgram136" },
      { name: "twitter:creator", content: "@Instgram136" },
      { name: "twitter:title", content: "ToolNami — Fast, Free Online Tools" },
      {
        name: "twitter:description",
        content: "One bright, uncluttered home for the everyday tools you keep searching for.",
      },
      { name: "twitter:image", content: DEFAULT_OG_IMAGE_URL },
      { name: "twitter:image:alt", content: DEFAULT_OG_IMAGE_ALT },
      { name: "theme-color", content: "#2563eb" },
      { name: "google-adsense-account", content: "ca-pub-7693436223439269" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg?v=2", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon-32x32.png?v=2", type: "image/png", sizes: "32x32" },
      { rel: "icon", href: "/favicon-192x192.png?v=2", type: "image/png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=2", sizes: "180x180" },
      { rel: "shortcut icon", href: "/favicon.ico?v=2", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const themeScript = `(function(){try{var t=localStorage.getItem('toolnami-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}if(t==='dark'){document.documentElement.classList.add('dark');}document.documentElement.style.colorScheme=t;var handleImportErr=function(e){var msg=String((e&&(e.reason&&e.reason.message||e.message))||'');if(msg.indexOf('Failed to fetch dynamically imported module')!==-1||msg.indexOf('Importing a module script failed')!==-1){if(e.preventDefault)e.preventDefault();var k='tn_mod_retry';var last=Number(sessionStorage.getItem(k)||'0');if(Date.now()-last>5000){sessionStorage.setItem(k,String(Date.now()));window.location.reload();}}};window.addEventListener('unhandledrejection',handleImportErr,true);window.addEventListener('error',handleImportErr,true);}catch(e){}})();`;

const schemaOrgJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://toolnami.ai.studio/#website",
      url: "https://toolnami.ai.studio",
      name: "ToolNami",
      description:
        "Fast, free online tools for everyday work — PDF, image, text, SEO and developer utilities.",
      inLanguage: "en-US",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: "https://toolnami.ai.studio/tools?q={search_term_string}",
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "WebApplication",
      "@id": "https://toolnami.ai.studio/#app",
      name: "ToolNami Online Tools Suite",
      url: "https://toolnami.ai.studio",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any (browser-based)",
      description:
        "High-performance client-side productivity utilities: PDF rotator, compressor, converters, formatters, and calculators.",
      browserRequirements: "Requires JavaScript. Requires HTML5.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      publisher: {
        "@id": "https://toolnami.ai.studio/#organization",
      },
    },
    {
      "@type": "Organization",
      "@id": "https://toolnami.ai.studio/#organization",
      name: "ToolNami by LuminaLM",
      url: "https://toolnami.ai.studio",
      founder: {
        "@type": "Person",
        "@id": "https://toolnami.ai.studio/#aniket-bhalerao",
        name: "Aniket Bhalerao",
        alternateName: ["LuminaLM", "heyaniket065"],
        jobTitle: "Creator & Founder of LuminaLM and ToolNami",
        url: "https://toolnami.ai.studio/contact",
        email: "mailto:aniketbhalerao065@gmail.com",
        image: {
          "@type": "ImageObject",
          url: "https://toolnami.ai.studio/assets/aistudio/file_00000000ef308230860533e68803beb0_b1e5b74e.png",
          contentUrl:
            "https://toolnami.ai.studio/assets/aistudio/file_00000000ef308230860533e68803beb0_b1e5b74e.png",
          width: 1024,
          height: 1536,
          caption: "Aniket Bhalerao — Creator & Founder of LuminaLM and ToolNami",
        },
        knowsAbout: [
          "Artificial Intelligence",
          "Website & Application Development",
          "Digital Innovation",
          "Technology & Automation",
          "Storytelling & Content Creation",
          "Psychology & Strategic Thinking",
        ],
        sameAs: [
          "https://sites.google.com/view/aniketbhalerao",
          "https://aniketbhalerao.lovable.app",
          "https://heyaniket065.lovable.app",
          "https://youtube.com/@luminalm065",
          "https://www.instagram.com/hey_aniket_065",
          "https://www.instagram.com/toolnami",
          "https://www.instagram.com/noxz_.editz.7",
          "https://x.com/Instgram136",
          "https://www.linkedin.com/in/aniket-bhalerao-o07",
          "https://github.com/heyaniket065",
          "https://www.facebook.com/share/19cdfcUFpw/",
          "https://www.facebook.com/share/19A2JSPkko/",
        ],
      },
      sameAs: [
        "https://sites.google.com/view/aniketbhalerao",
        "https://youtube.com/@luminalm065",
        "https://www.instagram.com/hey_aniket_065",
        "https://www.instagram.com/toolnami",
        "https://x.com/Instgram136",
        "https://www.linkedin.com/in/aniket-bhalerao-o07",
        "https://github.com/heyaniket065",
        "https://www.facebook.com/share/19cdfcUFpw/",
        "https://www.facebook.com/share/19A2JSPkko/",
      ],
    },
  ],
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head suppressHydrationWarning>
        <HeadContent />
        <script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-0G6TS8RDZX"
          suppressHydrationWarning
        />
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-0G6TS8RDZX');`,
          }}
        />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7693436223439269"
          crossOrigin="anonymous"
          suppressHydrationWarning
        />
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: schemaOrgJsonLd }}
        />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    const onOpenSupport = () => setSupportOpen(true);
    window.addEventListener("toolnami:open-support", onOpenSupport);
    return () => window.removeEventListener("toolnami:open-support", onOpenSupport);
  }, []);

  // Inject Monetag & Adsterra ad scripts cleanly into <head> after React hydration completes.
  // Doing this post-hydration prevents React 19 from deduplicating same-src tags
  // and prevents third-party DOM mutations from triggering SSR hydration errors.
  useEffect(() => {
    if (typeof document === "undefined" || !document.head) return;

    const adScripts: Array<{
      id: string;
      src: string;
      zone?: string;
      cfAsync?: boolean;
    }> = [
      {
        id: "monetag-302697",
        src: "https://quge5.com/88/tag.min.js",
        zone: "302697",
        cfAsync: true,
      },
      {
        id: "adsterra-14",
        src: "https://bicea.org/14/5d57bbb8b2677d31093ab9c469ab0f9b",
        cfAsync: true,
      },
    ];

    for (const tag of adScripts) {
      if (document.head.querySelector(`script[data-ad-id="${tag.id}"]`)) {
        continue;
      }
      const script = document.createElement("script");
      script.src = tag.src;
      script.dataset["adId"] = tag.id;
      if (tag.zone) {
        script.dataset["zone"] = tag.zone;
      }
      script.async = true;
      if (tag.cfAsync) {
        script.setAttribute("data-cfasync", "false");
      }
      script.onerror = () => {
        // Silently ignore network/ad-blocker blocks so the app console stays clean
      };
      document.head.appendChild(script);
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Helmet />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lift focus:outline-none focus:ring-2 focus:ring-ring"
        >
          Skip to main content
        </a>
        <div className="flex min-h-screen flex-col" suppressHydrationWarning>
          <Header />
          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 outline-none"
            suppressHydrationWarning
          >
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <Outlet />
          </main>
          <Footer />
        </div>
        <WelcomeModal />
        <SupportDialog open={supportOpen} onOpenChange={setSupportOpen} />
        <BackToTopButton />
        <AiAssistant />
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </QueryClientProvider>
  );
}
