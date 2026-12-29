import { createFileRoute } from "@tanstack/react-router";
import { getIndexDoc, markdownResponse } from "~/lib/docs";

const indexDoc = getIndexDoc();

export const Route = createFileRoute("/docs.md")({
  server: {
    handlers: {
      GET: () => markdownResponse(indexDoc.markdown)
    }
  }
});
