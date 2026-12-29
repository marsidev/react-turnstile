import { createFileRoute } from "@tanstack/react-router";
import { markdownResponse } from "~/lib/docs";
import { llmsTxtBody } from "~/lib/llms";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () => markdownResponse(llmsTxtBody)
    }
  }
});
