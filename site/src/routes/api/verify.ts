import { verifyTurnstileToken } from "@marsidev/react-turnstile/server";
import { createFileRoute } from "@tanstack/react-router";
import { DEMO_SECRET } from "~/lib/constants";

// The playground only ever validates with Cloudflare's testing secrets (custom
// site keys have validation disabled), so anything else is someone trying to
// use this Worker as a siteverify relay.
const ALLOWED_SECRETS = new Set<string>(Object.values(DEMO_SECRET));

export const Route = createFileRoute("/api/verify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => null)) as {
          token?: unknown;
          secret?: unknown;
        } | null;
        const { token, secret } = body ?? {};

        if (typeof token !== "string" || typeof secret !== "string") {
          return Response.json(
            { success: false, "error-codes": ["invalid-input"] },
            { status: 400 }
          );
        }
        if (!ALLOWED_SECRETS.has(secret)) {
          return Response.json(
            { success: false, "error-codes": ["testing-secrets-only"] },
            { status: 400 }
          );
        }

        const result = await verifyTurnstileToken({
          secretKey: secret,
          token
        });

        if (result.ok) {
          return Response.json(result.data, { status: 200 });
        }
        if (result.data) {
          return Response.json(result.data, { status: 400 });
        }
        if (result.reason === "invalid-token") {
          return Response.json(
            { success: false, "error-codes": ["invalid-input"] },
            { status: 400 }
          );
        }

        return Response.json(
          { success: false, "error-codes": ["upstream-error"] },
          { status: 502 }
        );
      }
    }
  }
});
