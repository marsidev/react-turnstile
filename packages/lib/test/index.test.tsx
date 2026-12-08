import type { MockInstance } from "vitest";
import { vi } from "vitest";
import { StrictMode, createRef } from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import {
  CHINA_SCRIPT_URL,
  DEFAULT_CONTAINER_ID,
  DEFAULT_ONLOAD_NAME,
  DEFAULT_SCRIPT_ID,
  SCRIPT_URL,
  Turnstile
} from "../src";
import type { RenderParameters } from "../src/turnstile";
import type { TurnstileInstance } from "../src/types";
import { injectTurnstileScript } from "../src/utils";
import { DEMO_SITEKEY } from "./constants";

function resetDom() {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
}

describe("Basic setup", () => {
  beforeAll(() => {
    render(<Turnstile siteKey={DEMO_SITEKEY.pass} />);
  });

  afterAll(() => {
    resetDom();
  });

  it("renders the widget container", async () => {
    const container = document.querySelector(`#${DEFAULT_CONTAINER_ID}`);
    expect(container).toBeTruthy();
  });

  it("injects the script", async () => {
    const script = document.querySelector("script");
    expect(script).toBeTruthy();
    expect(script?.id).toBe(DEFAULT_SCRIPT_ID);
    expect(script?.src).toContain(SCRIPT_URL);
  });
});

describe("Manual script injection", () => {
  beforeAll(() => {
    render(<Turnstile injectScript={false} siteKey={DEMO_SITEKEY.pass} />);
  });

  afterAll(() => {
    resetDom();
  });

  it("renders the widget container", async () => {
    const container = document.querySelector(`#${DEFAULT_CONTAINER_ID}`);
    expect(container).toBeTruthy();
  });

  it("does not injects the script", async () => {
    const script = document.querySelector("script");
    expect(script).toBeFalsy();
  });
});

describe("Script onError", () => {
  const globals = window as unknown as Record<string, unknown>;

  afterEach(() => {
    resetDom();
    delete globals[DEFAULT_ONLOAD_NAME];
  });

  it("keeps the onload callback while the script loads", () => {
    const onload = vi.fn();
    globals[DEFAULT_ONLOAD_NAME] = onload;
    injectTurnstileScript({ scriptOptions: { onError: vi.fn() } });
    expect(globals[DEFAULT_ONLOAD_NAME]).toBe(onload);
  });

  it("calls onError and removes the onload callback when the script fails to load", () => {
    const onError = vi.fn();
    globals[DEFAULT_ONLOAD_NAME] = vi.fn();
    injectTurnstileScript({ scriptOptions: { onError } });
    document.getElementById(DEFAULT_SCRIPT_ID)!.dispatchEvent(new Event("error"));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(globals[DEFAULT_ONLOAD_NAME]).toBeUndefined();
  });
});

describe("Script upgraded by Turnstile", () => {
  // On a long-lived page Turnstile upgrades itself: it replaces its own script
  // element with a new one loaded with `_upgrade=true`, and that element has no id.
  const mockUpgradedTurnstile = (scriptUrl = SCRIPT_URL) => {
    const script = document.createElement("script");
    script.src = `${scriptUrl}?render=explicit&_upgrade=true&_cb=1`;
    document.head.appendChild(script);
    window.turnstile = {
      render: vi.fn(() => "widget-id"),
      remove: vi.fn()
    } as unknown as Window["turnstile"];
  };

  afterEach(() => {
    cleanup();
    delete window.turnstile;
    resetDom();
  });

  it("does not inject a second script", () => {
    mockUpgradedTurnstile();
    injectTurnstileScript({});
    expect(document.querySelectorAll(`script[src^="${SCRIPT_URL}"]`)).toHaveLength(1);
  });

  it("renders the widget with the upgraded script", async () => {
    mockUpgradedTurnstile();
    render(<Turnstile siteKey={DEMO_SITEKEY.pass} />);
    await waitFor(() => expect(window.turnstile?.render).toHaveBeenCalledTimes(1));
    expect(document.querySelectorAll(`script[src^="${SCRIPT_URL}"]`)).toHaveLength(1);
  });

  it("does not inject a second script when the China script was upgraded", () => {
    mockUpgradedTurnstile(CHINA_SCRIPT_URL);
    injectTurnstileScript({ scriptOptions: { region: "china" } });
    injectTurnstileScript({});
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(document.querySelectorAll(`script[src^="${CHINA_SCRIPT_URL}"]`)).toHaveLength(1);
  });

  it("renders the widget with an upgraded China script", async () => {
    mockUpgradedTurnstile(CHINA_SCRIPT_URL);
    render(<Turnstile scriptOptions={{ region: "china" }} siteKey={DEMO_SITEKEY.pass} />);
    await waitFor(() => expect(window.turnstile?.render).toHaveBeenCalledTimes(1));
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(document.querySelectorAll(`script[src^="${CHINA_SCRIPT_URL}"]`)).toHaveLength(1);
  });
});

