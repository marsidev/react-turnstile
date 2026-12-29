import { createRootRoute, HeadContent, Link, Outlet, Scripts } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { Header } from "~/components/header";
import { Sidebar } from "~/components/sidebar";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "~/lib/seo";
import { themeInitScript, ThemeProvider } from "~/lib/theme";
import appCss from "~/styles/app.css?url";

const LazySearchCommand = lazy(() =>
  import("~/components/search-command").then(mod => ({ default: mod.SearchCommand }))
);

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // Title and description are per route (see `~/lib/seo`); these are the
      // fallbacks for anything that renders without its own head.
      { title: SITE_NAME },
      { name: "description", content: SITE_DESCRIPTION },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_URL}/og.png` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "React Turnstile" },
      { property: "og:locale", content: "en_US" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `${SITE_URL}/og.png` }
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "alternate", type: "text/markdown", href: "/llms.txt", title: "LLM documentation" },
      // Warming the Cloudflare Turnstile origin saves a round trip for the playground & demos.
      { rel: "preconnect", href: "https://challenges.cloudflare.com" }
    ],
    scripts: [{ children: themeInitScript }]
  }),
  notFoundComponent: RootNotFound,
  component: RootComponent
});

function RootComponent() {
  const [mobileNavExpanded, setMobileNavExpanded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);

  const openSearch = () => {
    setSearchMounted(true);
    setSearchOpen(true);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchMounted(true);
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <RootDocument>
      <ThemeProvider>
        <a
          className="focus:bg-kumo-base focus:ring-kumo-line sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:ring"
          href="#content"
        >
          Skip to content
        </a>

        <Header
          mobileNavExpanded={mobileNavExpanded}
          onOpenSearch={openSearch}
          onToggleMobileNav={() => setMobileNavExpanded(prev => !prev)}
        />

        <Sidebar
          mobileNavExpanded={mobileNavExpanded}
          onClose={() => setMobileNavExpanded(false)}
        />

        {searchMounted && (
          <Suspense fallback={null}>
            <LazySearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
          </Suspense>
        )}

        <div className="lg:pl-72" id="content">
          <Outlet />
        </div>
      </ThemeProvider>
    </RootDocument>
  );
}

function RootNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-kumo-subtle font-mono text-sm">404</p>
      <h1 className="text-kumo-strong mt-2 text-2xl font-semibold">Page not found</h1>
      <p className="text-kumo-subtle mt-2 text-sm">
        That route does not exist. Jump into the docs or try the interactive playground.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          className="ring-kumo-line hover:bg-kumo-tint text-kumo-strong rounded-md px-3.5 py-2 text-sm font-medium no-underline ring"
          to="/docs"
        >
          Read the docs
        </Link>
        <Link
          className="ring-kumo-line hover:bg-kumo-tint text-kumo-default rounded-md px-3.5 py-2 text-sm font-medium no-underline ring"
          to="/"
        >
          Open playground
        </Link>
      </div>
    </main>
  );
}

function RootDocument({ children }: React.PropsWithChildren) {
  return (
    <html suppressHydrationWarning lang="en">
      <head>
        <meta content="#ffffff" media="(prefers-color-scheme: light)" name="theme-color" />
        <meta content="#171717" media="(prefers-color-scheme: dark)" name="theme-color" />
        <HeadContent />
      </head>
      <body className="min-h-screen">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
