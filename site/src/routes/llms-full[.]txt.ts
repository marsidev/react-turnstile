import { createFileRoute } from "@tanstack/react-router";
import { markdownResponse } from "~/lib/docs";
import { llmsFullTxtBody } from "~/lib/llms";

export const Route = createFileRoute("/llms-full.txt")({
  server: {
    handlers: {
      GET: () => markdownResponse(llmsFullTxtBody)
    }
  }
});