describe("Region script URL", () => {
  afterEach(() => {
    cleanup();
    delete window.turnstile;
    resetDom();
  });

  it('injects the global script when region is "world"', async () => {
    const onLoadScript = vi.fn();
    render(
      <Turnstile
        onLoadScript={onLoadScript}
        scriptOptions={{ region: "world" }}
        siteKey={DEMO_SITEKEY.pass}
      />
    );
    const script = document.getElementById(DEFAULT_SCRIPT_ID) as HTMLScriptElement | null;
    expect(script).toBeTruthy();
    expect(script?.src).toBe(`${SCRIPT_URL}?onload=${DEFAULT_ONLOAD_NAME}&render=explicit`);
    await waitFor(() => expect(onLoadScript).toHaveBeenCalledTimes(1));
  });

  it('injects the China script when region is "china"', async () => {
    const onLoadScript = vi.fn();
    render(
      <Turnstile
        onLoadScript={onLoadScript}
        scriptOptions={{ region: "china" }}
        siteKey={DEMO_SITEKEY.pass}
      />
    );
    const script = document.getElementById(DEFAULT_SCRIPT_ID) as HTMLScriptElement | null;
    expect(script).toBeTruthy();
    expect(script?.src).toBe(`${CHINA_SCRIPT_URL}?onload=${DEFAULT_ONLOAD_NAME}&render=explicit`);
    await waitFor(() => expect(onLoadScript).toHaveBeenCalledTimes(1));
  });

  it('injects the China script via injectTurnstileScript when region is "china"', () => {
    injectTurnstileScript({ scriptOptions: { region: "china" } });
    const script = document.getElementById(DEFAULT_SCRIPT_ID) as HTMLScriptElement | null;
    expect(script).toBeTruthy();
    expect(script?.src).toBe(`${CHINA_SCRIPT_URL}?onload=${DEFAULT_ONLOAD_NAME}&render=explicit`);
  });

  it("observes a manually injected China script without an id", async () => {
    const renderMock = vi.fn(() => "widget-id");
    window.turnstile = {
      render: renderMock,
      remove: vi.fn()
    } as unknown as Window["turnstile"];

    render(
      <Turnstile
        injectScript={false}
        scriptOptions={{ region: "china" }}
        siteKey={DEMO_SITEKEY.pass}
      />
    );
    expect(document.querySelector("script")).toBeNull();
    expect(renderMock).not.toHaveBeenCalled();

    const script = document.createElement("script");
    script.src = `${CHINA_SCRIPT_URL}?render=explicit`;
    document.head.appendChild(script);

    await waitFor(() => expect(renderMock).toHaveBeenCalledTimes(1));
  });
});

