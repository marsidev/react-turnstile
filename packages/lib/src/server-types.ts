/**
 * Region where the Turnstile widget is hosted.
 * Must match the region selected when creating the widget in Cloudflare; a mismatch results in error code `400021`.
 * See {@link https://developers.cloudflare.com/turnstile/get-started/turnstile-in-china/ Turnstile in China} for more info.
 */
export type TurnstileRegion = "world" | "china";

/**
 * Request parameters for the Cloudflare Turnstile server-side validation (siteverify) endpoint.
 * See {@link https://developers.cloudflare.com/turnstile/get-started/server-side-validation the docs} for more info.
 */
export interface TurnstileServerValidationRequest {
  /** The widget's secret key. */
  secret: string;
  /** The response (token) provided by the Turnstile widget on the client side. */
  response: string;
  /** The visitor's IP address. */
  remoteip?: string;
  /** A UUID to be associated with the response, which allows the validation request to be safely retried. */
  idempotency_key?: string;
}

/**
 * Server-side validation response from Cloudflare Turnstile.
 * See {@link https://developers.cloudflare.com/turnstile/get-started/server-side-validation the docs} for more info.
 */
export interface TurnstileServerValidationResponse {
  /** Indicate if the token validation was successful or not. */
  success: boolean;
  /** A list of errors that occurred. */
  "error-codes": TurnstileServerValidationErrorCode[];
  /** The ISO timestamp for the time the challenge was solved. */
  challenge_ts?: string;
  /** The hostname for which the challenge was served. */
  hostname?: string;
  /** The customer widget identifier passed to the widget on the client side. This is used to differentiate widgets using the same sitekey in analytics. Its integrity is protected by modifications from an attacker. It is recommended to validate that the action matches an expected value. */
  action?: string;
  /** The customer data passed to the widget on the client side. This can be used by the customer to convey state. It is integrity protected by modifications from an attacker. */
  cdata?: string;
  /** Additional metadata about the solved challenge. */
  metadata?: {
    /** Whether or not an interactive challenge was issued by Cloudflare. No longer documented by Cloudflare. */
    interactive?: boolean;
    /** An identifier shared across challenges solved on the same device (Enterprise only). See {@link https://developers.cloudflare.com/turnstile/additional-configuration/ephemeral-id/ the Ephemeral IDs docs} for more info. */
    ephemeral_id?: string;
  };
  /** Error messages returned */
  messages?: string[];
}

/**
 * Error codes returned by Cloudflare Turnstile server-side validation.
 * See {@link https://developers.cloudflare.com/turnstile/get-started/server-side-validation/#error-codes the docs} for more info.
 */
export type TurnstileServerValidationErrorCode =
  /**  The secret parameter was not passed. */
  | "missing-input-secret"
  /**  The secret parameter was invalid or did not exist. */
  | "invalid-input-secret"
  /**  The response parameter was not passed. */
  | "missing-input-response"
  /**  The response parameter is invalid or has expired. */
  | "invalid-input-response"
  /**  The widget ID extracted from the parsed site secret key was invalid or did not exist. No longer documented by Cloudflare, kept for backwards compatibility. */
  | "invalid-widget-id"
  /**  The secret extracted from the parsed site secret key was invalid. No longer documented by Cloudflare, kept for backwards compatibility. */
  | "invalid-parsed-secret"
  /**  The request was rejected because it was malformed. */
  | "bad-request"
  /**  The response parameter has already been validated before. */
  | "timeout-or-duplicate"
  /**  An internal error happened while validating the response. The request can be retried. */
  | "internal-error";
