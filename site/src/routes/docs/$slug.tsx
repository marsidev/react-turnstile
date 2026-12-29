import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { DocPageView } from "~/components/docs/doc-page-view";
import { docHead, isMarkdownPreferred, markdownResponse } from "~/lib/docs";

export const Route = createFileRoute("/docs/$slug")({
  server: {
    handlers: {
      GET: async ({ params, request, next }) => {
        if (params.slug.endsWith(".md")) {
          const rawSlug = params.slug.slice(0, -3);
          const { getDocBySlug } = await import("~/lib/docs-pages");
          const doc = rawSlug === "index" ? undefined : getDocBySlug(rawSlug);
          if (!doc) {
            return new Response("Not Found", {
              status: 404,
              headers: { "content-type": "text/plain; charset=utf-8" }
            });
          }
          return markdownResponse(doc.markdown);
        }

        if (isMarkdownPreferred(request)) {
          const { getDocBySlug } = await import("~/lib/docs-pages");
          const doc = params.slug === "index" ? undefined : getDocBySlug(params.slug);
          if (!doc) {
            return new Response("Not Found", {
              status: 404,
              headers: { "content-type": "text/plain; charset=utf-8", vary: "Accept" }
            });
          }
          return markdownResponse(doc.markdown, true);
        }

        return next();
      }
    }
  },
  loader: async ({ params }) => {
    const { getDocBySlug } = await import("~/lib/docs-pages");
    const doc = getDocBySlug(params.slug);
    if (!doc || params.slug === "index") {
      throw notFound();
    }
    return doc;
  },
  headers: () => ({ Vary: "Accept" }),
  head: ({ loaderData }) =>
    loaderData ? docHead(loaderData) : { meta: [{ title: "Page not found · React Turnstile" }] },
  notFoundComponent: DocNotFound,
  component: DocSlugPage
});

function DocSlugPage() {
  const doc = Route.useLoaderData();
  return <DocPageView doc={doc} />;
}

function DocNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-kumo-subtle font-mono text-sm">404</p>
      <h1 className="text-kumo-strong mt-2 text-2xl font-semibold">Documentation page not found</h1>
      <p className="text-kumo-subtle mt-2 text-sm">
        That guide does not exist. Start from the documentation index or try the interactive
        playground.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          className="ring-kumo-line hover:bg-kumo-tint text-kumo-strong rounded-md px-3.5 py-2 text-sm font-medium no-underline ring"
          to="/docs"
        >
          Back to docs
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
