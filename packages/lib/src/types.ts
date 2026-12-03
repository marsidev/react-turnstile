import * as Turnstile from "./turnstile";

declare global {
  interface Window {
    turnstile?: Turnstile.Turnstile;
  }
}

export * from "./turnstile";

/** React Turnstile instance to use with the `useRef` hook. */
export interface TurnstileInstance extends Omit<Turnstile.Turnstile, "ready"> {
  /**
   * Explicitly render the Turnstile widget.
   * @returns The rendered widget ID.
   */
  render: () => ReturnType<Turnstile.Turnstile["render"]>;

  /** Render a widget when `options.execution` is set to `'execute'`. This method should be called after the `.render()` method. If `options.execution` is set to `'render'` this method has no effect. */
  execute: () => ReturnType<Turnstile.Turnstile["execute"]>;

  /** Resets the Turnstile widget. */
  reset: () => ReturnType<Turnstile.Turnstile["reset"]>;

  /** Fully removes the Turnstile widget from the DOM. */
  remove: () => ReturnType<Turnstile.Turnstile["remove"]>;

  /**
   * Gets the response of a Turnstile widget.
   * @returns The token response.
   */
  getResponse: () => ReturnType<Turnstile.Turnstile["getResponse"]>;

  /**
   *  Gets the response of a Turnstile widget as a promise, it waits until the widget is rendered and solved.
   * @param timeout - Optional. Timeout in milliseconds. Default to 30000.
   * @param retry - Optional. Retry interval in milliseconds. Default to 250.
   * @returns A promise that resolves with the token response.
   */
  getResponsePromise: (
    timeout?: number,
    retry?: number
  ) => Promise<Exclude<ReturnType<Turnstile.Turnstile["getResponse"]>, undefined>>;

  /** Checks whether or not the token returned by the given widget is expired. */
  isExpired: () => ReturnType<Turnstile.Turnstile["isExpired"]>;
}

/** Render options or parameters for the `<Turnstile />` component. */
export interface ComponentRenderOptions extends Pick<
  Turnstile.RenderParameters,
  "action" | "cData" | "theme" | "retry" | "language" | "execution" | "appearance"
> {
  /**
   * The tabindex of Turnstile’s iframe for accessibility purposes.
   * @default 0
   */
  tabIndex?: Turnstile.RenderParameters["tabindex"];

  /**
   * Whether to add or not a hidden response input element with the turnstile token.
   * @default true
   */
  responseField?: Turnstile.RenderParameters["response-field"];

  /**
   * The name of the hidden input element added to the container where Turnstile is injected.
   * @default "cf-turnstile-response"
   */
  responseFieldName?: Turnstile.RenderParameters["response-field-name"];

  /**
   * Duration in milliseconds before the widget automatically retries.
   * @default 8000
   */
  retryInterval?: Turnstile.RenderParameters["retry-interval"];

  /**
   * The size of the Turnstile widget.
   * Accepted values: "normal", "compact", "flexible", "invisible".
   * Normal: 300x65px, compact: 150x140px, flexible: 100% width (min: 300px) x 65px.
   * Invisible will show no widget and is only to be used with invisible type widgets.
   * Note: the values officially accepted by Turnstile are "normal", "flexible" and "compact"; "invisible" is a
   * library-only convention (it is not forwarded to Turnstile).
   * @default "normal"
   */
  size?: Turnstile.WidgetSize;

  /**
   * The refresh mode to use when the given Turnstile token expires.
   * The default is "auto". "never" will never refresh the widget, "manual" will prompt the user with a refresh button.
   * @default "auto"
   */
  refreshExpired?: Turnstile.RenderParameters["refresh-expired"];

  /**
   * The refresh mode to use when the widget times out.
   * The default is "auto". "never" will never refresh the widget, "manual" will prompt the user with a refresh button.
   * @default "auto"
   */
  refreshTimeout?: Turnstile.RenderParameters["refresh-timeout"];

  /**
   * Allows Cloudflare to gather visitor feedback upon widget failure.
   * @default true
   */
  feedbackEnabled?: Turnstile.RenderParameters["feedback-enabled"];

  /**
   * Controls whether an unbranded (Offlabel, Enterprise only) widget displays the privacy link.
   * See {@link https://developers.cloudflare.com/turnstile/additional-configuration/offlabel/ the Offlabel docs} for more info.
   * @default true
   */
  offlabelShowPrivacy?: Turnstile.RenderParameters["offlabel-show-privacy"];

  /**
   * Controls whether an unbranded (Offlabel, Enterprise only) widget displays the help link.
   * See {@link https://developers.cloudflare.com/turnstile/additional-configuration/offlabel/ the Offlabel docs} for more info.
   * @default true
   */
  offlabelShowHelp?: Turnstile.RenderParameters["offlabel-show-help"];
}

