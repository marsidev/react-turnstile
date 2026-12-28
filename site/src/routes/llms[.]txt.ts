import { createFileRoute } from "@tanstack/react-router";
import { llmsTxtBody } from "~/lib/llms";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(llmsTxtBody, {
          headers: {
            "content-type": "text/markdown; charset=utf-8",
            "cache-control": "public, max-age=3600"
          }
        })
    }
  }
});
