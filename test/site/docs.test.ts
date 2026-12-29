import { expect, test } from "@playwright/test";

test("docs index renders getting started, switches package manager tabs, and navigates via pagination", async ({
  page
}) => {
  await page.goto("/docs");

  await expect(page.getByRole("heading", { level: 1, name: "Getting started" })).toBeVisible();
  await expect(page.locator("pre").first()).toContainText("npm i @marsidev/react-turnstile");

  await page.getByRole("tab", { name: "pnpm" }).click();
  await expect(page.locator("pre").first()).toContainText("pnpm add @marsidev/react-turnstile");

  await page.getByRole("link", { name: /Next.*Props/i }).click();
  await expect(page).toHaveURL(/\/docs\/props$/);
  await expect(page.getByRole("heading", { level: 1, name: "Props" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "Render Options" })).toBeVisible();
});

test("validating-a-token switches between Next.js and TanStack Start tabs and shows API reference", async ({
  page
}) => {
  await page.goto("/docs/validating-a-token");

  await expect(page.getByRole("heading", { level: 1, name: "Validating a token" })).toBeVisible();
  await expect(page.locator("article")).toContainText("/api/login");

  await page.getByRole("tab", { name: "TanStack Start" }).click();
  await expect(page.locator("article")).toContainText("createServerFn");
  await expect(page.locator("article")).toContainText(".validator(");
  await expect(page.locator("article")).toContainText("allowedHostnames");
});

test("page actions menu exposes copy, raw markdown, github edit, and AI links", async ({
  page
}) => {
  await page.goto("/docs/manual-script-injection");

  await expect(page.getByTestId("copy-page-button")).toBeVisible();
  await page.getByTestId("page-actions-menu-trigger").click();

  await expect(page.getByRole("menuitem", { name: "Copy page as Markdown" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "View as Markdown" })).toHaveAttribute(
    "href",
    "/docs/manual-script-injection.md"
  );
  await expect(page.getByRole("menuitem", { name: "Edit page on GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/marsidev/react-turnstile/edit/main/docs/manual-script-injection.mdx"
  );
  await expect(page.getByRole("menuitem", { name: "Open in Claude" })).toBeVisible();
});

test("search command palette finds props and navigates to the matching section", async ({
  page
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/docs");

  await page.getByTestId("search-trigger").click();
  const input = page.getByPlaceholder("Search docs, props, methods, or guides...");
  await expect(input).toBeVisible();

  await input.fill("refeshExpired");
  const result = page.getByRole("option", { name: /refreshExpired/i }).first();
  await expect(result).toBeVisible();
  await result.click();

  await expect(page).toHaveURL(/\/docs\/props#render-options$/);
  await expect(page.getByRole("heading", { level: 1, name: "Props" })).toBeVisible();
});

test("header and sidebar links to /docs resolve cleanly from nested pages", async ({ page }) => {
  await page.goto("/docs/props");
  await page
    .getByRole("navigation", { name: "Sidebar" })
    .getByRole("link", { name: "Getting started" })
    .click();
  await expect(page).toHaveURL(/\/docs\/?$/);
  await expect(page.getByRole("heading", { level: 1, name: "Getting started" })).toBeVisible();
});

test("table of contents renders section links on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/props");

  const toc = page.getByRole("navigation", { name: "On this page" });
  await expect(toc).toBeVisible();
  await expect(toc.getByRole("link", { name: "Render Options" })).toHaveAttribute(
    "href",
    "#render-options"
  );
  await expect(toc.getByRole("link", { name: "scriptOptions prop" })).toHaveAttribute(
    "href",
    "#scriptoptions-prop"
  );
});