/**
 * Region where the Turnstile widget is hosted.
 * Must match the region selected when creating the widget in Cloudflare; a mismatch results in error code `400021`.
 * See {@link https://developers.cloudflare.com/turnstile/get-started/turnstile-in-china/ Turnstile in China} for more info.
 */
export type TurnstileRegion = "world" | "china";

/** Custom options for the injected script. */
export interface ScriptOptions {
  /**
   * Custom nonce for the injected script.
   * @default undefined
   */
  nonce?: string;

  /**
   * Define if set the injected script as defer.
   * @default true
   */
  defer?: boolean;

  /**
   * Define if set the injected script as async.
   * @default true
   */
  async?: boolean;

  /**
   * Define if inject the script in the head or in the body.
   * @default "head"
   */
  appendTo?: "head" | "body";

  /**
   * Custom ID of the injected script.
   * @default "cf-turnstile-script"
   */
  id?: string;

  /**
   * Custom name of the onload callback.
   * @default "onloadTurnstileCallback"
   */
  onLoadCallbackName?: string;

  /** Callback invoked when script fails to load (e.g. Cloudflare has an outage). */
  onError?: () => void;

  /**
   * Custom crossOrigin for the injected script.
   * @default undefined
   */
  crossOrigin?: string;

  /**
   * Region for the injected Turnstile script endpoint.
   * Use `"china"` for China domain widgets to load `api.js` from `challenges.cloudflare-cn.com`.
   * Must match the widget's configured region (a mismatch results in error code `400021`). Turnstile loads a single
   * script per page, so all widgets on a page share one region. This option has no effect if `injectScript` is set to `false`.
   * See {@link https://developers.cloudflare.com/turnstile/get-started/turnstile-in-china/ Turnstile in China} for more info.
   * @default "world"
   */
  region?: TurnstileRegion;
}

