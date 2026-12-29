import { createFileRoute } from "@tanstack/react-router";
import { markdownResponse } from "~/lib/docs";
import { getIndexDoc } from "~/lib/docs-pages";

const indexDoc = getIndexDoc();

export const Route = createFileRoute("/docs.md")({
  server: {
    handlers: {
      GET: () => markdownResponse(indexDoc.markdown)
    }
  }
});
