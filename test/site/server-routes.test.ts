import { expect, test } from "@playwright/test";
import { DEMO_SECRET } from "../../site/src/lib/constants";
import { SITE_URL } from "../../site/src/lib/seo";

// These run against `vite preview`, so the server routes execute in workerd,
// the same runtime as production.

test("robots.txt points crawlers at the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/plain");

  const body = await response.text();
  expect(body).toContain("Disallow: /api/");
  expect(body).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
});

test("the sitemap lists playground, live demos, and docs pages", async ({ request }) => {
  const response = await request.get("/sitemap.xml");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("xml");

  const body = await response.text();
  for (const path of [
    "/",
    "/examples/multiple-widgets",
    "/examples/script-loading",
    "/docs",
    "/docs/props",
    "/docs/use-ref-methods",
    "/docs/validating-a-token",
    "/docs/manual-script-injection"
  ]) {
    expect(body).toContain(`<loc>${SITE_URL}${path === "/" ? "/" : path}</loc>`);
  }
});

test("every page declares its own canonical url and markdown alternate links", async ({
  request
}) => {
  const pages = [
    ["/", `${SITE_URL}/`, null],
    ["/examples/multiple-widgets", `${SITE_URL}/examples/multiple-widgets`, null],
    ["/examples/script-loading", `${SITE_URL}/examples/script-loading`, null],
    ["/docs", `${SITE_URL}/docs`, "/docs.md"],
    ["/docs/props", `${SITE_URL}/docs/props`, "/docs/props.md"],
    [
      "/docs/validating-a-token",
      `${SITE_URL}/docs/validating-a-token`,
      "/docs/validating-a-token.md"
    ]
  ] as const;

  for (const [path, canonical, mdAlternate] of pages) {
    const html = await (await request.get(path)).text();
    expect(html).toMatch(new RegExp(`<link[^>]*rel="canonical"[^>]*href="${canonical}"`));
    expect(html).toMatch(
      /<link[^>]*rel="alternate"[^>]*type="text\/markdown"[^>]*href="\/llms\.txt"/
    );
    if (mdAlternate) {
      expect(html).toMatch(
        new RegExp(
          `<link[^>]*rel="alternate"[^>]*type="text/markdown"[^>]*href="${mdAlternate.replaceAll(".", "\\.")}"`
        )
      );
    }
    expect(html).toContain(`content="${SITE_URL}/og.png"`);
  }
});

test("the old playground path still resolves to the home page", async ({ request }) => {
  const response = await request.get("/playground");

  expect(response.status()).toBe(200);
  expect(new URL(response.url()).pathname).toBe("/");
});

test("docs markdown routes serve clean normalized markdown", async ({ request }) => {
  const indexRes = await request.get("/docs.md");
  expect(indexRes.status()).toBe(200);
  expect(indexRes.headers()["content-type"]).toContain("text/markdown");
  const indexBody = await indexRes.text();
  expect(indexBody).toContain("# Getting started");
  expect(indexBody).toContain("npm i @marsidev/react-turnstile");
  expect(indexBody).not.toContain("<Tabs");
  expect(indexBody).not.toContain("{{ siteKey }}");

  const manualRes = await request.get("/docs/manual-script-injection.md");
  expect(manualRes.status()).toBe(200);
  expect(manualRes.headers()["content-type"]).toContain("text/markdown");
  const manualBody = await manualRes.text();
  expect(manualBody).toContain("# Manual script injection");
  expect(manualBody).toContain("CHINA_SCRIPT_URL");
  expect(manualBody).toContain("1x00000000000000000000AA");
  expect(manualBody).not.toContain("<Info>");
  expect(manualBody).not.toContain("{{ siteKey }}");
});