/** `<Turnstile />` component props */
export interface TurnstileProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onError"> {
  /** Your Cloudflare Turnstile sitekey. This sitekey is associated with the corresponding widget configuration and is created upon the widget creation. */
  siteKey: Turnstile.RenderParameters["sitekey"];

  /** Callback invoked after a successful render of the widget. The callback is passed the widget ID. It does not trigger when the widget is reset. */
  onWidgetLoad?: (widgetID: string) => void;

  /**
   * Callback that is invoked upon success of the challenge.
   * The callback is passed a token that can be validated.
   */
  onSuccess?: Turnstile.RenderParameters["callback"];

  /** Callback that is invoked when a challenge expires. */
  onExpire?: Turnstile.RenderParameters["expired-callback"];

  /**
   * Callback invoked when there is an error (e.g. network error or the challenge failed). The callback is passed an error code.
   *
   * Common error code families: `110xxx` (invalid or unauthorized sitekey/domain), `110600` (challenge timed out),
   * `110620` (interaction timed out), `200100` (visitor clock skew or cached page), `200500` (challenge iframe could not load),
   * `300xxx` and `600xxx` (generic challenge failures), `400xxx` (sitekey validation issues).
   *
   * Refer to [Client-side error codes](https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/) for the full list.
   *
   * Turnstile rejects invalid render parameters (an empty `siteKey`, an unknown `theme`, a
   * malformed `action`, ...) before the widget is created, and reports them as a message
   * rather than a code. In that case the callback is passed that message, which is free-form
   * English text coming from `api.js` and may change between its versions — do not parse it.
   */
  onError?: Turnstile.RenderParameters["error-callback"];

  /** Callback that is invoked before the user is prompted for interactivity. */
  onBeforeInteractive?: Turnstile.RenderParameters["before-interactive-callback"];

  /** Callback that is invoked when the interactive challenge has been solved. */
  onAfterInteractive?: Turnstile.RenderParameters["after-interactive-callback"];

  /** Callback that is invoked when the browser is not supported by Turnstile. */
  onUnsupported?: Turnstile.RenderParameters["unsupported-callback"];

  /** Callback that is invoked when the Turnstile widget times out. */
  onTimeout?: Turnstile.RenderParameters["timeout-callback"];

  /**
   * Custom widget render options. See {@link https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/#configurations the docs} for more info.
   */
  options?: ComponentRenderOptions;

  /**
   * Custom injected script options.
   */
  scriptOptions?: ScriptOptions;

  /** Define the HTML tag of the widget container. Default to `'div'`. */
  as?: React.ElementType;

  /**
   * Controls if the script is automatically injected or not. If you want to inject the script manually, set this property to `false`.
   * @default true
   */
  injectScript?: boolean;

  /** Callback that is invoked when the script is loaded. */
  onLoadScript?: () => void;

  /**
   * Controls whether the widget re-renders when callback props change.
   *
   * - `false` (default): Stable callbacks - better performance, callbacks don't cause widget re-renders
   * - `true`: Dynamic callbacks - widget re-renders when callbacks change, useful for intentional callback updates
   *
   * **Important:** When set to `true`, wrap your callback functions with `useCallback` to prevent
   * unnecessary widget re-renders on every parent component re-render.
   *
   * @example
   * ```tsx
   * const handleSuccess = useCallback((token) => {
   *   console.log('Success:', token)
   * }, [])
   *
   * <Turnstile
   *   rerenderOnCallbackChange={true}
   *   onSuccess={handleSuccess}
   * />
   * ```
   *
   * @default false
   */
  rerenderOnCallbackChange?: boolean;
}

export interface InjectTurnstileScriptParams {
  render?: string;
  onLoadCallbackName?: string;
  scriptOptions?: Omit<ScriptOptions, "onLoadCallbackName">;
}

export type ContainerSizeSet = {
  [size in NonNullable<ComponentRenderOptions["size"]>]: React.CSSProperties;
};

/**
 * Some language that are supported by Cloudflare Turnstile.
 * See {@link https://developers.cloudflare.com/turnstile/reference/supported-languages/} for more info.
 */
export type TurnstileLangCode =
  | "ar"
  | "ar-EG"
  | "bg"
  | "bg-BG"
  | "cs"
  | "cs-CZ"
  | "da"
  | "da-DK"
  | "de"
  | "de-DE"
  | "el"
  | "el-GR"
  | "en"
  | "en-US"
  | "es"
  | "es-ES"
  | "fa"
  | "fa-IR"
  | "fi"
  | "fi-FI"
  | "fr"
  | "fr-FR"
  | "he"
  | "he-IL"
  | "hi"
  | "hi-IN"
  | "hr"
  | "hr-HR"
  | "hu"
  | "hu-HU"
  | "id"
  | "id-ID"
  | "it"
  | "it-IT"
  | "ja"
  | "ja-JP"
  | "ko"
  | "ko-KR"
  | "lt"
  | "lt-LT"
  | "ms"
  | "ms-MY"
  | "nb"
  | "nb-NO"
  | "nl"
  | "nl-NL"
  | "pl"
  | "pl-PL"
  | "pt"
  | "pt-BR"
  | "ro"
  | "ro-RO"
  | "ru"
  | "ru-RU"
  | "sk"
  | "sk-SK"
  | "sl"
  | "sl-SI"
  | "sr"
  | "sr-BA"
  | "sv"
  | "sv-SE"
  | "th"
  | "th-TH"
  | "tl"
  | "tl-PH"
  | "tlh"
  | "tr"
  | "tr-TR"
  | "uk"
  | "uk-UA"
  | "vi"
  | "vi-VN"
  | "zh"
  | "zh-CN"
  | "zh-TW"
  // eslint-disable-next-line @typescript-eslint/ban-types
  | (string & {});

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
