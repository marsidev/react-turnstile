import { createFileRoute } from "@tanstack/react-router";
import { DocPageView } from "~/components/docs/doc-page-view";
import { docHead, isMarkdownPreferred, markdownResponse } from "~/lib/docs";

export const Route = createFileRoute("/docs/")({
  server: {
    handlers: {
      GET: async ({ request, next }) => {
        if (isMarkdownPreferred(request)) {
          const { getIndexDoc } = await import("~/lib/docs-pages");
          return markdownResponse(getIndexDoc().markdown, true);
        }
        return next();
      }
    }
  },
  loader: async () => {
    const { getIndexDoc } = await import("~/lib/docs-pages");
    return getIndexDoc();
  },
  headers: () => ({ Vary: "Accept" }),
  head: ({ loaderData }) => (loaderData ? docHead(loaderData) : {}),
  component: DocsIndexPage
});

function DocsIndexPage() {
  const indexDoc = Route.useLoaderData();
  return <DocPageView doc={indexDoc} />;
}