test("docs routes honor Accept: text/markdown content negotiation and set Vary: Accept on HTML", async ({
  request
}) => {
  const mdRes = await request.get("/docs/props", {
    headers: { accept: "text/markdown" }
  });

  expect(mdRes.status()).toBe(200);
  expect(mdRes.headers()["content-type"]).toContain("text/markdown");
  expect(mdRes.headers().vary?.toLowerCase()).toContain("accept");

  const body = await mdRes.text();
  expect(body).toContain("# Props");
  expect(body).toContain(`${SITE_URL}/docs/props#render-options`);

  const indexMdRes = await request.get("/docs", {
    headers: { accept: "text/markdown" }
  });
  expect(indexMdRes.status()).toBe(200);
  expect(indexMdRes.headers()["content-type"]).toContain("text/markdown");
  expect(indexMdRes.headers().vary?.toLowerCase()).toContain("accept");
  expect(await indexMdRes.text()).toContain("# Getting started");

  const htmlPreferredRes = await request.get("/docs/props", {
    headers: { accept: "text/html, text/markdown;q=0.5" }
  });
  expect(htmlPreferredRes.status()).toBe(200);
  expect(htmlPreferredRes.headers()["content-type"]).toContain("text/html");
  expect(htmlPreferredRes.headers().vary?.toLowerCase()).toContain("accept");

  for (const path of ["/docs", "/docs/props"]) {
    const htmlRes = await request.get(path, { headers: { accept: "text/html" } });
    expect(htmlRes.status()).toBe(200);
    expect(htmlRes.headers()["content-type"]).toContain("text/html");
    expect(htmlRes.headers().vary?.toLowerCase()).toContain("accept");
  }
});

test("unknown docs slugs and non-canonical /docs/index paths return 404", async ({ request }) => {
  expect((await request.get("/docs/does-not-exist.md")).status()).toBe(404);
  expect((await request.get("/docs/does-not-exist")).status()).toBe(404);
  expect((await request.get("/docs/index.md")).status()).toBe(404);
  expect(
    (await request.get("/docs/index", { headers: { accept: "text/markdown" } })).status()
  ).toBe(404);
});

test("llms.txt exposes a markdown index pointing to first-party docs.md urls", async ({
  request
}) => {
  const response = await request.get("/llms.txt");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/markdown");

  const body = await response.text();
  expect(body).toContain("# React Turnstile (@marsidev/react-turnstile)");
  expect(body).toContain(`${SITE_URL}/llms-full.txt`);
  expect(body).toContain(`${SITE_URL}/docs.md`);
  expect(body).toContain(`${SITE_URL}/docs/validating-a-token.md`);
  expect(body).not.toContain("docs.page");
});

test("llms-full.txt bundles normalized docs with first-party links and no raw MDX", async ({
  request
}) => {
  const response = await request.get("/llms-full.txt");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/markdown");

  const body = await response.text();
  expect(body).toContain("# Getting started");
  expect(body).toContain("# Validating a token");
  expect(body).toContain("**Next.js App Router:**");
  expect(body).toContain("**TanStack Start:**");
  expect(body).toContain("verifyTurnstileToken");
  expect(body).toContain("@marsidev/react-turnstile/server");
  expect(body).toContain("createServerFn");
  expect(body).toContain(".validator(");
  expect(body).not.toContain(".inputValidator(");
  expect(body).toContain(`${SITE_URL}/docs/props#render-options`);
  expect(body).toContain(`${SITE_URL}/docs/use-ref-methods`);
  expect(body).not.toContain("docs.page");
  expect(body).not.toMatch(/\]\(\/(?:props|use-ref-methods|validating-a-token|get-widget-token)/);
  expect(body).toContain("1x00000000000000000000AA");
  expect(body).not.toContain("{{ siteKey }}");
  expect(body).not.toContain("<Tabs");
  expect(body).not.toContain("<TabItem");
  expect(body).not.toContain("<Info>");
});

test.describe("/api/verify", () => {
  test("verifies a token with one of Cloudflare's testing secrets", async ({ request }) => {
    const response = await request.post("/api/verify", {
      data: { token: "XXXX.DUMMY.TOKEN.XXXX", secret: DEMO_SECRET.pass }
    });

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ success: true });
  });

  test("refuses to relay anything but a testing secret", async ({ request }) => {
    const response = await request.post("/api/verify", {
      data: { token: "XXXX.DUMMY.TOKEN.XXXX", secret: "0x000000000000000000000000000000000" }
    });

    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({ "error-codes": ["testing-secrets-only"] });
  });

  test("rejects a body that is not a token and a secret", async ({ request }) => {
    const response = await request.post("/api/verify", { data: { token: 42 } });

    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({ "error-codes": ["invalid-input"] });
  });
});
