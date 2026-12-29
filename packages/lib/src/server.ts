import type {
  TurnstileRegion,
  TurnstileServerValidationErrorCode,
  TurnstileServerValidationRequest,
  TurnstileServerValidationResponse
} from "./server-types";

export type {
  TurnstileRegion,
  TurnstileServerValidationErrorCode,
  TurnstileServerValidationRequest,
  TurnstileServerValidationResponse
};

export const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const CHINA_SITEVERIFY_URL = "https://challenges.cloudflare-cn.com/turnstile/v0/siteverify";
export const MAX_TURNSTILE_TOKEN_LENGTH = 2048;
export const DEFAULT_VERIFY_TIMEOUT_MS = 10_000;
const MAX_TIMEOUT_MS = 2_147_483_647;

export type VerifyTurnstileFailureReason =
  | "invalid-secret"
  | "invalid-token"
  | "invalid-options"
  | "siteverify-rejected"
  | "hostname-mismatch"
  | "action-mismatch"
  | "cdata-mismatch"
  | "token-expired"
  | "http-error"
  | "invalid-response"
  | "timeout"
  | "aborted"
  | "network-error";

export interface VerifyTurnstileOptions {
  /** Your widget's secret key from the Cloudflare dashboard. Never expose this to the client. */
  secretKey: string;
  /** The token submitted by the client (typically `cf-turnstile-response`). Accepts `unknown` so raw request payloads can be passed safely. */
  token: unknown;
  /**
   * Expected `action` passed to `<Turnstile options={{ action }} />`.
   * When provided, verification fails closed with `"action-mismatch"` unless `data.action === expectedAction`.
   */
  expectedAction?: string;
  /**
   * Expected `cData` passed to `<Turnstile options={{ cData }} />`.
   * When provided, verification fails closed with `"cdata-mismatch"` unless `data.cdata === expectedCdata`.
   */
  expectedCdata?: string;
  /**
   * Allowlist of frontend hostnames served by this deployment (for example `["example.com", "www.example.com"]`).
   * Matched case-insensitively by exact hostname (never substring or suffix). An empty list fails closed with `"invalid-options"`.
   */
  allowedHostnames?: readonly string[] | ReadonlySet<string>;
  /**
   * Optional visitor IP address forwarded as `remoteip`.
   * Only pass an IP clients cannot forge (such as `CF-Connecting-IP` when all traffic flows through Cloudflare); never pass the first value of `X-Forwarded-For`.
   */
  remoteIp?: string;
  /**
   * Optional UUID forwarded as `idempotency_key` so retries after transient failures return the same verification result.
   */
  idempotencyKey?: string;
  /**
   * Maximum allowed token age in seconds, checked against Cloudflare's `challenge_ts`.
   * Must be a positive finite number when provided.
   */
  maxAgeSeconds?: number;
  /**
   * Region matching `<Turnstile scriptOptions={{ region }} />`.
   * `"china"` sends Siteverify requests to `challenges.cloudflare-cn.com` (requires a Mainland China backend IP).
   * @default "world"
   */
  region?: TurnstileRegion;
  /**
   * Request timeout in milliseconds. Must be a positive finite number.
   * @default 10000
   */
  timeoutMs?: number;
  /** Optional external `AbortSignal` to cancel the verification request. */
  signal?: AbortSignal;
  /** Optional custom `fetch` implementation (defaults to `globalThis.fetch`). */
  fetch?: typeof globalThis.fetch;
}

export type VerifyTurnstileResult =
  | {
      ok: true;
      data: TurnstileServerValidationResponse;
    }
  | {
      ok: false;
      reason: VerifyTurnstileFailureReason;
      /** Cloudflare error codes returned by Siteverify, if any. */
      errorCodes: TurnstileServerValidationErrorCode[];
      /** HTTP status returned by Siteverify when `reason === "http-error"`. */
      httpStatus?: number;
      /** Sanitized Siteverify payload when Cloudflare responded with valid JSON. */
      data?: TurnstileServerValidationResponse;
    };

