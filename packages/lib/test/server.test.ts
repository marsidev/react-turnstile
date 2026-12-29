import { describe, expect, it, vi } from "vitest";
import {
  CHINA_SITEVERIFY_URL,
  MAX_TURNSTILE_TOKEN_LENGTH,
  SITEVERIFY_URL,
  verifyTurnstileToken
} from "../src/server";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" }
  });
}

describe("verifyTurnstileToken", () => {
  describe("input and option validation (fail closed before fetch)", () => {
    it("rejects empty or whitespace secretKey without calling fetch", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>();

      const empty = await verifyTurnstileToken({
        secretKey: "",
        token: "valid-token",
        fetch: fetchMock
      });
      const spaces = await verifyTurnstileToken({
        secretKey: "   ",
        token: "valid-token",
        fetch: fetchMock
      });

      expect(empty).toEqual({ ok: false, reason: "invalid-secret", errorCodes: [] });
      expect(spaces).toEqual({ ok: false, reason: "invalid-secret", errorCodes: [] });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects non-string, empty, whitespace-only, and oversized tokens", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>();
      const badTokens: unknown[] = [
        null,
        undefined,
        123,
        {},
        "",
        "   ",
        "a".repeat(MAX_TURNSTILE_TOKEN_LENGTH + 1)
      ];

      for (const token of badTokens) {
        const res = await verifyTurnstileToken({
          secretKey: "secret-key",
          token,
          fetch: fetchMock
        });
        expect(res).toEqual({ ok: false, reason: "invalid-token", errorCodes: [] });
      }
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects malformed options instead of silently skipping security checks", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>();
      const base = { secretKey: "secret-key", token: "valid-token", fetch: fetchMock };

      const cases = [
        { ...base, allowedHostnames: [] },
        { ...base, allowedHostnames: [""] },
        { ...base, allowedHostnames: "example.com" as unknown as string[] },
        { ...base, allowedHostnames: ["https://example.com"] },
        { ...base, allowedHostnames: ["example.com/login"] },
        { ...base, expectedAction: "" },
        { ...base, expectedCdata: "" },
        { ...base, remoteIp: "   " },
        { ...base, idempotencyKey: "" },
        { ...base, timeoutMs: 0 },
        { ...base, timeoutMs: -100 },
        { ...base, timeoutMs: Number.NaN },
        { ...base, timeoutMs: 2_147_483_648 },
        { ...base, signal: {} as AbortSignal },
        { ...base, maxAgeSeconds: 0 },
        { ...base, maxAgeSeconds: Number.POSITIVE_INFINITY },
        { ...base, region: "eu" as "world" }
      ];

      for (const opts of cases) {
        const res = await verifyTurnstileToken(opts);
        expect(res).toEqual({ ok: false, reason: "invalid-options", errorCodes: [] });
      }
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("fails closed if options itself is null or non-object", async () => {
      // @ts-expect-error runtime guard for untyped JS callers
      const res = await verifyTurnstileToken(null);
      expect(res).toEqual({ ok: false, reason: "invalid-options", errorCodes: [] });
    });
  });

  describe("Siteverify request contract", () => {
    it("posts form-encoded secret, response, remoteip, and idempotency_key with redirect: manual", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({
          success: true,
          "error-codes": [],
          hostname: "example.com",
          action: "login",
          cdata: "session-42",
          challenge_ts: new Date().toISOString()
        })
      );

      const res = await verifyTurnstileToken({
        secretKey: "my-secret",
        token: "tok_123",
        remoteIp: " 203.0.113.10 ",
        idempotencyKey: " 550e8400-e29b-41d4-a716-446655440000 ",
        allowedHostnames: ["EXAMPLE.COM"],
        expectedAction: "login",
        expectedCdata: "session-42",
        maxAgeSeconds: 60,
        fetch: fetchMock
      });

      expect(res.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      const [url, init] = fetchMock.mock.calls[0]!;
      expect(url).toBe(SITEVERIFY_URL);
      expect(init?.method).toBe("POST");
      expect(init?.redirect).toBe("manual");
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      expect(init?.body).toBeInstanceOf(URLSearchParams);

      const params = init?.body as URLSearchParams;
      expect(params.get("secret")).toBe("my-secret");
      expect(params.get("response")).toBe("tok_123");
      expect(params.get("remoteip")).toBe("203.0.113.10");
      expect(params.get("idempotency_key")).toBe("550e8400-e29b-41d4-a716-446655440000");
    });

    it("uses the China Siteverify endpoint when region is 'china'", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({ success: true, "error-codes": [] })
      );

      const res = await verifyTurnstileToken({
        secretKey: "cn-secret",
        token: "cn-token",
        region: "china",
        fetch: fetchMock
      });

      expect(res.ok).toBe(true);
      expect(fetchMock.mock.calls[0]![0]).toBe(CHINA_SITEVERIFY_URL);
    });

    it("accepts a token of exactly MAX_TURNSTILE_TOKEN_LENGTH characters", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({ success: true, "error-codes": [] })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "x".repeat(MAX_TURNSTILE_TOKEN_LENGTH),
        fetch: fetchMock
      });

      expect(res.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe("replay and response checks", () => {
    it("fails closed with siteverify-rejected and forwards error-codes", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({
          success: false,
          "error-codes": ["timeout-or-duplicate"]
        })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "replayed",
        fetch: fetchMock
      });

      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe("siteverify-rejected");
        expect(res.errorCodes).toEqual(["timeout-or-duplicate"]);
        expect(res.data?.success).toBe(false);
      }
    });

    it("rejects hostname mismatches and does not allow suffix bypasses", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({
          success: true,
          "error-codes": [],
          hostname: "evil-example.com"
        })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        allowedHostnames: ["example.com"],
        fetch: fetchMock
      });

      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe("hostname-mismatch");
      }
    });

    it("rejects missing hostname when allowedHostnames is specified", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({ success: true, "error-codes": [] })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        allowedHostnames: new Set(["example.com"]),
        fetch: fetchMock
      });

      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe("hostname-mismatch");
      }
    });

    it("rejects action and cdata mismatches", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({
          success: true,
          "error-codes": [],
          action: "newsletter",
          cdata: "wrong"
        })
      );

      const actionRes = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        expectedAction: "login",
        fetch: fetchMock
      });
      expect(actionRes.ok).toBe(false);
      if (!actionRes.ok) expect(actionRes.reason).toBe("action-mismatch");

      const cdataRes = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        expectedAction: "newsletter",
        expectedCdata: "expected-cdata",
        fetch: fetchMock
      });
      expect(cdataRes.ok).toBe(false);
      if (!cdataRes.ok) expect(cdataRes.reason).toBe("cdata-mismatch");
    });

    it("rejects stale, missing, or malformed challenge_ts and allows slight future clock skew", async () => {
      const staleTs = new Date(Date.now() - 120_000).toISOString();
      const staleFetch = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({ success: true, "error-codes": [], challenge_ts: staleTs })
      );

      const staleRes = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        maxAgeSeconds: 60,
        fetch: staleFetch
      });
      expect(staleRes.ok).toBe(false);
      if (!staleRes.ok) expect(staleRes.reason).toBe("token-expired");

      const missingTsFetch = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({ success: true, "error-codes": [] })
      );
      const missingRes = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        maxAgeSeconds: 60,
        fetch: missingTsFetch
      });
      expect(missingRes.ok).toBe(false);
      if (!missingRes.ok) expect(missingRes.reason).toBe("token-expired");

      const malformedTsFetch = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({ success: true, "error-codes": [], challenge_ts: "not-a-date" })
      );
      const malformedRes = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        maxAgeSeconds: 60,
        fetch: malformedTsFetch
      });
      expect(malformedRes.ok).toBe(false);
      if (!malformedRes.ok) expect(malformedRes.reason).toBe("token-expired");

      const futureSkewFetch = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({
          success: true,
          "error-codes": [],
          challenge_ts: new Date(Date.now() + 5_000).toISOString()
        })
      );
      const skewRes = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        maxAgeSeconds: 60,
        fetch: futureSkewFetch
      });
      expect(skewRes.ok).toBe(true);
    });

    it("omits metadata when Cloudflare returns only unmapped metadata keys", async () => {
      const testingKeyMetaFetch = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({
          success: true,
          "error-codes": [],
          hostname: "example.com",
          metadata: { result_with_testing_key: true }
        })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        fetch: testingKeyMetaFetch
      });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect("metadata" in res.data).toBe(false);
      }
    });

    it("sanitizes unknown fields and rejects non-boolean success values", async () => {
      const truthySuccessFetch = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({ success: "true", "error-codes": [] })
      );
      const bad = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        fetch: truthySuccessFetch
      });
      expect(bad).toEqual({ ok: false, reason: "invalid-response", errorCodes: [] });

      const extraFieldsFetch = vi.fn<typeof globalThis.fetch>(async () =>
        jsonResponse({
          success: true,
          "error-codes": [],
          hostname: "example.com",
          unexpectedField: "should-not-leak",
          metadata: { interactive: false, ephemeral_id: "ep_1", extra: 123 }
        })
      );
      const ok = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        fetch: extraFieldsFetch
      });
      expect(ok.ok).toBe(true);
      if (ok.ok) {
        expect("unexpectedField" in ok.data).toBe(false);
        expect(ok.data.metadata).toEqual({ interactive: false, ephemeral_id: "ep_1" });
      }
    });
  });

  describe("HTTP, network, timeout, and abort failures", () => {
    it("returns http-error on 3xx redirects without following them", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(
        async () =>
          new Response(null, {
            status: 302,
            headers: { location: "https://evil.example/steal" }
          })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        fetch: fetchMock
      });

      expect(res).toEqual({
        ok: false,
        reason: "http-error",
        httpStatus: 302,
        errorCodes: []
      });
    });

    it("returns http-error with status on non-2xx responses", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(
        async () => new Response("Service Unavailable", { status: 503 })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        fetch: fetchMock
      });

      expect(res).toEqual({
        ok: false,
        reason: "http-error",
        httpStatus: 503,
        errorCodes: []
      });
    });

    it("returns invalid-response when a 200 response is not valid JSON", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(
        async () => new Response("<html>proxy error</html>", { status: 200 })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        fetch: fetchMock
      });

      expect(res).toEqual({ ok: false, reason: "invalid-response", errorCodes: [] });
    });

    it("returns network-error on fetch rejection and never leaks secretKey", async () => {
      const secret = "super-secret-do-not-leak";
      const fetchMock = vi.fn<typeof globalThis.fetch>(async () => {
        throw new TypeError("fetch failed");
      });

      const res = await verifyTurnstileToken({
        secretKey: secret,
        token: "tok",
        fetch: fetchMock
      });

      expect(res).toEqual({ ok: false, reason: "network-error", errorCodes: [] });
      expect(JSON.stringify(res)).not.toContain(secret);
    });

    it("returns timeout when fetch exceeds timeoutMs", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          })
      );

      const res = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        timeoutMs: 25,
        fetch: fetchMock
      });

      expect(res).toEqual({ ok: false, reason: "timeout", errorCodes: [] });
    });

    it("returns aborted immediately when caller signal is already aborted or aborts mid-flight", async () => {
      const fetchMock = vi.fn<typeof globalThis.fetch>();
      const preAborted = new AbortController();
      preAborted.abort();

      const immediate = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        signal: preAborted.signal,
        fetch: fetchMock
      });
      expect(immediate).toEqual({ ok: false, reason: "aborted", errorCodes: [] });
      expect(fetchMock).not.toHaveBeenCalled();

      const midFlight = new AbortController();
      const slowFetch = vi.fn<typeof globalThis.fetch>(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
            midFlight.abort();
          })
      );

      const cancelled = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        signal: midFlight.signal,
        timeoutMs: 5_000,
        fetch: slowFetch
      });
      expect(cancelled).toEqual({ ok: false, reason: "aborted", errorCodes: [] });
    });

    it("returns timeout or aborted when res.json() stalls and cleans up caller signal listener", async () => {
      const stalledBodyFetch = vi.fn<typeof globalThis.fetch>(async (_url, init) => {
        const res = new Response("{}", { status: 200 });
        res.json = () =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          });
        return res;
      });

      const timedOut = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        timeoutMs: 25,
        fetch: stalledBodyFetch
      });
      expect(timedOut).toEqual({ ok: false, reason: "timeout", errorCodes: [] });

      const caller = new AbortController();
      const removeSpy = vi.spyOn(caller.signal, "removeEventListener");
      const abortOnBodyFetch = vi.fn<typeof globalThis.fetch>(async (_url, init) => {
        const res = new Response("{}", { status: 200 });
        res.json = () =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
            caller.abort();
          });
        return res;
      });

      const aborted = await verifyTurnstileToken({
        secretKey: "secret",
        token: "tok",
        signal: caller.signal,
        timeoutMs: 5_000,
        fetch: abortOnBodyFetch
      });
      expect(aborted).toEqual({ ok: false, reason: "aborted", errorCodes: [] });
      expect(removeSpy).toHaveBeenCalledWith("abort", expect.any(Function));
    });
  });
});
