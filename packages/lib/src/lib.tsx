import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import Container from "./container";
import { RenderParameters, TurnstileInstance, TurnstileProps } from "./types";
import useObserveScript from "./use-observe-script";
import {
  CONTAINER_STYLE_SET,
  DEFAULT_CONTAINER_ID,
  DEFAULT_ONLOAD_NAME,
  DEFAULT_SCRIPT_ID,
  getTurnstileSizeOpts,
  injectTurnstileScript
} from "./utils";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

let turnstileState: "unloaded" | "loading" | "ready" = "unloaded";

let turnstileLoad: {
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
};

const turnstileLoadPromise = new Promise((resolve, reject) => {
  turnstileLoad = { resolve, reject };
  if (turnstileState === "ready") resolve(undefined);
});

const ensureTurnstile = (onLoadCallbackName = DEFAULT_ONLOAD_NAME) => {
  if (turnstileState === "unloaded") {
    turnstileState = "loading";
    // @ts-expect-error implicit any
    window[onLoadCallbackName] = () => {
      turnstileLoad.resolve();
      turnstileState = "ready";
      // @ts-expect-error implicit any
      delete window[onLoadCallbackName];
    };
  }
  return turnstileLoadPromise;
};

export const Turnstile = forwardRef<TurnstileInstance | undefined, TurnstileProps>((props, ref) => {
  const {
    scriptOptions,
    options = {},
    siteKey,
    onWidgetLoad,
    onSuccess,
    onExpire,
    onError,
    onBeforeInteractive,
    onAfterInteractive,
    onUnsupported,
    onTimeout,
    onLoadScript,
    id,
    style,
    as = "div",
    injectScript = true,
    rerenderOnCallbackChange = false,
    ...divProps
  } = props;

  const widgetSize = options.size;

  const visibleContainerStyle = useMemo(() => {
    if (typeof widgetSize === "undefined") return {};

    const baseStyle = CONTAINER_STYLE_SET[widgetSize];

    if (options.appearance === "interaction-only") {
      return { ...baseStyle, height: "auto" };
    }

    return baseStyle;
  }, [widgetSize, options.appearance]);

  // In `execute` mode the widget must occupy no space (regardless of `size`)
  // until `execute()` is called; `execute()` then applies
  // `visibleContainerStyle` so an interactive challenge can actually be
  // shown (#244).
  const defaultContainerStyle =
    options.execution === "execute" ? CONTAINER_STYLE_SET.invisible : visibleContainerStyle;

  const [containerStyle, setContainerStyle] = useState(defaultContainerStyle);
  const containerRef = useRef<HTMLElement | null>(null);
  const [turnstileLoaded, setTurnstileLoaded] = useState(false);
  const widgetId = useRef<string | undefined | null>(undefined);
  const widgetSolved = useRef(false);
  const isMounted = useRef(true);
  const pendingResponseCleanups = useRef<Set<() => void>>(new Set());
  const containerId = id || DEFAULT_CONTAINER_ID;

  // Stable callback references. Only used when rerenderOnCallbackChange is false
  const callbacksRef = useRef({
    onSuccess,
    onError,
    onExpire,
    onBeforeInteractive,
    onAfterInteractive,
    onUnsupported,
    onTimeout
  });

  // Update refs with latest callbacks when using stable callback mode
  useEffect(() => {
    if (!rerenderOnCallbackChange) {
      callbacksRef.current = {
        onSuccess,
        onError,
        onExpire,
        onBeforeInteractive,
        onAfterInteractive,
        onUnsupported,
        onTimeout
      };
    }
  });

  const scriptId = scriptOptions?.id || DEFAULT_SCRIPT_ID;
  const scriptLoaded = useObserveScript(scriptId);
  const onLoadCallbackName = scriptOptions?.onLoadCallbackName || DEFAULT_ONLOAD_NAME;

  const renderConfig = useMemo(
    (): RenderParameters => ({
      sitekey: siteKey,
      action: options.action,
      cData: options.cData,
      theme: options.theme || "auto",
      language: options.language || "auto",
      tabindex: options.tabIndex,
      "response-field": options.responseField,
      "response-field-name": options.responseFieldName,
      size: getTurnstileSizeOpts(widgetSize),
      retry: options.retry || "auto",
      "retry-interval": options.retryInterval || 8000,
      "refresh-expired": options.refreshExpired || "auto",
      "refresh-timeout": options.refreshTimeout || "auto",
      execution: options.execution || "render",
      appearance: options.appearance || "always",
      "feedback-enabled": options.feedbackEnabled ?? true,
      "offlabel-show-privacy": options.offlabelShowPrivacy ?? true,
      "offlabel-show-help": options.offlabelShowHelp ?? true,
      callback: token => {
        widgetSolved.current = true;
        if (rerenderOnCallbackChange) {
          onSuccess?.(token);
        } else {
          callbacksRef.current.onSuccess?.(token);
        }
      },
      "error-callback": rerenderOnCallbackChange
        ? onError
        : (...args) => callbacksRef.current.onError?.(...args),
      "expired-callback": rerenderOnCallbackChange
        ? onExpire
        : (...args) => callbacksRef.current.onExpire?.(...args),
      "before-interactive-callback": rerenderOnCallbackChange
        ? onBeforeInteractive
        : (...args) => callbacksRef.current.onBeforeInteractive?.(...args),
      "after-interactive-callback": rerenderOnCallbackChange
        ? onAfterInteractive
        : (...args) => callbacksRef.current.onAfterInteractive?.(...args),
      "unsupported-callback": rerenderOnCallbackChange
        ? onUnsupported
        : (...args) => callbacksRef.current.onUnsupported?.(...args),
      "timeout-callback": rerenderOnCallbackChange
        ? onTimeout
        : (...args) => callbacksRef.current.onTimeout?.(...args)
    }),
    [
      options.action,
      options.appearance,
      options.cData,
      options.execution,
      options.language,
      options.refreshExpired,
      options.responseField,
      options.responseFieldName,
      options.retry,
      options.retryInterval,
      options.tabIndex,
      options.theme,
      options.feedbackEnabled,
      options.offlabelShowPrivacy,
      options.offlabelShowHelp,
      options.refreshTimeout,
      siteKey,
      widgetSize,
      rerenderOnCallbackChange,
      // Using either callbacks or null to keep the array length fixed
      rerenderOnCallbackChange ? onSuccess : null,
      rerenderOnCallbackChange ? onError : null,
      rerenderOnCallbackChange ? onExpire : null,
      rerenderOnCallbackChange ? onBeforeInteractive : null,
      rerenderOnCallbackChange ? onAfterInteractive : null,
      rerenderOnCallbackChange ? onUnsupported : null,
      rerenderOnCallbackChange ? onTimeout : null
    ]
  );

  const checkIfTurnstileLoaded = useCallback(() => {
    return typeof window !== "undefined" && !!window.turnstile;
  }, []);

  /* Turnstile validates the render parameters up front and throws for invalid ones
   * (empty sitekey, unknown theme/size/appearance/execution/retry, malformed
   * action/cData, ...) instead of reporting them through `error-callback`. Route
   * those failures to `onError` too, so an invalid prop is not swallowed. */
  const tryRenderWidget = useCallback(
    (container: HTMLElement, config: RenderParameters) => {
      try {
        return window.turnstile!.render(container, config);
      } catch (error) {
        const errorCallback = rerenderOnCallbackChange ? onError : callbacksRef.current.onError;
        if (errorCallback) {
          errorCallback(error instanceof Error ? error.message : String(error));
        } else {
          console.error(error);
        }
        return undefined;
      }
    },
    [rerenderOnCallbackChange, rerenderOnCallbackChange ? onError : null]
  );

  useEffect(
    function inject() {
      if (injectScript && !turnstileLoaded) {
        void ensureTurnstile(onLoadCallbackName);
        injectTurnstileScript({
          onLoadCallbackName,
          scriptOptions: {
            ...scriptOptions,
            id: scriptId
          }
        });
      }
    },
    [injectScript, turnstileLoaded, scriptOptions, scriptId, onLoadCallbackName]
  );

  useEffect(
    function waitForTurnstile() {
      if (turnstileState !== "ready") {
        ensureTurnstile(onLoadCallbackName)
          .then(() => setTurnstileLoaded(true))
          .catch(console.error);
      }
    },
    [onLoadCallbackName]
  );

  useEffect(
    function renderWidget() {
      if (!containerRef.current) return;
      if (!turnstileLoaded) return;
      let cancelled = false;

      const render = async () => {
        if (cancelled || !containerRef.current) return;
        const id = tryRenderWidget(containerRef.current, renderConfig);
        widgetId.current = id;
        // A freshly (re-)rendered widget is back in its pre-execute state, so
        // re-derive the container style (invisible again in `execute` mode).
        setContainerStyle(defaultContainerStyle);
        if (widgetId.current) onWidgetLoad?.(widgetId.current);
      };

      void render();

      return () => {
        cancelled = true;
        if (widgetId.current) {
          window.turnstile!.remove(widgetId.current);
          widgetSolved.current = false;
        }
      };
    },
    [containerId, turnstileLoaded, renderConfig, defaultContainerStyle, tryRenderWidget]
  );

  // Track mount state before useImperativeHandle so ref re-attachment (StrictMode /
  // React 19 <Activity>) sees isMounted=true, and defer wait cancellation to a
  // microtask so synchronous mount replays do not abort in-flight waits.
  useIsomorphicLayoutEffect(() => {
    isMounted.current = true;
    const cleanups = pendingResponseCleanups.current;
    return () => {
      isMounted.current = false;
      queueMicrotask(() => {
        if (!isMounted.current) {
          for (const cancel of cleanups) {
            cancel();
          }
          cleanups.clear();
        }
      });
    };
  }, []);

  useImperativeHandle(ref, () => {
    const { turnstile } = window;
    return {
      getResponse() {
        if (!turnstile?.getResponse || !widgetId.current || !checkIfTurnstileLoaded()) {
          console.warn("Turnstile has not been loaded");
          return;
        }

        return turnstile.getResponse(widgetId.current);
      },

      getResponsePromise(timeout = 30000, retry = 100) {
        if (!isMounted.current) {
          return Promise.reject(new Error("Turnstile component unmounted"));
        }

        return new Promise<string>((resolve, reject) => {
          let settled = false;
          let timeoutId: ReturnType<typeof setTimeout> | undefined;
          let retryId: ReturnType<typeof setTimeout> | undefined;

          const settle = (fn: () => void) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeoutId);
            clearTimeout(retryId);
            pendingResponseCleanups.current.delete(cancelOnUnmount);
            fn();
          };

          const cancelOnUnmount = () => {
            settle(() => reject(new Error("Turnstile component unmounted")));
          };

          pendingResponseCleanups.current.add(cancelOnUnmount);

          const checkLoaded = () => {
            if (settled) return;

            if (widgetSolved.current && window.turnstile && widgetId.current) {
              try {
                const token = window.turnstile.getResponse(widgetId.current);
                if (token) {
                  settle(() => resolve(token));
                } else {
                  settle(() => reject(new Error("No response received")));
                }
              } catch (error) {
                console.warn("Failed to get response", error);
                settle(() => reject(new Error("Failed to get response")));
              }
              return;
            }

            if (timeoutId === undefined) {
              timeoutId = setTimeout(() => {
                settle(() => reject(new Error("Timeout")));
              }, timeout);
            }

            retryId = setTimeout(checkLoaded, retry);
          };

          checkLoaded();
        });
      },

      reset() {
        if (!turnstile?.reset || !widgetId.current || !checkIfTurnstileLoaded()) {
          console.warn("Turnstile has not been loaded");
          return;
        }

        setContainerStyle(defaultContainerStyle);

        try {
          widgetSolved.current = false;
          turnstile.reset(widgetId.current);
        } catch (error) {
          console.warn(`Failed to reset Turnstile widget ${widgetId.current}`, error);
        }
      },

      remove() {
        if (!turnstile?.remove || !widgetId.current || !checkIfTurnstileLoaded()) {
          console.warn("Turnstile has not been loaded");
          return;
        }

        setContainerStyle(CONTAINER_STYLE_SET.invisible);
        widgetSolved.current = false;
        turnstile.remove(widgetId.current);
        widgetId.current = null;
      },

      render() {
        if (
          !turnstile?.render ||
          !containerRef.current ||
          !checkIfTurnstileLoaded() ||
          widgetId.current
        ) {
          console.warn("Turnstile has not been loaded or container not found");
          return undefined;
        }

        const id = tryRenderWidget(containerRef.current, renderConfig);
        widgetId.current = id;
        if (widgetId.current) onWidgetLoad?.(widgetId.current);

        setContainerStyle(defaultContainerStyle);

        return id;
      },

      execute() {
        if (options.execution !== "execute") {
          console.warn('Execution mode is not set to "execute"');
          return;
        }

        if (
          !turnstile?.execute ||
          !containerRef.current ||
          !widgetId.current ||
          !checkIfTurnstileLoaded()
        ) {
          console.warn("Turnstile has not been loaded or container not found");
          return;
        }

        turnstile.execute(containerRef.current);
        setContainerStyle(visibleContainerStyle);
      },

      isExpired() {
        if (!turnstile?.isExpired || !widgetId.current || !checkIfTurnstileLoaded()) {
          console.warn("Turnstile has not been loaded");
          return false;
        }

        return turnstile.isExpired(widgetId.current);
      }
    };
  }, [
    widgetId,
    options.execution,
    renderConfig,
    containerRef,
    checkIfTurnstileLoaded,
    tryRenderWidget,
    turnstileLoaded,
    onWidgetLoad,
    defaultContainerStyle,
    visibleContainerStyle
  ]);

  /* Set the turnstile as loaded, in case the onload callback never runs. (e.g., when manually injecting the script without specifying the `onload` param) */
  useEffect(() => {
    if (turnstileLoaded || !scriptLoaded) return;

    if (window.turnstile) {
      setTurnstileLoaded(true);
      return;
    }

    // Poll for window.turnstile to handle two cases:
    // 1. Script is manually injected without the ?onload= callback parameter
    // 2. Script executes before the onload callback is registered (race condition)
    const intervalId = setInterval(() => {
      if (window.turnstile) {
        setTurnstileLoaded(true);
        clearInterval(intervalId);
      }
    }, 50);

    return () => {
      clearInterval(intervalId);
    };
  }, [turnstileLoaded, scriptLoaded]);

  // Update style
  useEffect(() => {
    setContainerStyle(defaultContainerStyle);
  }, [defaultContainerStyle]);

  // onLoadScript callback
  useEffect(() => {
    if (!scriptLoaded || typeof onLoadScript !== "function") return;
    onLoadScript();
  }, [scriptLoaded]);

  return (
    <Container
      ref={containerRef}
      as={as}
      id={containerId}
      style={{ ...containerStyle, ...style }}
      {...divProps}
    />
  );
});

Turnstile.displayName = "Turnstile";

export default Turnstile;