describe("Invalid render parameters", () => {
  // Cloudflare's api.js validates the render parameters up front and throws a
  // `TurnstileError` for invalid ones (empty sitekey, unknown theme/size/appearance,
  // malformed action/cData, ...). Only failures raised after the widget is created
  // - such as a sitekey that does not exist - are reported via `error-callback`,
  // so the throw is the only signal the component gets for these.
  const turnstileError = new Error(
    '[Cloudflare Turnstile] Invalid input for parameter "sitekey", got "".'
  );

  let consoleError: MockInstance<typeof console.error>;

  const mockTurnstile = () => {
    const script = document.createElement("script");
    script.id = DEFAULT_SCRIPT_ID;
    document.head.appendChild(script);
    window.turnstile = {
      render: vi.fn(() => {
        throw turnstileError;
      }),
      remove: vi.fn()
    } as unknown as Window["turnstile"];
  };

  beforeEach(() => {
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    consoleError.mockRestore();
    delete window.turnstile;
    resetDom();
  });

  it("calls onError when turnstile.render rejects the parameters", async () => {
    mockTurnstile();
    const onError = vi.fn();
    render(<Turnstile injectScript={false} siteKey="" onError={onError} />);
    await waitFor(() => expect(onError).toHaveBeenCalledWith(turnstileError.message));
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("calls onError with dynamic callbacks too", async () => {
    mockTurnstile();
    const onError = vi.fn();
    render(
      <Turnstile injectScript={false} rerenderOnCallbackChange siteKey="" onError={onError} />
    );
    await waitFor(() => expect(onError).toHaveBeenCalledWith(turnstileError.message));
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("calls onError when the imperative render method rejects the parameters", async () => {
    mockTurnstile();
    const onError = vi.fn();
    const ref = createRef<TurnstileInstance | undefined>();
    render(<Turnstile ref={ref} injectScript={false} siteKey="" onError={onError} />);
    await waitFor(() => expect(onError).toHaveBeenCalled());
    onError.mockClear();

    expect(ref.current?.render()).toBeUndefined();
    expect(onError).toHaveBeenCalledWith(turnstileError.message);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("logs to console.error when onError is not provided", async () => {
    mockTurnstile();
    render(<Turnstile injectScript={false} siteKey="" />);
    await waitFor(() => expect(consoleError).toHaveBeenCalledWith(turnstileError));
  });
});

describe("Offlabel render parameters", () => {
  const renderMock = vi.fn((_container: unknown, _params: RenderParameters) => "0");

  const mockTurnstile = () => {
    const script = document.createElement("script");
    script.id = DEFAULT_SCRIPT_ID;
    document.head.appendChild(script);
    window.turnstile = { render: renderMock, remove: vi.fn() } as unknown as Window["turnstile"];
  };

  const getRenderParams = () => renderMock.mock.calls[0][1];

  afterEach(() => {
    cleanup();
    renderMock.mockClear();
    delete window.turnstile;
    resetDom();
  });

  it("forwards the default values to turnstile.render", async () => {
    mockTurnstile();
    render(<Turnstile injectScript={false} siteKey={DEMO_SITEKEY.pass} />);
    await waitFor(() => expect(renderMock).toHaveBeenCalled());
    expect(getRenderParams()["offlabel-show-privacy"]).toBe(true);
    expect(getRenderParams()["offlabel-show-help"]).toBe(true);
  });

  it("forwards custom values to turnstile.render", async () => {
    mockTurnstile();
    render(
      <Turnstile
        injectScript={false}
        options={{ offlabelShowPrivacy: false, offlabelShowHelp: false }}
        siteKey={DEMO_SITEKEY.pass}
      />
    );
    await waitFor(() => expect(renderMock).toHaveBeenCalled());
    expect(getRenderParams()["offlabel-show-privacy"]).toBe(false);
    expect(getRenderParams()["offlabel-show-help"]).toBe(false);
  });
});

describe("getResponsePromise", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    delete window.turnstile;
    resetDom();
  });

  it("stops polling after timeout", async () => {
    vi.useFakeTimers();
    const ref = createRef<TurnstileInstance | undefined>();
    render(<Turnstile ref={ref} injectScript={false} siteKey={DEMO_SITEKEY.pass} />);

    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const promise = ref.current!.getResponsePromise(250, 100);
    const assertion = expect(promise).rejects.toThrow("Timeout");

    await vi.advanceTimersByTimeAsync(250);
    await assertion;

    expect(vi.getTimerCount()).toBe(0);
    setTimeoutSpy.mockClear();

    await vi.advanceTimersByTimeAsync(2000);
    expect(setTimeoutSpy).not.toHaveBeenCalled();
  });

  it("stops polling and rejects when the component unmounts", async () => {
    vi.useFakeTimers();
    const ref = createRef<TurnstileInstance | undefined>();
    const { unmount } = render(
      <Turnstile ref={ref} injectScript={false} siteKey={DEMO_SITEKEY.pass} />
    );

    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const promise = ref.current!.getResponsePromise(30000, 100);
    const assertion = expect(promise).rejects.toThrow("Turnstile component unmounted");

    await vi.advanceTimersByTimeAsync(250);
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    unmount();
    await assertion;

    expect(vi.getTimerCount()).toBe(0);
    setTimeoutSpy.mockClear();

    await vi.advanceTimersByTimeAsync(2000);
    expect(setTimeoutSpy).not.toHaveBeenCalled();
  });

  it("rejects immediately without scheduling timers if called after unmount", async () => {
    vi.useFakeTimers();
    const ref = createRef<TurnstileInstance | undefined>();
    const { unmount } = render(
      <Turnstile ref={ref} injectScript={false} siteKey={DEMO_SITEKEY.pass} />
    );
    const instance = ref.current!;

    unmount();

    await expect(instance.getResponsePromise(500, 100)).rejects.toThrow(
      "Turnstile component unmounted"
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it("resolves with the token once the widget solves and clears all timers", async () => {
    let solveCallback: ((token: string) => void) | undefined;
    const renderMock = vi.fn((_container: unknown, params: RenderParameters) => {
      solveCallback = params.callback;
      return "widget-1";
    });
    const script = document.createElement("script");
    script.id = DEFAULT_SCRIPT_ID;
    document.head.appendChild(script);
    window.turnstile = {
      render: renderMock,
      remove: vi.fn(),
      getResponse: vi.fn(() => "solved-token")
    } as unknown as Window["turnstile"];

    const ref = createRef<TurnstileInstance | undefined>();
    render(<Turnstile ref={ref} injectScript={false} siteKey={DEMO_SITEKEY.pass} />);
    await waitFor(() => expect(renderMock).toHaveBeenCalled());

    vi.useFakeTimers();
    const promise = ref.current!.getResponsePromise(5000, 100);

    await vi.advanceTimersByTimeAsync(150);
    solveCallback?.("solved-token");
    await vi.advanceTimersByTimeAsync(100);

    await expect(promise).resolves.toBe("solved-token");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("handles multiple concurrent waits independently and cancels remaining ones on unmount", async () => {
    vi.useFakeTimers();
    const ref = createRef<TurnstileInstance | undefined>();
    const { unmount } = render(
      <Turnstile ref={ref} injectScript={false} siteKey={DEMO_SITEKEY.pass} />
    );

    const shortWait = ref.current!.getResponsePromise(300, 100);
    const longWait = ref.current!.getResponsePromise(5000, 100);
    const shortAssertion = expect(shortWait).rejects.toThrow("Timeout");
    const longAssertion = expect(longWait).rejects.toThrow("Turnstile component unmounted");

    await vi.advanceTimersByTimeAsync(300);
    await shortAssertion;
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    unmount();
    await longAssertion;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps mount-time and callback-ref waits alive under StrictMode", async () => {
    vi.useFakeTimers();
    let solveCallback: ((token: string) => void) | undefined;
    const renderMock = vi.fn((_container: unknown, params: RenderParameters) => {
      solveCallback = params.callback;
      return "widget-strict";
    });
    const script = document.createElement("script");
    script.id = DEFAULT_SCRIPT_ID;
    document.head.appendChild(script);
    window.turnstile = {
      render: renderMock,
      remove: vi.fn(),
      getResponse: vi.fn(() => "strict-token")
    } as unknown as Window["turnstile"];

    const promises: Promise<string>[] = [];
    const handleRef = (instance: TurnstileInstance | undefined) => {
      if (instance && promises.length < 2) {
        promises.push(instance.getResponsePromise(5000, 100));
      }
    };

    render(
      <StrictMode>
        <Turnstile ref={handleRef} injectScript={false} siteKey={DEMO_SITEKEY.pass} />
      </StrictMode>
    );

    await vi.advanceTimersByTimeAsync(150);
    expect(renderMock).toHaveBeenCalled();

    solveCallback?.("strict-token");
    await vi.advanceTimersByTimeAsync(100);

    expect(promises.length).toBe(2);
    await expect(Promise.all(promises)).resolves.toEqual(["strict-token", "strict-token"]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
