import { createFileRoute } from "@tanstack/react-router";
import { llmsFullTxtBody } from "~/lib/llms";

export const Route = createFileRoute("/llms-full.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(llmsFullTxtBody, {
          headers: {
            "content-type": "text/markdown; charset=utf-8",
            "cache-control": "public, max-age=3600"
          }
        })
    }
  }
});
