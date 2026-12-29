import { createFileRoute } from "@tanstack/react-router";
import { DocPageView } from "~/components/docs/doc-page-view";
import { docHead, getIndexDoc, isMarkdownPreferred, markdownResponse } from "~/lib/docs";

const indexDoc = getIndexDoc();

export const Route = createFileRoute("/docs/")({
  server: {
    handlers: {
      GET: ({ request, next }) => {
        if (isMarkdownPreferred(request)) {
          return markdownResponse(indexDoc.markdown, true);
        }
        return next();
      }
    }
  },
  headers: () => ({ Vary: "Accept" }),
  head: () => docHead(indexDoc),
  component: DocsIndexPage
});

function DocsIndexPage() {
  return <DocPageView doc={indexDoc} />;
}