function fail(
  reason: VerifyTurnstileFailureReason,
  extra: {
    errorCodes?: TurnstileServerValidationErrorCode[];
    httpStatus?: number;
    data?: TurnstileServerValidationResponse;
  } = {}
): VerifyTurnstileResult {
  return {
    ok: false,
    reason,
    errorCodes: extra.errorCodes ?? [],
    ...(extra.httpStatus !== undefined && { httpStatus: extra.httpStatus }),
    ...(extra.data !== undefined && { data: extra.data })
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseAllowedHostnames(
  hostnames: readonly string[] | ReadonlySet<string>
): Set<string> | null {
  if (typeof hostnames === "string") return null;
  const normalized = new Set<string>();
  try {
    for (const entry of hostnames) {
      if (typeof entry !== "string") return null;
      const host = entry.trim().toLowerCase();
      if (host.length === 0 || /[\s/?#]/.test(host)) {
        return null;
      }
      normalized.add(host);
    }
  } catch {
    return null;
  }
  return normalized.size > 0 ? normalized : null;
}

function parseSiteverifyResponse(raw: unknown): TurnstileServerValidationResponse | null {
  if (!isPlainRecord(raw) || typeof raw.success !== "boolean") {
    return null;
  }

  const rawErrorCodes = raw["error-codes"];
  const errorCodes: TurnstileServerValidationErrorCode[] = Array.isArray(rawErrorCodes)
    ? rawErrorCodes.filter(
        (code): code is TurnstileServerValidationErrorCode => typeof code === "string"
      )
    : [];

  const parsed: TurnstileServerValidationResponse = {
    success: raw.success,
    "error-codes": errorCodes
  };

  if (typeof raw.challenge_ts === "string") {
    parsed.challenge_ts = raw.challenge_ts;
  }
  if (typeof raw.hostname === "string") {
    parsed.hostname = raw.hostname;
  }
  if (typeof raw.action === "string") {
    parsed.action = raw.action;
  }
  if (typeof raw.cdata === "string") {
    parsed.cdata = raw.cdata;
  }
  if (Array.isArray(raw.messages)) {
    parsed.messages = raw.messages.filter((msg): msg is string => typeof msg === "string");
  }
  if (isPlainRecord(raw.metadata)) {
    const metadata: NonNullable<TurnstileServerValidationResponse["metadata"]> = {};
    if (typeof raw.metadata.interactive === "boolean") {
      metadata.interactive = raw.metadata.interactive;
    }
    if (typeof raw.metadata.ephemeral_id === "string") {
      metadata.ephemeral_id = raw.metadata.ephemeral_id;
    }
    if (Object.keys(metadata).length > 0) {
      parsed.metadata = metadata;
    }
  }

  return parsed;
}

/**
 * Validate a Cloudflare Turnstile token server-side via the Siteverify API.
 *
 * Always call this inside the server handler of the protected action (login, signup,
 * contact form), never in a separate endpoint that the client can bypass. Fails closed
 * on invalid input, network errors, timeouts, HTTP errors, and replay mismatches.
 */
export async function verifyTurnstileToken(
  options: VerifyTurnstileOptions
): Promise<VerifyTurnstileResult> {
  if (!isPlainRecord(options)) {
    return fail("invalid-options");
  }

  const {
    secretKey,
    token,
    expectedAction,
    expectedCdata,
    allowedHostnames,
    remoteIp,
    idempotencyKey,
    maxAgeSeconds,
    region = "world",
    timeoutMs = DEFAULT_VERIFY_TIMEOUT_MS,
    signal,
    fetch: customFetch
  } = options;

  if (typeof secretKey !== "string" || secretKey.trim().length === 0) {
    return fail("invalid-secret");
  }

  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > MAX_TURNSTILE_TOKEN_LENGTH ||
    token.trim().length === 0
  ) {
    return fail("invalid-token");
  }

  if (region !== "world" && region !== "china") {
    return fail("invalid-options");
  }

  if (
    typeof timeoutMs !== "number" ||
    !Number.isFinite(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs > MAX_TIMEOUT_MS
  ) {
    return fail("invalid-options");
  }

  if (
    maxAgeSeconds !== undefined &&
    (typeof maxAgeSeconds !== "number" || !Number.isFinite(maxAgeSeconds) || maxAgeSeconds <= 0)
  ) {
    return fail("invalid-options");
  }

  if (
    expectedAction !== undefined &&
    (typeof expectedAction !== "string" || expectedAction.length === 0)
  ) {
    return fail("invalid-options");
  }

  if (
    expectedCdata !== undefined &&
    (typeof expectedCdata !== "string" || expectedCdata.length === 0)
  ) {
    return fail("invalid-options");
  }

  if (remoteIp !== undefined && (typeof remoteIp !== "string" || remoteIp.trim().length === 0)) {
    return fail("invalid-options");
  }

  if (
    idempotencyKey !== undefined &&
    (typeof idempotencyKey !== "string" || idempotencyKey.trim().length === 0)
  ) {
    return fail("invalid-options");
  }

  let normalizedHostnames: Set<string> | null = null;
  if (allowedHostnames !== undefined) {
    normalizedHostnames = parseAllowedHostnames(allowedHostnames);
    if (!normalizedHostnames) {
      return fail("invalid-options");
    }
  }

  if (
    signal !== undefined &&
    (typeof signal !== "object" ||
      signal === null ||
      typeof signal.aborted !== "boolean" ||
      typeof signal.addEventListener !== "function" ||
      typeof signal.removeEventListener !== "function")
  ) {
    return fail("invalid-options");
  }

  if (typeof (customFetch ?? globalThis.fetch) !== "function") {
    return fail("invalid-options");
  }

  if (signal?.aborted) {
    return fail("aborted");
  }

  const body = new URLSearchParams({
    secret: secretKey,
    response: token
  });
  if (remoteIp !== undefined) {
    body.set("remoteip", remoteIp.trim());
  }
  if (idempotencyKey !== undefined) {
    body.set("idempotency_key", idempotencyKey.trim());
  }

  const endpoint = region === "china" ? CHINA_SITEVERIFY_URL : SITEVERIFY_URL;
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    if (controller.signal.aborted) return;
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onCallerAbort = () => {
    clearTimeout(timer);
    controller.abort(signal?.reason);
  };
  signal?.addEventListener("abort", onCallerAbort, { once: true });

  let res: Response;
  let rawJson: unknown;
  try {
    try {
      const requestInit: RequestInit = {
        method: "POST",
        body,
        // Refuse redirects without using "error" (throws TypeError on Cloudflare Workers
        // with compatibility_date < 2026-12-22); 3xx responses still fail closed via !res.ok.
        redirect: "manual",
        signal: controller.signal
      };
      res = customFetch
        ? await customFetch(endpoint, requestInit)
        : await globalThis.fetch(endpoint, requestInit);
    } catch {
      if (timedOut) return fail("timeout");
      if (signal?.aborted) return fail("aborted");
      return fail("network-error");
    }

    if (!res.ok) {
      void res.body?.cancel().catch(() => {});
      return fail("http-error", { httpStatus: res.status });
    }

    try {
      rawJson = await res.json();
    } catch {
      if (timedOut) return fail("timeout");
      if (signal?.aborted) return fail("aborted");
      return fail("invalid-response");
    }
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onCallerAbort);
  }

  const data = parseSiteverifyResponse(rawJson);
  if (!data) {
    return fail("invalid-response");
  }

  if (data.success !== true) {
    return fail("siteverify-rejected", { errorCodes: data["error-codes"], data });
  }

  if (normalizedHostnames) {
    if (
      typeof data.hostname !== "string" ||
      !normalizedHostnames.has(data.hostname.toLowerCase())
    ) {
      return fail("hostname-mismatch", { errorCodes: data["error-codes"], data });
    }
  }

  if (expectedAction !== undefined && data.action !== expectedAction) {
    return fail("action-mismatch", { errorCodes: data["error-codes"], data });
  }

  if (expectedCdata !== undefined && data.cdata !== expectedCdata) {
    return fail("cdata-mismatch", { errorCodes: data["error-codes"], data });
  }

  if (maxAgeSeconds !== undefined) {
    const solvedAt = typeof data.challenge_ts === "string" ? Date.parse(data.challenge_ts) : NaN;
    if (!Number.isFinite(solvedAt) || Date.now() - solvedAt > maxAgeSeconds * 1000) {
      return fail("token-expired", { errorCodes: data["error-codes"], data });
    }
  }

  return { ok: true, data };
}
